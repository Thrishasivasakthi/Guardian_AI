using System.Text.Json;
using GuardianAI.Data.Entities;
using GuardianAI.Data.Repositories;
using GuardianAI.Models.Risk;
using Microsoft.Extensions.Logging;

namespace GuardianAI.Services.Risk;

public class RiskService : IRiskService
{
    private readonly IRepository<SensorData> _sensorDataRepository;
    private readonly IRepository<RiskScore> _riskScoreRepository;
    private readonly IRepository<DriverScore> _driverScoreRepository;
    private readonly ILogger<RiskService> _logger;

    private const double SpeedLimitKmh = 120.0;
    private const double FatigueThresholdHours = 4.0;
    private const double HarshBrakingThreshold = -8.0;
    private const double HarshAccelerationThreshold = 6.0;
    private const double SharpCorneringThreshold = 15.0;

    public RiskService(
        IRepository<SensorData> sensorDataRepository,
        IRepository<RiskScore> riskScoreRepository,
        IRepository<DriverScore> driverScoreRepository,
        ILogger<RiskService> logger)
    {
        _sensorDataRepository = sensorDataRepository;
        _riskScoreRepository = riskScoreRepository;
        _driverScoreRepository = driverScoreRepository;
        _logger = logger;
    }

    public async Task<RiskScoreResponse> AnalyzeSensorDataAsync(Guid userId, SensorDataRequest request)
    {
        var sensorData = new SensorData
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Timestamp = DateTime.UtcNow,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            AccelerometerX = request.AccelerometerX,
            AccelerometerY = request.AccelerometerY,
            AccelerometerZ = request.AccelerometerZ,
            GyroscopeX = request.GyroscopeX,
            GyroscopeY = request.GyroscopeY,
            GyroscopeZ = request.GyroscopeZ,
            Speed = request.Speed,
            ScreenActive = request.ScreenActive,
            BatteryLevel = request.BatteryLevel
        };

        await _sensorDataRepository.AddAsync(sensorData);

        var recentData = await GetRecentSensorDataAsync(userId, 30);
        var factors = CalculateRiskFactors(request, recentData);
        var overallScore = CalculateOverallRiskScore(factors);
        var riskLevel = DetermineRiskLevel(overallScore);

