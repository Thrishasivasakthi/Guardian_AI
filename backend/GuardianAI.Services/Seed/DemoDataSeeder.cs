using System.Text.Json;
using GuardianAI.Data.Context;
using GuardianAI.Data.Entities;
using GuardianAI.Data.Repositories;
using GuardianAI.Models.Crash;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace GuardianAI.Services.Seed;

public class DemoDataSeeder : ISeedService
{
    private readonly ApplicationDbContext _context;
    private readonly ILogger<DemoDataSeeder> _logger;
    private static readonly Random _random = new(42);
    private static readonly Guid DemoUserId = Guid.Parse("11111111-1111-1111-1111-111111111111");

    public DemoDataSeeder(ApplicationDbContext context, ILogger<DemoDataSeeder> logger)
    {
        _context = context;
        _logger = logger;
    }

    public async Task<bool> IsDatabaseEmptyAsync()
    {
        return !await _context.Users.AnyAsync();
    }

    public async Task SeedDemoDataAsync()
    {
        if (!await IsDatabaseEmptyAsync())
        {
            _logger.LogInformation("Database not empty, skipping seed");
            return;
        }

        _logger.LogInformation("Seeding demo data...");

        var user = CreateDemoUser();
        await _context.Users.AddAsync(user);

        var contacts = CreateEmergencyContacts();
        await _context.EmergencyContacts.AddRangeAsync(contacts);

        await _context.SaveChangesAsync();

        var sensorData = CreateSensorData();
        await _context.SensorDataRecords.AddRangeAsync(sensorData);

        var riskScores = CreateRiskScores();
        await _context.RiskScores.AddRangeAsync(riskScores);

        var crashEvents = CreateCrashEvents();
        await _context.CrashEvents.AddRangeAsync(crashEvents);
        await _context.SaveChangesAsync();

        var emergencyAlert = CreateEmergencyAlert(crashEvents[0].Id);
        await _context.EmergencyAlerts.AddAsync(emergencyAlert);

        var insuranceReport = CreateInsuranceReport(crashEvents[1].Id);
        await _context.InsuranceReports.AddAsync(insuranceReport);

        var witnessRecording = CreateWitnessRecording();
        await _context.WitnessRecordings.AddAsync(witnessRecording);

        var timeline = CreateIncidentTimeline(crashEvents[0].Id);
        await _context.IncidentTimelines.AddAsync(timeline);

        var driverScore = CreateDriverScore();
        await _context.DriverScores.AddAsync(driverScore);

        await _context.SaveChangesAsync();

        _logger.LogInformation("Demo data seeded successfully");
    }

    private User CreateDemoUser()
    {
        return new User
        {
            Id = DemoUserId,
            Email = "demo@guardianai.com",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("Demo123!"),
            FirstName = "Alex",
            LastName = "Johnson",
            PhoneNumber = "+1-415-555-0123",
            Role = UserRole.Driver,
            CreatedAt = DateTime.UtcNow.AddDays(-30),
            UpdatedAt = DateTime.UtcNow,
            IsActive = true
        };
    }

    private List<EmergencyContact> CreateEmergencyContacts()
    {
        return new List<EmergencyContact>
        {
            new()
            {
                Id = Guid.NewGuid(),
                UserId = DemoUserId,
                Name = "Sarah Johnson",
                PhoneNumber = "+1-415-555-0198",
                Relationship = "Spouse",
                IsPrimary = true
            },
            new()
            {
                Id = Guid.NewGuid(),
                UserId = DemoUserId,
                Name = "Mike Johnson",
                PhoneNumber = "+1-415-555-0234",
                Relationship = "Father",
                IsPrimary = false
            },
            new()
            {
                Id = Guid.NewGuid(),
                UserId = DemoUserId,
                Name = "Emily Chen",
                PhoneNumber = "+1-415-555-0312",
                Relationship = "Colleague",
                IsPrimary = false
            }
        };
    }

