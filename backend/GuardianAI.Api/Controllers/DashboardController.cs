using System.Security.Claims;
using GuardianAI.Models.Common;
using GuardianAI.Models.Dashboard;
using GuardianAI.Services.Dashboard;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GuardianAI.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DashboardController : ControllerBase
{
    private readonly IDashboardService _dashboardService;
    private readonly ILogger<DashboardController> _logger;

    public DashboardController(IDashboardService dashboardService, ILogger<DashboardController> logger)
    {
        _dashboardService = dashboardService;
        _logger = logger;
    }

    [HttpGet("stats")]
    public async Task<ActionResult<ApiResponse<DashboardStats>>> GetDashboardStats()
    {
        var userId = GetUserId();
        var result = await _dashboardService.GetDashboardStatsAsync(userId);
        return Ok(ApiResponse<DashboardStats>.SuccessResponse(result));
    }

    [HttpGet("incidents")]
    public async Task<ActionResult<ApiResponse<List<IncidentHistoryItem>>>> GetIncidentHistory(
        [FromQuery] int limit = 50)
    {
        var userId = GetUserId();
        var result = await _dashboardService.GetIncidentHistoryAsync(userId, limit);
        return Ok(ApiResponse<List<IncidentHistoryItem>>.SuccessResponse(result));
    }

    [HttpGet("driver-score")]
    public async Task<ActionResult<ApiResponse<DriverScoreResponse>>> GetDriverScore(
        [FromQuery] string period = "weekly")
    {
        var userId = GetUserId();
        var result = await _dashboardService.GetDriverScoreAsync(userId, period);
        return Ok(ApiResponse<DriverScoreResponse>.SuccessResponse(result));
    }

    [HttpGet("live-locations")]
    public async Task<ActionResult<ApiResponse<List<LiveLocation>>>> GetLiveLocations(
        [FromQuery] List<Guid> userIds)
    {
        if (!userIds.Any())
        {
            userIds.Add(GetUserId());
        }
        var result = await _dashboardService.GetLiveLocationsAsync(userIds);
        return Ok(ApiResponse<List<LiveLocation>>.SuccessResponse(result));
    }

    [HttpGet("analytics")]
    public async Task<ActionResult<ApiResponse<AnalyticsData>>> GetAnalytics(
        [FromQuery] DateTime? startDate = null,
        [FromQuery] DateTime? endDate = null)
    {
        var userId = GetUserId();
        var result = await _dashboardService.GetAnalyticsAsync(userId, startDate, endDate);
        return Ok(ApiResponse<AnalyticsData>.SuccessResponse(result));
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