        var riskScore = new RiskScore
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Score = (int)overallScore,
            RiskLevel = riskLevel,
            Factors = JsonSerializer.Serialize(factors),
            Timestamp = DateTime.UtcNow,
            FatigueLevel = factors.FirstOrDefault(f => f.Name == "Fatigue")?.Value ?? 0,
            DistractionLevel = factors.FirstOrDefault(f => f.Name == "Distraction")?.Value ?? 0,
            SpeedRisk = factors.FirstOrDefault(f => f.Name == "Speed")?.Value ?? 0
        };

        await _riskScoreRepository.AddAsync(riskScore);

        return new RiskScoreResponse
        {
            Id = riskScore.Id,
            Score = (int)overallScore,
            RiskLevel = riskLevel.ToString(),
            Factors = factors,
            FatigueLevel = riskScore.FatigueLevel,
            DistractionLevel = riskScore.DistractionLevel,
            SpeedRisk = riskScore.SpeedRisk,
            Timestamp = riskScore.Timestamp,
            WarningMessage = GenerateWarningMessage(riskLevel, factors)
        };
    }

    public async Task<RiskScoreResponse> GetLatestRiskScoreAsync(Guid userId)
    {
        var scores = await _riskScoreRepository.FindAsync(s => s.UserId == userId);
        var latest = scores.OrderByDescending(s => s.Timestamp).FirstOrDefault();

        if (latest == null)
        {
            return new RiskScoreResponse
            {
                Score = 0,
                RiskLevel = "Low",
                Timestamp = DateTime.UtcNow
            };
        }

        var factors = new List<RiskFactor>();
        try
        {
            factors = JsonSerializer.Deserialize<List<RiskFactor>>(latest.Factors) ?? new List<RiskFactor>();
        }
        catch
        {
            try
            {
                var dict = JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(latest.Factors);
                if (dict != null)
                {
                    foreach (var kv in dict)
                    {
                        factors.Add(new RiskFactor
                        {
                            Name = kv.Key,
                            Value = kv.Value.GetDouble(),
                            Weight = 0,
                            Description = $"{kv.Key}: {kv.Value.GetDouble():F1}"
                        });
                    }
                }
            }
            catch { factors = new List<RiskFactor>(); }
        }

        return new RiskScoreResponse
        {
            Id = latest.Id,
            Score = latest.Score,
            RiskLevel = latest.RiskLevel.ToString(),
            Factors = factors,
            FatigueLevel = latest.FatigueLevel,
            DistractionLevel = latest.DistractionLevel,
            SpeedRisk = latest.SpeedRisk,
            Timestamp = latest.Timestamp,
            WarningMessage = GenerateWarningMessage(latest.RiskLevel, factors)
        };
    }

    public async Task<List<RiskScoreResponse>> GetRiskHistoryAsync(Guid userId, int hours = 24)
    {
        var cutoff = DateTime.UtcNow.AddHours(-hours);
        var scores = await _riskScoreRepository.FindAsync(
            s => s.UserId == userId && s.Timestamp >= cutoff);

        return scores.OrderByDescending(s => s.Timestamp).Select(s =>
        {
            var factors = new List<RiskFactor>();
            try
            {
                factors = JsonSerializer.Deserialize<List<RiskFactor>>(s.Factors) ?? new List<RiskFactor>();
            }
            catch
            {
                try
                {
                    var dict = JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(s.Factors);
                    if (dict != null)
                    {
                        foreach (var kv in dict)
                        {
                            factors.Add(new RiskFactor
                            {
                                Name = kv.Key,
                                Value = kv.Value.GetDouble(),
                                Weight = 0,
                                Description = $"{kv.Key}: {kv.Value.GetDouble():F1}"
                            });
                        }
                    }
                }
                catch { factors = new List<RiskFactor>(); }
            }
            return new RiskScoreResponse
            {
                Id = s.Id,
                Score = s.Score,
                RiskLevel = s.RiskLevel.ToString(),
                Factors = factors,
                FatigueLevel = s.FatigueLevel,
                DistractionLevel = s.DistractionLevel,
                SpeedRisk = s.SpeedRisk,
                Timestamp = s.Timestamp
            };
        }).ToList();
    }

    public async Task<RiskPrediction> GetRiskPredictionAsync(Guid userId)
    {
        var recentScores = await _riskScoreRepository.FindAsync(s => s.UserId == userId);
        var sortedScores = recentScores.OrderByDescending(s => s.Timestamp).ToList();

        var fatigueHistory = sortedScores.Take(20).Select(s => s.FatigueLevel).ToList();
        var distractionHistory = sortedScores.Take(20).Select(s => s.DistractionLevel).ToList();
        var speedHistory = sortedScores.Take(20).Select(s => s.SpeedRisk).ToList();

        var fatigueProbability = CalculateTrendProbability(fatigueHistory);
        var distractionProbability = CalculateTrendProbability(distractionHistory);
        var crashProbability = CalculateCrashProbability(fatigueProbability, distractionProbability, speedHistory);
        var timeToFatigue = EstimateTimeToFatigue(fatigueHistory);

        var warnings = new List<string>();
        if (fatigueProbability > 70) warnings.Add("High fatigue detected - consider taking a break");
        if (distractionProbability > 60) warnings.Add("Distraction levels rising - focus on the road");
        if (crashProbability > 50) warnings.Add("Elevated crash risk - reduce speed and increase awareness");

        return new RiskPrediction
        {
            FatigueProbability = Math.Round(fatigueProbability, 1),
            DistractionProbability = Math.Round(distractionProbability, 1),
            CrashProbability = Math.Round(crashProbability, 1),
            SpeedRiskScore = Math.Round(speedHistory.FirstOrDefault(), 1),
            TimeToFatigueMinutes = Math.Round(timeToFatigue, 0),
            Recommendation = GenerateRecommendation(fatigueProbability, distractionProbability, crashProbability),
            Warnings = warnings
        };
    }

    private List<RiskFactor> CalculateRiskFactors(SensorDataRequest current, List<SensorData> recentData)
    {
        var factors = new List<RiskFactor>();

        var speedRisk = CalculateSpeedRisk(current.Speed);
        factors.Add(new RiskFactor
        {
            Name = "Speed",
            Weight = 0.25,
            Value = speedRisk,
            Description = current.Speed > SpeedLimitKmh
                ? $"Speeding: {current.Speed:F1} km/h (limit: {SpeedLimitKmh} km/h)"
                : $"Speed within limits: {current.Speed:F1} km/h"
        });

        var brakingRisk = CalculateBrakingRisk(current, recentData);
        factors.Add(new RiskFactor
        {
            Name = "Braking",
            Weight = 0.15,
            Value = brakingRisk,
            Description = brakingRisk > 50
            ? "Harsh braking patterns detected"
            : "Braking behavior normal"
        });

        var accelerationRisk = CalculateAccelerationRisk(current, recentData);
        factors.Add(new RiskFactor
        {
            Name = "Acceleration",
            Weight = 0.15,
            Value = accelerationRisk,
            Description = accelerationRisk > 50
            ? "Aggressive acceleration detected"
            : "Acceleration patterns normal"
        });

        var corneringRisk = CalculateCorneringRisk(current);
        factors.Add(new RiskFactor
        {
            Name = "Cornering",
            Weight = 0.15,
            Value = corneringRisk,
            Description = corneringRisk > 50
            ? "Sharp cornering detected"
            : "Cornering behavior normal"
        });

        var fatigueRisk = CalculateFatigueRisk(recentData);
        factors.Add(new RiskFactor
        {
            Name = "Fatigue",
            Weight = 0.2,
            Value = fatigueRisk,
            Description = fatigueRisk > 60
            ? "Signs of driver fatigue detected"
            : "Driver appears alert"
        });

        var distractionRisk = CalculateDistractionRisk(current, recentData);
        factors.Add(new RiskFactor
        {
            Name = "Distraction",
            Weight = 0.1,
            Value = distractionRisk,
            Description = distractionRisk > 50
            ? "Possible distraction detected (screen active)"
            : "No significant distraction detected"
        });

        return factors;
    }

    private double CalculateSpeedRisk(double speed)
    {
        if (speed <= 0) return 0;
        if (speed <= SpeedLimitKmh * 0.8) return 10;
        if (speed <= SpeedLimitKmh) return 30;
        if (speed <= SpeedLimitKmh * 1.1) return 60;
        if (speed <= SpeedLimitKmh * 1.2) return 80;
        return 100;
    }

    private double CalculateBrakingRisk(SensorDataRequest current, List<SensorData> recentData)
    {
        var deceleration = current.AccelerometerZ;
        if (deceleration >= 0) return 10;

        var harshBrakingCount = recentData.Count(d =>
            d.AccelerometerZ < HarshBrakingThreshold);

        var baseRisk = Math.Min(100, Math.Abs(deceleration / HarshBrakingThreshold) * 50);
        var frequencyBonus = Math.Min(30, harshBrakingCount * 5);

        return Math.Min(100, baseRisk + frequencyBonus);
    }

    private double CalculateAccelerationRisk(SensorDataRequest current, List<SensorData> recentData)
    {
        var acceleration = current.AccelerometerY;
        if (acceleration <= 0) return 10;

        var harshAccelerationCount = recentData.Count(d =>
            d.AccelerometerY > HarshAccelerationThreshold);

        var baseRisk = Math.Min(100, (acceleration / HarshAccelerationThreshold) * 50);
        var frequencyBonus = Math.Min(30, harshAccelerationCount * 5);

        return Math.Min(100, baseRisk + frequencyBonus);
    }

    private double CalculateCorneringRisk(SensorDataRequest current)
    {
        var lateralForce = Math.Abs(current.GyroscopeX);
        if (lateralForce <= SharpCorneringThreshold * 0.5) return 10;
        if (lateralForce <= SharpCorneringThreshold) return 30;
        if (lateralForce <= SharpCorneringThreshold * 1.5) return 60;
        return Math.Min(100, (lateralForce / SharpCorneringThreshold) * 50);
    }

    private double CalculateFatigueRisk(List<SensorData> recentData)
    {
        if (!recentData.Any()) return 0;

        var timeSpan = (DateTime.UtcNow - recentData.First().Timestamp).TotalHours;
        var baseFatigue = Math.Min(80, (timeSpan / FatigueThresholdHours) * 60);

        var speedVariation = recentData.Select(d => d.Speed).ToList();
        var avgSpeed = speedVariation.Average();
        var speedStdDev = Math.Sqrt(speedVariation.Select(s => Math.Pow(s - avgSpeed, 2)).Average());

        var stabilityFactor = speedStdDev < 5 ? 15 : speedStdDev < 10 ? 5 : 0;

        return Math.Min(100, baseFatigue + stabilityFactor);
    }

    private double CalculateDistractionRisk(SensorDataRequest current, List<SensorData> recentData)
    {
        var baseRisk = current.ScreenActive ? 40.0 : 5.0;
        var recentScreenActive = recentData.Count(d => d.ScreenActive);
        var frequencyBonus = Math.Min(30, recentScreenActive * 10);

        return Math.Min(100, baseRisk + frequencyBonus);
    }

    private double CalculateOverallRiskScore(List<RiskFactor> factors)
    {
        return Math.Round(factors.Sum(f => f.Weight * f.Value), 1);
    }

    private RiskLevel DetermineRiskLevel(double score)
    {
        return score switch
        {
            < 25 => RiskLevel.Low,
            < 50 => RiskLevel.Medium,
            < 75 => RiskLevel.High,
            _ => RiskLevel.Critical
        };
    }

    private double CalculateTrendProbability(List<double> history)
    {
        if (!history.Any()) return 0;

        var recent = history.Take(5).DefaultIfEmpty(0).Average();
        var older = history.Skip(5).Take(5).DefaultIfEmpty(0).Average();

        var trend = recent - older;
        return Math.Min(100, Math.Max(0, recent + trend * 2));
    }

    private double CalculateCrashProbability(double fatigue, double distraction, List<double> speedHistory)
    {
        var speedFactor = speedHistory.Any() ? speedHistory.Average() : 0;
        return Math.Min(100, (fatigue * 0.3) + (distraction * 0.3) + (speedFactor * 0.4));
    }

    private double EstimateTimeToFatigue(List<double> fatigueHistory)
    {
        if (!fatigueHistory.Any()) return 240;

        var currentFatigue = fatigueHistory.First();
        if (currentFatigue >= 80) return 0;

        var rate = fatigueHistory.Count > 1
            ? (fatigueHistory.First() - fatigueHistory.Last()) / fatigueHistory.Count
            : 2.0;

        if (rate <= 0) return 240;

        return Math.Min(240, (80 - currentFatigue) / rate * 5);
    }

    private string GenerateWarningMessage(RiskLevel level, List<RiskFactor> factors)
    {
        return level switch
        {
            RiskLevel.Critical => "CRITICAL: Immediate danger detected. Consider stopping the vehicle.",
            RiskLevel.High => "WARNING: High risk conditions. Reduce speed and stay alert.",
            RiskLevel.Medium => "CAUTION: Moderate risk detected. Maintain awareness.",
            _ => null!
        };
    }

    private string GenerateRecommendation(double fatigue, double distraction, double crash)
    {
        if (crash > 70) return "Immediate rest recommended. High accident probability.";
        if (fatigue > 60) return "Take a 15-20 minute break to reduce fatigue.";
        if (distraction > 60) return "Minimize distractions. Focus on driving.";
        return "Continue driving safely. Maintain current awareness level.";
    }

    private async Task<List<SensorData>> GetRecentSensorDataAsync(Guid userId, int minutes)
    {
        var cutoff = DateTime.UtcNow.AddMinutes(-minutes);
        var data = await _sensorDataRepository.FindAsync(
            d => d.UserId == userId && d.Timestamp >= cutoff);
        return data.OrderByDescending(d => d.Timestamp).ToList();
    }
}
