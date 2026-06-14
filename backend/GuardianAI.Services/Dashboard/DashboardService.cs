using GuardianAI.Data.Entities;
using GuardianAI.Data.Repositories;
using GuardianAI.Models.Crash;
using GuardianAI.Models.Dashboard;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace GuardianAI.Services.Dashboard;

public class DashboardService : IDashboardService
{
    private readonly IRepository<CrashEvent> _crashEventRepository;
    private readonly IRepository<EmergencyAlert> _alertRepository;
    private readonly IRepository<RiskScore> _riskScoreRepository;
    private readonly IRepository<SensorData> _sensorDataRepository;
    private readonly IRepository<DriverScore> _driverScoreRepository;
    private readonly IUserRepository _userRepository;
    private readonly ILogger<DashboardService> _logger;

    public DashboardService(
        IRepository<CrashEvent> crashEventRepository,
        IRepository<EmergencyAlert> alertRepository,
        IRepository<RiskScore> riskScoreRepository,
        IRepository<SensorData> sensorDataRepository,
        IRepository<DriverScore> driverScoreRepository,
        IUserRepository userRepository,
        ILogger<DashboardService> logger)
    {
        _crashEventRepository = crashEventRepository;
        _alertRepository = alertRepository;
        _riskScoreRepository = riskScoreRepository;
        _sensorDataRepository = sensorDataRepository;
        _driverScoreRepository = driverScoreRepository;
        _userRepository = userRepository;
        _logger = logger;
    }

    public async Task<DashboardStats> GetDashboardStatsAsync(Guid userId)
    {
        var crashEvents = await _crashEventRepository.FindAsync(c => c.UserId == userId);
        var alerts = await _alertRepository.FindAsync(a => a.UserId == userId);
        var riskScores = await _riskScoreRepository.FindAsync(r => r.UserId == userId);
        var sensorData = await _sensorDataRepository.FindAsync(s => s.UserId == userId);

        var crashList = crashEvents.ToList();
        var alertList = alerts.ToList();
        var riskList = riskScores.OrderByDescending(r => r.Timestamp).ToList();
        var sensorList = sensorData.ToList();

        var avgRisk = riskList.Any() ? riskList.Average(r => r.Score) : 0;
        var activeAlerts = alertList.Count(a => a.Status == AlertStatus.Active);
        var totalHours = sensorList.Any()
            ? (sensorList.Max(s => s.Timestamp) - sensorList.Min(s => s.Timestamp)).TotalHours
            : 0;

        return new DashboardStats
        {
            TotalIncidents = crashList.Count + alertList.Count,
            ActiveAlerts = activeAlerts,
            AverageRiskScore = Math.Round(avgRisk, 1),
            DriverScore = CalculateDriverScore(riskList),
            TotalDrivingHours = (int)totalHours,
            TotalMilesDriven = CalculateTotalMiles(sensorList),
            EmergencyCount = alertList.Count,
            CrashCount = crashList.Count,
            LastUpdated = DateTime.UtcNow
        };
    }

    public async Task<List<IncidentHistoryItem>> GetIncidentHistoryAsync(Guid userId, int limit = 50)
    {
        var incidents = new List<IncidentHistoryItem>();

        var crashes = await _crashEventRepository.FindAsync(c => c.UserId == userId);
        foreach (var crash in crashes.OrderByDescending(c => c.Timestamp).Take(limit / 2))
        {
            incidents.Add(new IncidentHistoryItem
            {
                Id = crash.Id,
                Type = "Crash",
                Severity = crash.Severity.ToString(),
                Timestamp = crash.Timestamp,
                Latitude = crash.Latitude,
                Longitude = crash.Longitude,
                Description = $"Impact force: {crash.ImpactForce}G",
                Status = crash.IsConfirmed ? "Confirmed" : "Pending"
            });
        }

        var alerts = await _alertRepository.FindAsync(a => a.UserId == userId);
        foreach (var alert in alerts.OrderByDescending(a => a.Timestamp).Take(limit / 2))
        {
            incidents.Add(new IncidentHistoryItem
            {
                Id = alert.Id,
                Type = "Emergency",
                Severity = "High",
                Timestamp = alert.Timestamp,
                Latitude = alert.Latitude,
                Longitude = alert.Longitude,
                Description = alert.AiSummary,
                Status = alert.Status.ToString()
            });
        }

        return incidents.OrderByDescending(i => i.Timestamp).Take(limit).ToList();
    }

