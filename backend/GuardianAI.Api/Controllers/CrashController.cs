using System.Security.Claims;
using GuardianAI.Models.Common;
using GuardianAI.Models.Crash;
using GuardianAI.Services.Crash;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GuardianAI.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class CrashController : ControllerBase
{
    private readonly ICrashService _crashService;
    private readonly ILogger<CrashController> _logger;

    public CrashController(ICrashService crashService, ILogger<CrashController> logger)
    {
        _crashService = crashService;
        _logger = logger;
    }

    [HttpPost("report")]
    public async Task<ActionResult<ApiResponse<CrashEventResponse>>> ReportCrash(
        [FromBody] CrashReportRequest request)
    {
        var userId = GetUserId();
        var result = await _crashService.ReportCrashAsync(userId, request);
        _logger.LogWarning("Crash reported by user {UserId}: Severity={Severity}",
            userId, result.Severity);
        return Ok(ApiResponse<CrashEventResponse>.SuccessResponse(result, "Crash reported successfully"));
    }

    [HttpGet("events")]
    public async Task<ActionResult<ApiResponse<List<CrashEventResponse>>>> GetCrashEvents(
        [FromQuery] int limit = 20)
    {
        var userId = GetUserId();
        var result = await _crashService.GetCrashEventsAsync(userId, limit);
        return Ok(ApiResponse<List<CrashEventResponse>>.SuccessResponse(result));
    }

    [HttpGet("details/{crashId}")]
    public async Task<ActionResult<ApiResponse<CrashEventResponse>>> GetCrashDetails(Guid crashId)
    {
        var result = await _crashService.GetCrashDetailsAsync(crashId);
        if (result == null)
        {
            return NotFound(ApiResponse<CrashEventResponse>.ErrorResponse("Crash event not found", 404));
        }
        return Ok(ApiResponse<CrashEventResponse>.SuccessResponse(result));
    }

    [HttpPut("confirm/{crashId}")]
    public async Task<ActionResult<ApiResponse<CrashEventResponse>>> ConfirmCrash(
        Guid crashId, [FromQuery] bool isConfirmed = true)
    {
        var result = await _crashService.ConfirmCrashAsync(crashId, isConfirmed);
        return Ok(ApiResponse<CrashEventResponse>.SuccessResponse(result,
            isConfirmed ? "Crash confirmed" : "Marked as false positive"));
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
