using GuardianAI.Data.Entities;
using GuardianAI.Data.Repositories;
using GuardianAI.Models.Crash;
using GuardianAI.Services.Crash;
using GuardianAI.Services.AI;
using Microsoft.Extensions.Logging;
using Moq;
using Xunit;

namespace GuardianAI.Tests.Services;

public class CrashServiceTests
{
    private readonly Mock<IRepository<CrashEvent>> _crashEventRepositoryMock;
    private readonly Mock<IRepository<SensorData>> _sensorDataRepositoryMock;
    private readonly Mock<IRepository<IncidentTimeline>> _timelineRepositoryMock;
    private readonly Mock<IAiService> _aiServiceMock;
    private readonly Mock<ILogger<CrashService>> _loggerMock;
    private readonly CrashService _crashService;

    public CrashServiceTests()
    {
        _crashEventRepositoryMock = new Mock<IRepository<CrashEvent>>();
        _sensorDataRepositoryMock = new Mock<IRepository<SensorData>>();
        _timelineRepositoryMock = new Mock<IRepository<IncidentTimeline>>();
        _aiServiceMock = new Mock<IAiService>();
        _loggerMock = new Mock<ILogger<CrashService>>();

        _crashService = new CrashService(
            _crashEventRepositoryMock.Object,
            _sensorDataRepositoryMock.Object,
            _timelineRepositoryMock.Object,
            _aiServiceMock.Object,
            _loggerMock.Object);
    }

    [Fact]
    public async Task ReportCrash_HighImpact_ReturnsSevereOrCritical()
    {
        var userId = Guid.NewGuid();
        var request = new CrashReportRequest
        {
            Latitude = 40.7128,
            Longitude = -74.0060,
            ImpactForce = 10.0
        };

        var result = await _crashService.ReportCrashAsync(userId, request);

        Assert.NotNull(result);
        Assert.True(result.ImpactForce == 10.0);
        Assert.True(result.Severity == "Severe" || result.Severity == "Critical");
        Assert.True(result.IsConfirmed);
    }

    [Fact]
    public async Task ReportCrash_LowImpact_ReturnsMinorOrModerate()
    {
        var userId = Guid.NewGuid();
        var request = new CrashReportRequest
        {
            Latitude = 40.7128,
            Longitude = -74.0060,
            ImpactForce = 5.0
        };

        var result = await _crashService.ReportCrashAsync(userId, request);

        Assert.NotNull(result);
        Assert.True(result.Severity == "Minor" || result.Severity == "Moderate");
    }

    [Fact]
    public async Task DetectCrash_BelowThreshold_ReturnsNull()
    {
        var userId = Guid.NewGuid();
        var sensorData = new SensorDataRequest
        {
            Latitude = 40.7128,
            Longitude = -74.0060,
            AccelerometerX = 0.1,
            AccelerometerY = 0.2,
            AccelerometerZ = 9.8,
            GyroscopeX = 0.05,
            GyroscopeY = 0.03,
            GyroscopeZ = 0.01,
            Speed = 60,
            ScreenActive = false,
            BatteryLevel = 80
        };

        var result = await _crashService.DetectCrashAsync(userId, sensorData);

        Assert.Null(result);
    }

    [Fact]
    public async Task DetectCrash_HighImpact_DetectsCrash()
    {
        var userId = Guid.NewGuid();
        var sensorData = new SensorDataRequest
        {
            Latitude = 40.7128,
            Longitude = -74.0060,
            AccelerometerX = 50.0,
            AccelerometerY = 30.0,
            AccelerometerZ = 40.0,
            GyroscopeX = 0.05,
            GyroscopeY = 0.03,
            GyroscopeZ = 0.01,
            Speed = 80,
            ScreenActive = false,
            BatteryLevel = 80
        };

        var result = await _crashService.DetectCrashAsync(userId, sensorData);

        Assert.NotNull(result);
        Assert.False(result.IsConfirmed);
        Assert.Contains(result.Severity, new[] { "Moderate", "Severe", "Critical" });
    }

    [Fact]
    public async Task ConfirmCrash_ValidCrash_ConfirmsSuccessfully()
    {
        var crashId = Guid.NewGuid();
        var crashEvent = new CrashEvent
        {
            Id = crashId,
            UserId = Guid.NewGuid(),
            Timestamp = DateTime.UtcNow,
            Latitude = 40.7128,
            Longitude = -74.0060,
            Severity = CrashSeverity.Moderate,
            ImpactForce = 6.0,
            IsConfirmed = false,
            IsFalsePositive = false,
            SensorSnapshot = "{}"
        };

        _crashEventRepositoryMock
            .Setup(r => r.GetByIdAsync(crashId))
            .ReturnsAsync(crashEvent);

        var result = await _crashService.ConfirmCrashAsync(crashId, true);

        Assert.NotNull(result);
        Assert.True(result.IsConfirmed);
        Assert.False(result.IsFalsePositive);
    }

    [Fact]
    public async Task ConfirmCrash_MarkFalsePositive_SetsCorrectly()
    {
        var crashId = Guid.NewGuid();
        var crashEvent = new CrashEvent
        {
            Id = crashId,
            UserId = Guid.NewGuid(),
            Timestamp = DateTime.UtcNow,
            Latitude = 40.7128,
            Longitude = -74.0060,
            Severity = CrashSeverity.Minor,
            ImpactForce = 4.5,
            IsConfirmed = false,
            IsFalsePositive = false,
            SensorSnapshot = "{}"
        };

        _crashEventRepositoryMock
            .Setup(r => r.GetByIdAsync(crashId))
            .ReturnsAsync(crashEvent);

        var result = await _crashService.ConfirmCrashAsync(crashId, false);

        Assert.NotNull(result);
        Assert.False(result.IsConfirmed);
        Assert.True(result.IsFalsePositive);
    }

    [Fact]
    public async Task GetCrashDetails_NonExistentCrash_ReturnsNull()
    {
        var crashId = Guid.NewGuid();

        _crashEventRepositoryMock
            .Setup(r => r.GetByIdAsync(crashId))
            .ReturnsAsync((CrashEvent?)null);

        var result = await _crashService.GetCrashDetailsAsync(crashId);

        Assert.Null(result);
    }

    [Fact]
    public async Task GetCrashEvents_ReturnsLimitedList()
    {
        var userId = Guid.NewGuid();
        var events = Enumerable.Range(1, 30).Select(i => new CrashEvent
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Timestamp = DateTime.UtcNow.AddHours(-i),
            Latitude = 40.7128,
            Longitude = -74.0060,
            Severity = CrashSeverity.Minor,
            ImpactForce = 4.0 + i,
            IsConfirmed = true,
            IsFalsePositive = false,
            SensorSnapshot = "{}"
        }).ToList();

        _crashEventRepositoryMock
            .Setup(r => r.FindAsync(It.IsAny<System.Linq.Expressions.Expression<Func<CrashEvent, bool>>>()))
            .ReturnsAsync(events);

        var result = await _crashService.GetCrashEventsAsync(userId, 10);

        Assert.NotNull(result);
        Assert.Equal(10, result.Count);
    }
}