    public async Task<DriverScoreResponse> GetDriverScoreAsync(Guid userId, string period = "weekly")
    {
        var scores = await _driverScoreRepository.FindAsync(
            s => s.UserId == userId && s.Period == period);

        var latestScore = scores.OrderByDescending(s => s.CalculatedAt).FirstOrDefault();
        var previousScore = scores.OrderByDescending(s => s.CalculatedAt).Skip(1).FirstOrDefault();

        if (latestScore == null)
        {
            return new DriverScoreResponse
            {
                OverallScore = 85,
                SpeedScore = 90,
                BrakingScore = 85,
                AccelerationScore = 80,
                CorneringScore = 85,
                FatigueScore = 90,
                DistractionScore = 85,
                Period = period,
                CalculatedAt = DateTime.UtcNow
            };
        }

        var trends = new List<ScoreTrend>();
        if (previousScore != null)
        {
            trends.Add(new ScoreTrend { Metric = "Speed", PreviousScore = previousScore.SpeedScore, CurrentScore = latestScore.SpeedScore, Change = latestScore.SpeedScore - previousScore.SpeedScore });
            trends.Add(new ScoreTrend { Metric = "Braking", PreviousScore = previousScore.BrakingScore, CurrentScore = latestScore.BrakingScore, Change = latestScore.BrakingScore - previousScore.BrakingScore });
            trends.Add(new ScoreTrend { Metric = "Acceleration", PreviousScore = previousScore.AccelerationScore, CurrentScore = latestScore.AccelerationScore, Change = latestScore.AccelerationScore - previousScore.AccelerationScore });
            trends.Add(new ScoreTrend { Metric = "Cornering", PreviousScore = previousScore.CorneringScore, CurrentScore = latestScore.CorneringScore, Change = latestScore.CorneringScore - previousScore.CorneringScore });
            trends.Add(new ScoreTrend { Metric = "Fatigue", PreviousScore = previousScore.FatigueScore, CurrentScore = latestScore.FatigueScore, Change = latestScore.FatigueScore - previousScore.FatigueScore });
            trends.Add(new ScoreTrend { Metric = "Distraction", PreviousScore = previousScore.DistractionScore, CurrentScore = latestScore.DistractionScore, Change = latestScore.DistractionScore - previousScore.DistractionScore });
        }

        return new DriverScoreResponse
        {
            OverallScore = latestScore.OverallScore,
            SpeedScore = latestScore.SpeedScore,
            BrakingScore = latestScore.BrakingScore,
            AccelerationScore = latestScore.AccelerationScore,
            CorneringScore = latestScore.CorneringScore,
            FatigueScore = latestScore.FatigueScore,
            DistractionScore = latestScore.DistractionScore,
            Period = period,
            CalculatedAt = latestScore.CalculatedAt,
            Trends = trends
        };
    }

    public async Task<List<LiveLocation>> GetLiveLocationsAsync(List<Guid> userIds)
    {
        var locations = new List<LiveLocation>();

        foreach (var userId in userIds)
        {
            var user = await _userRepository.GetByIdAsync(userId);
            if (user == null) continue;

            var sensorData = await _sensorDataRepository.FindAsync(
                s => s.UserId == userId);
            var latestSensor = sensorData.OrderByDescending(s => s.Timestamp).FirstOrDefault();

            var riskScores = await _riskScoreRepository.FindAsync(
                r => r.UserId == userId);
            var latestRisk = riskScores.OrderByDescending(r => r.Timestamp).FirstOrDefault();

            if (latestSensor != null)
            {
                locations.Add(new LiveLocation
                {
                    UserId = userId,
                    UserName = $"{user.FirstName} {user.LastName}",
                    Latitude = latestSensor.Latitude,
                    Longitude = latestSensor.Longitude,
                    Speed = latestSensor.Speed,
                    RiskScore = latestRisk?.Score ?? 0,
                    LastUpdated = latestSensor.Timestamp
                });
            }
        }

        return locations;
    }

    public async Task<AnalyticsData> GetAnalyticsAsync(Guid userId, DateTime? startDate = null, DateTime? endDate = null)
    {
        var start = startDate ?? DateTime.UtcNow.AddDays(-30);
        var end = endDate ?? DateTime.UtcNow;

        var crashes = await _crashEventRepository.FindAsync(
            c => c.UserId == userId && c.Timestamp >= start && c.Timestamp <= end);
        var alerts = await _alertRepository.FindAsync(
            a => a.UserId == userId && a.Timestamp >= start && a.Timestamp <= end);
        var riskScores = await _riskScoreRepository.FindAsync(
            r => r.UserId == userId && r.Timestamp >= start && r.Timestamp <= end);

        var crashList = crashes.ToList();
        var alertList = alerts.ToList();
        var riskList = riskScores.ToList();

        var dailyIncidents = GenerateDailyStats(crashList, alertList, riskList, start, end);
        var riskDistribution = GenerateRiskDistribution(riskList);
        var severityBreakdown = GenerateSeverityBreakdown(crashList);
        var peakHours = GeneratePeakHours(crashList, alertList);

        var confirmedCrashes = crashList.Count(c => c.IsConfirmed);
        var falsePositives = crashList.Count(c => c.IsFalsePositive);
        var totalDetections = crashList.Count;

        return new AnalyticsData
        {
            DailyIncidents = dailyIncidents,
            RiskDistribution = riskDistribution,
            SeverityBreakdown = severityBreakdown,
            AverageResponseTime = CalculateAverageResponseTime(alertList),
            FalsePositiveRate = totalDetections > 0
                ? Math.Round((double)falsePositives / totalDetections * 100, 1)
                : 0,
            PeakIncidentHours = peakHours
        };
    }

