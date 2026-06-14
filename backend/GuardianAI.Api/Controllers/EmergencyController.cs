using System.Security.Claims;
using GuardianAI.Data.Entities;
using GuardianAI.Models.Common;
using GuardianAI.Models.Emergency;
using GuardianAI.Services.Emergency;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GuardianAI.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class EmergencyController : ControllerBase
{
    private readonly IEmergencyService _emergencyService;
    private readonly ILogger<EmergencyController> _logger;

    public EmergencyController(IEmergencyService emergencyService, ILogger<EmergencyController> logger)
    {
        _emergencyService = emergencyService;
        _logger = logger;
    }

    [HttpPost("trigger")]
    public async Task<ActionResult<ApiResponse<EmergencyAlertResponse>>> TriggerEmergency(
        [FromBody] EmergencyTriggerRequest request)
    {
        var userId = GetUserId();
        var result = await _emergencyService.TriggerEmergencyAsync(userId, request);
        _logger.LogWarning("Emergency triggered by user {UserId} at ({Lat}, {Lng})",
            userId, request.Latitude, request.Longitude);
        return Ok(ApiResponse<EmergencyAlertResponse>.SuccessResponse(result, "Emergency triggered successfully"));
    }

    [HttpGet("contacts")]
    public async Task<ActionResult<ApiResponse<List<EmergencyContact>>>> GetEmergencyContacts()
    {
        var userId = GetUserId();
        var result = await _emergencyService.GetEmergencyContactsAsync(userId);
        return Ok(ApiResponse<List<EmergencyContact>>.SuccessResponse(result));
    }

    [HttpPost("contacts")]
    public async Task<ActionResult<ApiResponse<EmergencyContact>>> AddEmergencyContact(
        [FromBody] EmergencyContactRequest request)
    {
        var userId = GetUserId();
        var result = await _emergencyService.AddEmergencyContactAsync(userId, request);
        return Ok(ApiResponse<EmergencyContact>.SuccessResponse(result, "Contact added successfully"));
    }

    [HttpPut("contacts/{contactId}")]
    public async Task<ActionResult<ApiResponse<EmergencyContact>>> UpdateEmergencyContact(
        Guid contactId, [FromBody] EmergencyContactRequest request)
    {
        var result = await _emergencyService.UpdateEmergencyContactAsync(contactId, request);
        return Ok(ApiResponse<EmergencyContact>.SuccessResponse(result, "Contact updated successfully"));
    }

    [HttpDelete("contacts/{contactId}")]
    public async Task<ActionResult<ApiResponse<bool>>> DeleteEmergencyContact(Guid contactId)
    {
        await _emergencyService.DeleteEmergencyContactAsync(contactId);
        return Ok(ApiResponse<bool>.SuccessResponse(true, "Contact deleted successfully"));
    }

    [HttpPut("cancel/{alertId}")]
    public async Task<ActionResult<ApiResponse<EmergencyAlertResponse>>> CancelEmergency(Guid alertId)
    {
        var userId = GetUserId();
        var result = await _emergencyService.CancelEmergencyAsync(alertId, userId);
        return Ok(ApiResponse<EmergencyAlertResponse>.SuccessResponse(result, "Emergency cancelled"));
    }

    [HttpGet("history")]
    public async Task<ActionResult<ApiResponse<List<EmergencyAlertResponse>>>> GetEmergencyHistory(
        [FromQuery] int limit = 20)
    {
        var userId = GetUserId();
        var result = await _emergencyService.GetEmergencyHistoryAsync(userId, limit);
        return Ok(ApiResponse<List<EmergencyAlertResponse>>.SuccessResponse(result));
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
