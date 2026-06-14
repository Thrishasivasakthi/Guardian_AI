using System.Text.Json;
using GuardianAI.Data.Entities;
using GuardianAI.Data.Repositories;
using GuardianAI.Models.Crash;
using GuardianAI.Models.Risk;
using GuardianAI.Services.AI;
using Microsoft.Extensions.Logging;

namespace GuardianAI.Services.Crash;

public class CrashService : ICrashService
{
    private readonly IRepository<CrashEvent> _crashEventRepository;
    private readonly IRepository<SensorData> _sensorDataRepository;
    private readonly IRepository<IncidentTimeline> _timelineRepository;
    private readonly IAiService _aiService;
    private readonly ILogger<CrashService> _logger;

    private const double ImpactThresholdG = 4.0;
    private const double SevereImpactG = 8.0;
    private const double CriticalImpactG = 12.0;
    private const double RolloverThreshold = 45.0;
    private const int SilenceTimeoutSeconds = 30;

    public CrashService(
        IRepository<CrashEvent> crashEventRepository,
        IRepository<SensorData> sensorDataRepository,
        IRepository<IncidentTimeline> timelineRepository,
        IAiService aiService,
        ILogger<CrashService> logger)
    {
        _crashEventRepository = crashEventRepository;
        _sensorDataRepository = sensorDataRepository;
        _timelineRepository = timelineRepository;
        _aiService = aiService;
        _logger = logger;
    }

    public async Task<CrashEventResponse> ReportCrashAsync(Guid userId, CrashReportRequest request)
    {
        var severity = DetermineSeverity(request.ImpactForce);

        var crashEvent = new CrashEvent
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Timestamp = DateTime.UtcNow,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            Severity = severity,
            ImpactForce = request.ImpactForce,
            IsConfirmed = true,
            IsFalsePositive = false,
            SensorSnapshot = request.SensorSnapshot ?? "{}",
            AudioLogUrl = request.AudioLogUrl
        };

        await _crashEventRepository.AddAsync(crashEvent);

        _logger.LogWarning("Crash reported for user {UserId}: Severity={Severity}, Force={Force}G",
            userId, severity, request.ImpactForce);

        return MapToResponse(crashEvent);
    }

    public async Task<CrashEventResponse> DetectCrashAsync(Guid userId, SensorDataRequest sensorData)
    {
        var impactForce = CalculateImpactForce(sensorData);
        var hasRollover = DetectRollover(sensorData);
        var hasHardBraking = DetectHardBraking(sensorData);

        if (impactForce < ImpactThresholdG && !hasRollover && !hasHardBraking)
        {
            return null!;
        }

        var severity = DetermineSeverity(impactForce);
        if (hasRollover && severity < CrashSeverity.Severe)
        {
            severity = CrashSeverity.Severe;
        }

        var sensorSnapshot = JsonSerializer.Serialize(new
        {
            sensorData.AccelerometerX,
            sensorData.AccelerometerY,
            sensorData.AccelerometerZ,
            sensorData.GyroscopeX,
            sensorData.GyroscopeY,
            sensorData.GyroscopeZ,
            sensorData.Speed,
            impactForce,
            hasRollover,
            hasHardBraking,
            detectionTime = DateTime.UtcNow
        });

        var crashEvent = new CrashEvent
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Timestamp = DateTime.UtcNow,
            Latitude = sensorData.Latitude,
            Longitude = sensorData.Longitude,
            Severity = severity,
            ImpactForce = impactForce,
            IsConfirmed = false,
            IsFalsePositive = false,
            SensorSnapshot = sensorSnapshot
        };

        await _crashEventRepository.AddAsync(crashEvent);

        _logger.LogWarning("Potential crash detected for user {UserId}: Severity={Severity}, Force={Force}G, Rollover={Rollover}",
            userId, severity, impactForce, hasRollover);

        return MapToResponse(crashEvent);
    }

    public async Task<List<CrashEventResponse>> GetCrashEventsAsync(Guid userId, int limit = 20)
    {
        var events = await _crashEventRepository.FindAsync(e => e.UserId == userId);
        return events
            .OrderByDescending(e => e.Timestamp)
            .Take(limit)
            .Select(MapToResponse)
            .ToList();
    }

    public async Task<CrashEventResponse?> GetCrashDetailsAsync(Guid crashId)
    {
        var crashEvent = await _crashEventRepository.GetByIdAsync(crashId);
        return crashEvent == null ? null : MapToResponse(crashEvent);
    }

    public async Task<CrashEventResponse> ConfirmCrashAsync(Guid crashId, bool isConfirmed)
    {
        var crashEvent = await _crashEventRepository.GetByIdAsync(crashId)
            ?? throw new KeyNotFoundException("Crash event not found");

        crashEvent.IsConfirmed = isConfirmed;
        crashEvent.IsFalsePositive = !isConfirmed;
        await _crashEventRepository.UpdateAsync(crashEvent);

        return MapToResponse(crashEvent);
    }

    private double CalculateImpactForce(SensorDataRequest data)
    {
        var totalAcceleration = Math.Sqrt(
            Math.Pow(data.AccelerometerX, 2) +
            Math.Pow(data.AccelerometerY, 2) +
            Math.Pow(data.AccelerometerZ, 2));

        return Math.Round(totalAcceleration / 9.81, 2);
    }

    private bool DetectRollover(SensorDataRequest data)
    {
        var tiltAngle = Math.Abs(Math.Atan2(data.GyroscopeX, data.GyroscopeZ) * (180.0 / Math.PI));
        return tiltAngle > RolloverThreshold;
    }

    private bool DetectHardBraking(SensorDataRequest data)
    {
        return data.AccelerometerZ < -8.0;
    }

    private CrashSeverity DetermineSeverity(double impactForceG)
    {
        return impactForceG switch
        {
            >= CriticalImpactG => CrashSeverity.Critical,
            >= SevereImpactG => CrashSeverity.Severe,
            >= ImpactThresholdG * 1.5 => CrashSeverity.Moderate,
            _ => CrashSeverity.Minor
        };
    }

    private CrashEventResponse MapToResponse(CrashEvent crashEvent)
    {
        return new CrashEventResponse
        {
            Id = crashEvent.Id,
            Timestamp = crashEvent.Timestamp,
            Latitude = crashEvent.Latitude,
            Longitude = crashEvent.Longitude,
            Severity = crashEvent.Severity.ToString(),
            ImpactForce = crashEvent.ImpactForce,
            IsConfirmed = crashEvent.IsConfirmed,
            IsFalsePositive = crashEvent.IsFalsePositive,
            SensorSnapshot = crashEvent.SensorSnapshot,
            AudioLogUrl = crashEvent.AudioLogUrl
        };
    }
}
