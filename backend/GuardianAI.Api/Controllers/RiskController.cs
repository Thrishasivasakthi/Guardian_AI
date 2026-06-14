using System.Security.Claims;
using GuardianAI.Models.Common;
using GuardianAI.Models.Risk;
using GuardianAI.Services.Risk;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GuardianAI.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class RiskController : ControllerBase
{
    private readonly IRiskService _riskService;
    private readonly ILogger<RiskController> _logger;

    public RiskController(IRiskService riskService, ILogger<RiskController> logger)
    {
        _riskService = riskService;
        _logger = logger;
    }

    [HttpPost("sensor-data")]
    public async Task<ActionResult<ApiResponse<RiskScoreResponse>>> SubmitSensorData(
        [FromBody] SensorDataRequest request)
    {
        var userId = GetUserId();
        var result = await _riskService.AnalyzeSensorDataAsync(userId, request);

        if (result.Score >= 75)
        {
            _logger.LogWarning("High risk detected for user {UserId}: Score={Score}", userId, result.Score);
        }

        return Ok(ApiResponse<RiskScoreResponse>.SuccessResponse(result, "Sensor data analyzed"));
    }

    [HttpGet("score")]
    public async Task<ActionResult<ApiResponse<RiskScoreResponse>>> GetRiskScore()
    {
        var userId = GetUserId();
        var result = await _riskService.GetLatestRiskScoreAsync(userId);
        return Ok(ApiResponse<RiskScoreResponse>.SuccessResponse(result));
    }

    [HttpGet("history")]
    public async Task<ActionResult<ApiResponse<List<RiskScoreResponse>>>> GetRiskHistory(
        [FromQuery] int hours = 24)
    {
        var userId = GetUserId();
        var result = await _riskService.GetRiskHistoryAsync(userId, hours);
        return Ok(ApiResponse<List<RiskScoreResponse>>.SuccessResponse(result));
    }

    [HttpGet("prediction")]
    public async Task<ActionResult<ApiResponse<RiskPrediction>>> GetRiskPrediction()
    {
        var userId = GetUserId();
        var result = await _riskService.GetRiskPredictionAsync(userId);
        return Ok(ApiResponse<RiskPrediction>.SuccessResponse(result));
    }

    private Guid GetUserId()
    {
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier) ?? User.FindFirst("sub");
        if (userIdClaim == null || !Guid.TryParse(userIdClaim.Value, out var userId))
        {
            throw new UnauthorizedAccessException("Invalid user ID in token");
        }
        return userId;
    }
}