    private List<SensorData> CreateSensorData()
    {
        var data = new List<SensorData>();
        var startTime = DateTime.UtcNow.AddDays(-30);
        var baseLat = 37.7749;
        var baseLon = -122.4194;
        var lat = baseLat;
        var lon = baseLon;
        var speed = 0.0;

        for (int day = 0; day < 30; day++)
        {
            var readingsPerDay = 8 + _random.Next(0, 5);
            for (int reading = 0; reading < readingsPerDay; reading++)
            {
                var timestamp = startTime.AddDays(day).AddHours(7 + reading * 2);
                timestamp = timestamp.AddMinutes(_random.Next(-30, 30));

                var isRisky = day > 20 && day < 27;
                var speedVariation = isRisky ? 15.0 : 5.0;
                speed = Math.Clamp(speed + (_random.NextDouble() - 0.5) * speedVariation, 0, isRisky ? 130 : 80);

                var accelBase = isRisky ? 1.5 : 0.3;
                var gyroBase = isRisky ? 1.0 : 0.2;

                lat += (_random.NextDouble() - 0.5) * 0.002;
                lon += (_random.NextDouble() - 0.5) * 0.002;

                lat = Math.Clamp(lat, baseLat - 0.05, baseLat + 0.05);
                lon = Math.Clamp(lon, baseLon - 0.05, baseLon + 0.05);

                var sensorData = new SensorData
                {
                    Id = Guid.NewGuid(),
                    UserId = DemoUserId,
                    Timestamp = timestamp,
                    Latitude = lat,
                    Longitude = lon,
                    AccelerometerX = _random.NextDouble() * accelBase * 2 - accelBase,
                    AccelerometerY = _random.NextDouble() * accelBase * 2 - accelBase,
                    AccelerometerZ = 9.81 + (_random.NextDouble() - 0.5) * 0.5,
                    GyroscopeX = _random.NextDouble() * gyroBase * 2 - gyroBase,
                    GyroscopeY = _random.NextDouble() * gyroBase * 2 - gyroBase,
                    GyroscopeZ = _random.NextDouble() * gyroBase * 2 - gyroBase,
                    Speed = Math.Round(speed, 2),
                    ScreenActive = _random.NextDouble() > 0.7,
                    BatteryLevel = 50 + _random.Next(0, 50)
                };
                data.Add(sensorData);
            }
        }
        return data;
    }

    private List<RiskScore> CreateRiskScores()
    {
        var scores = new List<RiskScore>();
        var startTime = DateTime.UtcNow.AddDays(-30);

        var riskLevels = new[]
        {
            (score: 25, level: RiskLevel.Low, fatigue: 0.1, distraction: 0.05, speedRisk: 0.1),
            (score: 30, level: RiskLevel.Low, fatigue: 0.15, distraction: 0.1, speedRisk: 0.15),
            (score: 55, level: RiskLevel.Medium, fatigue: 0.35, distraction: 0.3, speedRisk: 0.4),
            (score: 75, level: RiskLevel.High, fatigue: 0.6, distraction: 0.5, speedRisk: 0.7),
            (score: 85, level: RiskLevel.High, fatigue: 0.7, distraction: 0.65, speedRisk: 0.8),
        };

        for (int i = 0; i < riskLevels.Length; i++)
        {
            var risk = riskLevels[i];
            scores.Add(new RiskScore
            {
                Id = Guid.NewGuid(),
                UserId = DemoUserId,
                Score = risk.score,
                RiskLevel = risk.level,
                Factors = JsonSerializer.Serialize(new
                {
                    fatigue = risk.fatigue,
                    distraction = risk.distraction,
                    speedRisk = risk.speedRisk,
                    weather = "clear",
                    roadCondition = "dry"
                }),
                Timestamp = startTime.AddDays(i * 6).AddHours(14),
                FatigueLevel = risk.fatigue,
                DistractionLevel = risk.distraction,
                SpeedRisk = risk.speedRisk
            });
        }
        return scores;
    }

    private List<CrashEvent> CreateCrashEvents()
    {
        var startTime = DateTime.UtcNow.AddDays(-30);
        return new List<CrashEvent>
        {
            new()
            {
                Id = Guid.NewGuid(),
                UserId = DemoUserId,
                Timestamp = startTime.AddDays(25).AddHours(16).AddMinutes(23),
                Latitude = 37.7849,
                Longitude = -122.4094,
                Severity = CrashSeverity.Moderate,
                ImpactForce = 4.2,
                IsConfirmed = true,
                IsFalsePositive = false,
                SensorSnapshot = JsonSerializer.Serialize(new
                {
                    accelerometerX = 8.5,
                    accelerometerY = -3.2,
                    accelerometerZ = 12.1,
                    speed = 65,
                    gForce = 4.2,
                    duration = 0.15,
                    type = "frontal_impact"
                })
            },
            new()
            {
                Id = Guid.NewGuid(),
                UserId = DemoUserId,
                Timestamp = startTime.AddDays(28).AddHours(9).AddMinutes(45),
                Latitude = 37.7649,
                Longitude = -122.4294,
                Severity = CrashSeverity.Minor,
                ImpactForce = 1.8,
                IsConfirmed = true,
                IsFalsePositive = false,
                SensorSnapshot = JsonSerializer.Serialize(new
                {
                    accelerometerX = 3.2,
                    accelerometerY = 2.1,
                    accelerometerZ = 10.5,
                    speed = 25,
                    gForce = 1.8,
                    duration = 0.08,
                    type = "side_impact"
                })
            }
        };
    }

