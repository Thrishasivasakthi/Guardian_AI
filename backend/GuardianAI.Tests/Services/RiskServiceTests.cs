using GuardianAI.Data.Entities;
using GuardianAI.Data.Repositories;
using GuardianAI.Models.Risk;
using GuardianAI.Services.Risk;
using Microsoft.Extensions.Logging;
using Moq;
using Xunit;

namespace GuardianAI.Tests.Services;

public class RiskServiceTests
{
    private readonly Mock<IRepository<SensorData>> _sensorDataRepositoryMock;
    private readonly Mock<IRepository<RiskScore>> _riskScoreRepositoryMock;
    private readonly Mock<IRepository<DriverScore>> _driverScoreRepositoryMock;
    private readonly Mock<ILogger<RiskService>> _loggerMock;
    private readonly RiskService _riskService;

    public RiskServiceTests()
    {
        _sensorDataRepositoryMock = new Mock<IRepository<SensorData>>();
        _riskScoreRepositoryMock = new Mock<IRepository<RiskScore>>();
        _driverScoreRepositoryMock = new Mock<IRepository<DriverScore>>();
        _loggerMock = new Mock<ILogger<RiskService>>();

        _riskService = new RiskService(
            _sensorDataRepositoryMock.Object,
            _riskScoreRepositoryMock.Object,
            _driverScoreRepositoryMock.Object,
            _loggerMock.Object);
    }

    [Fact]
    public async Task AnalyzeSensorData_LowRisk_ReturnsLowRiskLevel()
    {
        var userId = Guid.NewGuid();
        var request = new SensorDataRequest
        {
            Latitude = 40.7128,
            Longitude = -74.0060,
            AccelerometerX = 0.1,
            AccelerometerY = 0.2,
            AccelerometerZ = 9.8,
            GyroscopeX = 0.05,
            GyroscopeY = 0.03,
            GyroscopeZ = 0.01,
            Speed = 45,
            ScreenActive = false,
            BatteryLevel = 80
        };

        _sensorDataRepositoryMock
            .Setup(r => r.FindAsync(It.IsAny<System.Linq.Expressions.Expression<Func<SensorData, bool>>>()))
            .ReturnsAsync(new List<SensorData>());

        var result = await _riskService.AnalyzeSensorDataAsync(userId, request);

        Assert.NotNull(result);
        Assert.True(result.Score < 50);
        Assert.Equal("Low", result.RiskLevel);
    }

    [Fact]
    public async Task AnalyzeSensorData_HighSpeed_ReturnsHighRisk()
    {
        var userId = Guid.NewGuid();
        var request = new SensorDataRequest
        {
            Latitude = 40.7128,
            Longitude = -74.0060,
            AccelerometerX = 0.1,
            AccelerometerY = 0.2,
            AccelerometerZ = 9.8,
            GyroscopeX = 0.05,
            GyroscopeY = 0.03,
            GyroscopeZ = 0.01,
            Speed = 150,
            ScreenActive = false,
            BatteryLevel = 80
        };

        _sensorDataRepositoryMock
            .Setup(r => r.FindAsync(It.IsAny<System.Linq.Expressions.Expression<Func<SensorData, bool>>>()))
            .ReturnsAsync(new List<SensorData>());

        var result = await _riskService.AnalyzeSensorDataAsync(userId, request);

        Assert.NotNull(result);
        Assert.True(result.Score > 30);
        Assert.Contains(result.Factors, f => f.Name == "Speed");
        Assert.True(result.Factors.First(f => f.Name == "Speed").Value > 50);
    }

    [Fact]
    public async Task AnalyzeSensorData_ScreenActive_IncreasesDistraction()
    {
        var userId = Guid.NewGuid();
        var request = new SensorDataRequest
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
            ScreenActive = true,
            BatteryLevel = 80
        };

        _sensorDataRepositoryMock
            .Setup(r => r.FindAsync(It.IsAny<System.Linq.Expressions.Expression<Func<SensorData, bool>>>()))
            .ReturnsAsync(new List<SensorData>());

        var result = await _riskService.AnalyzeSensorDataAsync(userId, request);

        Assert.NotNull(result);
        Assert.Contains(result.Factors, f => f.Name == "Distraction");
        Assert.True(result.Factors.First(f => f.Name == "Distraction").Value > 30);
    }

    [Fact]
    public async Task GetLatestRiskScore_NoData_ReturnsDefaultScore()
    {
        var userId = Guid.NewGuid();

        _riskScoreRepositoryMock
            .Setup(r => r.FindAsync(It.IsAny<System.Linq.Expressions.Expression<Func<RiskScore, bool>>>()))
            .ReturnsAsync(new List<RiskScore>());

        var result = await _riskService.GetLatestRiskScoreAsync(userId);

        Assert.NotNull(result);
        Assert.Equal(0, result.Score);
        Assert.Equal("Low", result.RiskLevel);
    }

    [Fact]
    public async Task GetRiskHistory_ReturnsOrderedResults()
    {
        var userId = Guid.NewGuid();
        var scores = new List<RiskScore>
        {
            new() { Id = Guid.NewGuid(), UserId = userId, Score = 30, RiskLevel = RiskLevel.Low, Timestamp = DateTime.UtcNow.AddHours(-2), Factors = "[]" },
            new() { Id = Guid.NewGuid(), UserId = userId, Score = 70, RiskLevel = RiskLevel.High, Timestamp = DateTime.UtcNow.AddHours(-1), Factors = "[]" },
            new() { Id = Guid.NewGuid(), UserId = userId, Score = 50, RiskLevel = RiskLevel.Medium, Timestamp = DateTime.UtcNow, Factors = "[]" }
        };

        _riskScoreRepositoryMock
            .Setup(r => r.FindAsync(It.IsAny<System.Linq.Expressions.Expression<Func<RiskScore, bool>>>()))
            .ReturnsAsync(scores);

        var result = await _riskService.GetRiskHistoryAsync(userId, 24);

        Assert.NotNull(result);
        Assert.Equal(3, result.Count);
        Assert.True(result[0].Timestamp >= result[1].Timestamp);
    }

    [Theory]
    [InlineData(0, "Low")]
    [InlineData(20, "Low")]
    [InlineData(35, "Medium")]
    [InlineData(60, "High")]
    [InlineData(85, "Critical")]
    public void DetermineRiskLevel_ReturnsCorrectLevel(int score, string expectedLevel)
    {
        var request = new SensorDataRequest
        {
            Latitude = 40.7128,
            Longitude = -74.0060,
            AccelerometerX = 0,
            AccelerometerY = 0,
            AccelerometerZ = 9.8,
            GyroscopeX = 0,
            GyroscopeY = 0,
            GyroscopeZ = 0,
            Speed = 0,
            ScreenActive = false,
            BatteryLevel = 100
        };

        _sensorDataRepositoryMock
            .Setup(r => r.FindAsync(It.IsAny<System.Linq.Expressions.Expression<Func<SensorData, bool>>>()))
            .ReturnsAsync(new List<SensorData>());

        var result = _riskService.AnalyzeSensorDataAsync(Guid.NewGuid(), request).Result;

        Assert.NotNull(result);
        Assert.Equal(expectedLevel, result.RiskLevel);
    }
}