    private double CalculateDriverScore(List<RiskScore> riskScores)
    {
        if (!riskScores.Any()) return 85;

        var avgScore = riskScores.Average(r => r.Score);
        return Math.Round(Math.Max(0, Math.Min(100, 100 - avgScore)), 1);
    }

    private int CalculateTotalMiles(List<SensorData> sensorData)
    {
        if (sensorData.Count < 2) return 0;

        var sorted = sensorData.OrderBy(s => s.Timestamp).ToList();
        double totalMiles = 0;

        for (int i = 1; i < sorted.Count; i++)
        {
            var distance = CalculateDistance(
                sorted[i - 1].Latitude, sorted[i - 1].Longitude,
                sorted[i].Latitude, sorted[i].Longitude);
            totalMiles += distance;
        }

        return (int)totalMiles;
    }

    private double CalculateDistance(double lat1, double lon1, double lat2, double lon2)
    {
        var R = 3959.0;
        var dLat = ToRadians(lat2 - lat1);
        var dLon = ToRadians(lon2 - lon1);
        var a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2) +
                Math.Cos(ToRadians(lat1)) * Math.Cos(ToRadians(lat2)) *
                Math.Sin(dLon / 2) * Math.Sin(dLon / 2);
        var c = 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));
        return R * c;
    }

    private double ToRadians(double deg) => deg * Math.PI / 180;

    private List<DailyStats> GenerateDailyStats(
        List<CrashEvent> crashes, List<EmergencyAlert> alerts,
        List<RiskScore> riskScores, DateTime start, DateTime end)
    {
        var stats = new List<DailyStats>();
        var current = start.Date;

        while (current <= end.Date)
        {
            var dayCrashes = crashes.Count(c => c.Timestamp.Date == current);
            var dayAlerts = alerts.Count(a => a.Timestamp.Date == current);
            var dayRisks = riskScores.Where(r => r.Timestamp.Date == current).ToList();

            stats.Add(new DailyStats
            {
                Date = current,
                IncidentCount = dayCrashes + dayAlerts,
                AverageRiskScore = dayRisks.Any() ? Math.Round(dayRisks.Average(r => r.Score), 1) : 0
            });

            current = current.AddDays(1);
        }

        return stats;
    }

    private List<RiskDistribution> GenerateRiskDistribution(List<RiskScore> riskScores)
    {
        if (!riskScores.Any()) return new List<RiskDistribution>();

        var total = riskScores.Count;
        var low = riskScores.Count(r => r.RiskLevel == RiskLevel.Low);
        var medium = riskScores.Count(r => r.RiskLevel == RiskLevel.Medium);
        var high = riskScores.Count(r => r.RiskLevel == RiskLevel.High);
        var critical = riskScores.Count(r => r.RiskLevel == RiskLevel.Critical);

        return new List<RiskDistribution>
        {
            new() { Level = "Low", Count = low, Percentage = Math.Round((double)low / total * 100, 1) },
            new() { Level = "Medium", Count = medium, Percentage = Math.Round((double)medium / total * 100, 1) },
            new() { Level = "High", Count = high, Percentage = Math.Round((double)high / total * 100, 1) },
            new() { Level = "Critical", Count = critical, Percentage = Math.Round((double)critical / total * 100, 1) }
        };
    }

    private List<SeverityCount> GenerateSeverityBreakdown(List<CrashEvent> crashes)
    {
        return new List<SeverityCount>
        {
            new() { Severity = "Minor", Count = crashes.Count(c => c.Severity == CrashSeverity.Minor) },
            new() { Severity = "Moderate", Count = crashes.Count(c => c.Severity == CrashSeverity.Moderate) },
            new() { Severity = "Severe", Count = crashes.Count(c => c.Severity == CrashSeverity.Severe) },
            new() { Severity = "Critical", Count = crashes.Count(c => c.Severity == CrashSeverity.Critical) }
        };
    }

    private double CalculateAverageResponseTime(List<EmergencyAlert> alerts)
    {
        if (!alerts.Any()) return 0;

        var responseTimes = alerts
            .Where(a => a.Status != AlertStatus.Active)
            .Select(a => (DateTime.UtcNow - a.Timestamp).TotalSeconds)
            .ToList();

        return responseTimes.Any() ? Math.Round(responseTimes.Average(), 1) : 0;
    }

    private List<PeakHour> GeneratePeakHours(List<CrashEvent> crashes, List<EmergencyAlert> alerts)
    {
        var allIncidents = crashes.Select(c => c.Timestamp)
            .Concat(alerts.Select(a => a.Timestamp));

        return allIncidents
            .GroupBy(t => t.Hour)
            .Select(g => new PeakHour { Hour = g.Key, IncidentCount = g.Count() })
            .OrderByDescending(p => p.IncidentCount)
            .Take(5)
            .ToList();
    }
}
