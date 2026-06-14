using Microsoft.AspNetCore.Mvc;
using System.Collections.Concurrent;
using System.Text.Json;
using GuardianAI.Data.Context;
using GuardianAI.Data.Entities;

namespace GuardianAI.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SimulatorController : ControllerBase
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<SimulatorController> _logger;
    private static readonly ConcurrentBag<SimulatorState> _states = new();
    private static CancellationTokenSource? _cts;
    private static Task? _runningTask;
    private static bool _isRunning;
    private static readonly object _lock = new();

    public SimulatorController(IServiceScopeFactory scopeFactory, ILogger<SimulatorController> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    [HttpPost("start")]
    public IActionResult Start()
    {
        lock (_lock)
        {
            if (_isRunning)
                return BadRequest(new { message = "Simulator is already running" });

            _cts = new CancellationTokenSource();
            _isRunning = true;

            _runningTask = Task.Run(() => RunSimulator(_cts.Token));
        }

        _logger.LogInformation("Sensor data simulator started");
        return Ok(new { message = "Simulator started", status = "running" });
    }

    [HttpPost("stop")]
    public IActionResult Stop()
    {
        lock (_lock)
        {
            if (!_isRunning)
                return BadRequest(new { message = "Simulator is not running" });

            _cts?.Cancel();
            _isRunning = false;
        }

        _logger.LogInformation("Sensor data simulator stopped");
        return Ok(new { message = "Simulator stopped", status = "stopped" });
    }

    [HttpGet("status")]
    public IActionResult Status()
    {
        var state = _states.OrderByDescending(s => s.LastUpdate).FirstOrDefault();
        return Ok(new
        {
            isRunning = _isRunning,
            lastUpdate = state?.LastUpdate.ToString("yyyy-MM-dd HH:mm:ss UTC"),
            currentSpeed = state?.Speed ?? 0,
            currentLat = state?.Latitude ?? 37.7749,
            currentLon = state?.Longitude ?? -122.4194,
            totalReadings = state?.TotalReadings ?? 0,
            eventsDetected = state?.EventsDetected ?? 0
        });
    }

    private async Task RunSimulator(CancellationToken ct)
    {
        var state = new SimulatorState
        {
            LastUpdate = DateTime.UtcNow,
            Latitude = 37.7749,
            Longitude = -122.4194,
            Speed = 0,
            Heading = 0,
            TotalReadings = 0,
            EventsDetected = 0
        };
        _states.Add(state);

        var random = new Random();
        var baseLat = 37.7749;
        var baseLon = -122.4194;

        while (!ct.IsCancellationRequested)
        {
            try
            {
                var (newSpeed, eventDetected) = SimulateDrivingBehavior(state, random);
                state.Speed = newSpeed;
                state.Heading += (random.NextDouble() - 0.5) * 30;
                if (state.Heading < 0) state.Heading += 360;
                if (state.Heading >= 360) state.Heading -= 360;

                var headingRad = state.Heading * Math.PI / 180;
                var speedKmPerSec = state.Speed / 3600.0;
                var latChange = speedKmPerSec * Math.Cos(headingRad) * 0.009;
                var lonChange = speedKmPerSec * Math.Sin(headingRad) * 0.009 / Math.Cos(state.Latitude * Math.PI / 180);

                state.Latitude += latChange;
                state.Longitude += lonChange;

                state.Latitude = Math.Clamp(state.Latitude, baseLat - 0.05, baseLat + 0.05);
                state.Longitude = Math.Clamp(state.Longitude, baseLon - 0.05, baseLon + 0.05);

                var accelX = state.Speed > 0
                    ? (random.NextDouble() - 0.5) * (state.Speed / 50.0) * 2
                    : (random.NextDouble() - 0.5) * 0.2;
                var accelY = state.Speed > 0
                    ? (random.NextDouble() - 0.5) * (state.Speed / 50.0) * 2
                    : (random.NextDouble() - 0.5) * 0.2;
                var accelZ = 9.81 + (random.NextDouble() - 0.5) * 0.5;

                var gyroX = state.Speed > 20
                    ? (random.NextDouble() - 0.5) * 1.5
                    : (random.NextDouble() - 0.5) * 0.3;
                var gyroY = state.Speed > 20
                    ? (random.NextDouble() - 0.5) * 1.5
                    : (random.NextDouble() - 0.5) * 0.3;
                var gyroZ = (random.NextDouble() - 0.5) * 0.5;

                if (eventDetected is not null)
                {
                    state.EventsDetected++;
                    _logger.LogWarning("Driving event detected: {Event} at speed {Speed} km/h",
                        eventDetected, state.Speed);
                }

                using var scope = _scopeFactory.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

                var sensorData = new SensorData
                {
                    Id = Guid.NewGuid(),
                    UserId = Guid.Parse("11111111-1111-1111-1111-111111111111"),
                    Timestamp = DateTime.UtcNow,
                    Latitude = Math.Round(state.Latitude, 6),
                    Longitude = Math.Round(state.Longitude, 6),
                    AccelerometerX = Math.Round(accelX, 4),
                    AccelerometerY = Math.Round(accelY, 4),
                    AccelerometerZ = Math.Round(accelZ, 4),
                    GyroscopeX = Math.Round(gyroX, 4),
                    GyroscopeY = Math.Round(gyroY, 4),
                    GyroscopeZ = Math.Round(gyroZ, 4),
                    Speed = Math.Round(state.Speed, 2),
                    ScreenActive = random.NextDouble() > 0.7,
                    BatteryLevel = 50 + random.Next(0, 50)
                };

                await db.SensorDataRecords.AddAsync(sensorData, ct);

                var riskScore = CalculateRiskScore(state, random);
                var riskEntity = new RiskScore
                {
                    Id = Guid.NewGuid(),
                    UserId = Guid.Parse("11111111-1111-1111-1111-111111111111"),
                    Score = riskScore.Score,
                    RiskLevel = riskScore.Level,
                    Factors = JsonSerializer.Serialize(new
                    {
                        speedRisk = riskScore.SpeedRisk,
                        fatigue = riskScore.Fatigue,
                        distraction = riskScore.Distraction,
                        weather = "clear",
                        roadCondition = "dry",
                        eventDetected
                    }),
                    Timestamp = DateTime.UtcNow,
                    FatigueLevel = riskScore.Fatigue,
                    DistractionLevel = riskScore.Distraction,
                    SpeedRisk = riskScore.SpeedRisk
                };

                await db.RiskScores.AddAsync(riskEntity, ct);
                await db.SaveChangesAsync(ct);

                state.TotalReadings++;
                state.LastUpdate = DateTime.UtcNow;

                await Task.Delay(2000, ct);
            }
            catch (OperationCanceledException)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in simulator");
                await Task.Delay(5000, ct);
            }
        }

        _logger.LogInformation("Simulator stopped. Total readings: {Count}", state.TotalReadings);
    }

    private (double speed, string? eventDetected) SimulateDrivingBehavior(SimulatorState state, Random random)
    {
        var speed = state.Speed;
        var eventDetected = (string?)null;

        if (speed < 5)
        {
            speed += random.NextDouble() * 5;
        }
        else if (speed < 50)
        {
            speed += (random.NextDouble() - 0.45) * 10;
        }
        else if (speed < 80)
        {
            speed += (random.NextDouble() - 0.5) * 8;
        }
        else
        {
            speed += (random.NextDouble() - 0.6) * 12;
        }

        if (random.NextDouble() < 0.05 && speed > 20)
        {
            speed = Math.Max(0, speed - 20);
            eventDetected = "hard_braking";
        }

        if (random.NextDouble() < 0.03 && speed > 40)
        {
            speed *= 1.3;
            eventDetected = "sudden_acceleration";
        }

        if (random.NextDouble() < 0.04 && speed > 30)
        {
            eventDetected = "sharp_turn";
        }

        speed = Math.Clamp(speed, 0, 120);

        return (speed, eventDetected);
    }

    private (int Score, RiskLevel Level, double SpeedRisk, double Fatigue, double Distraction) CalculateRiskScore(
        SimulatorState state, Random random)
    {
        var speedRisk = state.Speed / 120.0;
        var fatigue = 0.2 + random.NextDouble() * 0.3;
        var distraction = 0.1 + random.NextDouble() * 0.3;
        var eventFactor = state.EventsDetected > 5 ? 0.3 : 0;

        var overall = (speedRisk * 40 + fatigue * 30 + distraction * 20 + eventFactor * 10);
        overall = Math.Clamp(overall, 0, 100);

        var level = overall switch
        {
            < 30 => RiskLevel.Low,
            < 60 => RiskLevel.Medium,
            < 80 => RiskLevel.High,
            _ => RiskLevel.Critical
        };

        return ((int)overall, level, speedRisk, fatigue, distraction);
    }

    private class SimulatorState
    {
        public DateTime LastUpdate { get; set; }
        public double Latitude { get; set; }
        public double Longitude { get; set; }
        public double Speed { get; set; }
        public double Heading { get; set; }
        public int TotalReadings { get; set; }
        public int EventsDetected { get; set; }
    }
}