    private EmergencyAlert CreateEmergencyAlert(Guid crashEventId)
    {
        var contactIds = _context.EmergencyContacts
            .Where(c => c.UserId == DemoUserId)
            .Select(c => c.Id)
            .ToList();

        return new EmergencyAlert
        {
            Id = Guid.NewGuid(),
            UserId = DemoUserId,
            CrashEventId = crashEventId,
            Timestamp = DateTime.UtcNow.AddDays(-5).AddHours(16).AddMinutes(24),
            Status = AlertStatus.Resolved,
            Latitude = 37.7849,
            Longitude = -122.4094,
            ContactsNotified = JsonSerializer.Serialize(contactIds),
            AiSummary = "Moderate frontal impact detected. Driver conscious and responsive. Emergency contacts notified. No critical injuries reported. Vehicle sustained front-end damage."
        };
    }

    private InsuranceReport CreateInsuranceReport(Guid crashEventId)
    {
        return new InsuranceReport
        {
            Id = Guid.NewGuid(),
            UserId = DemoUserId,
            CrashEventId = crashEventId,
            CreatedAt = DateTime.UtcNow.AddDays(-2),
            ReportData = JsonSerializer.Serialize(new
            {
                userName = "Alex Johnson",
                userEmail = "demo@guardianai.com",
                userPhone = "+1-415-555-0123",
                crashEventId,
                severity = "Minor",
                impactForce = 1.8,
                latitude = 37.7649,
                longitude = -122.4294,
                aiGeneratedReport = "Minor side-impact collision detected at low speed. Vehicle sustained minor cosmetic damage to the passenger side. Driver reported no injuries. Impact force of 1.8g suggests limited structural damage. Recommend professional vehicle inspection.",
                generatedAt = DateTime.UtcNow.AddDays(-2)
            }),
            ClaimStatus = ClaimStatus.Submitted
        };
    }

    private WitnessRecording CreateWitnessRecording()
    {
        return new WitnessRecording
        {
            Id = Guid.NewGuid(),
            UserId = DemoUserId,
            Timestamp = DateTime.UtcNow.AddDays(-2).AddHours(10),
            Latitude = 37.7649,
            Longitude = -122.4294,
            AudioUrl = "/recordings/demo-witness.m4a",
            Transcription = "I was driving southbound on Market Street when I saw the silver sedan swerve slightly into the right lane. There was a brief contact with the parked vehicle. The driver stopped immediately and got out to check the damage. It looked like just a small dent on the rear bumper. The other driver was very calm and cooperative.",
            Summary = "Eyewitness observed minor side-swipe collision between silver sedan and parked vehicle. Driver was cooperative and stopped immediately. Damage appeared cosmetic only.",
            Duration = 45
        };
    }

    private IncidentTimeline CreateIncidentTimeline(Guid crashEventId)
    {
        var events = new List<object>
        {
            new { time = "16:22:10", event_name = "Normal driving detected", details = "Speed 45 km/h, lane keeping stable" },
            new { time = "16:22:30", event_name = "Speed increase detected", details = "Acceleration to 65 km/h" },
            new { time = "16:23:00", event_name = "Sudden swerve detected", details = "Sharp left turn input detected" },
            new { time = "16:23:05", event_name = "Impact detected", details = "Frontal impact at 4.2g" },
            new { time = "16:23:06", event_name = "Vehicle stopped", details = "Speed dropped to 0" },
            new { time = "16:23:10", event_name = "Emergency alert triggered", details = "AI system initiated emergency response" },
            new { time = "16:23:15", event_name = "Emergency contacts notified", details = "SMS and push notifications sent" },
            new { time = "16:25:00", event_name = "Driver confirmed safety", details = "Driver reported no critical injuries" },
        };

        return new IncidentTimeline
        {
            Id = Guid.NewGuid(),
            CrashEventId = crashEventId,
            Events = JsonSerializer.Serialize(events),
            GeneratedAt = DateTime.UtcNow.AddDays(-5),
            AiAnalysis = "Timeline analysis reveals a sequence of events leading to a moderate frontal impact. Initial normal driving was followed by an unexpected lane departure, resulting in collision with an obstacle. The AI emergency system responded within 5 seconds, triggering alerts and notifying emergency contacts promptly."
        };
    }

    private DriverScore CreateDriverScore()
    {
        return new DriverScore
        {
            Id = Guid.NewGuid(),
            UserId = DemoUserId,
            OverallScore = 72.5,
            SpeedScore = 68.0,
            BrakingScore = 75.0,
            AccelerationScore = 70.0,
            CorneringScore = 73.0,
            FatigueScore = 80.0,
            DistractionScore = 68.0,
            Period = DateTime.UtcNow.AddDays(-30).ToString("yyyy-MM") + "_monthly",
            CalculatedAt = DateTime.UtcNow.AddDays(-1)
        };
    }
}
