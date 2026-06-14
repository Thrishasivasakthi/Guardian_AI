using System.Security.Claims;
using GuardianAI.Data.Entities;
using GuardianAI.Models.Common;
using GuardianAI.Models.Witness;
using GuardianAI.Services.Witness;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GuardianAI.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class WitnessController : ControllerBase
{
    private readonly IWitnessService _witnessService;
    private readonly ILogger<WitnessController> _logger;

    public WitnessController(IWitnessService witnessService, ILogger<WitnessController> logger)
    {
        _witnessService = witnessService;
        _logger = logger;
    }

    [HttpPost("start-recording")]
    public async Task<ActionResult<ApiResponse<WitnessRecording>>> StartRecording(
        [FromBody] RecordingRequest request)
    {
        var userId = GetUserId();
        var result = await _witnessService.StartRecordingAsync(userId, request);
        _logger.LogInformation("Recording {RecordingId} started by user {UserId}", result.Id, userId);
        return Ok(ApiResponse<WitnessRecording>.SuccessResponse(result, "Recording started"));
    }

    [HttpPost("stop-recording/{recordingId}")]
    public async Task<ActionResult<ApiResponse<TranscriptionResponse>>> StopRecording(
        Guid recordingId, [FromBody] byte[] audioData)
    {
        var result = await _witnessService.StopRecordingAsync(recordingId, audioData);
        return Ok(ApiResponse<TranscriptionResponse>.SuccessResponse(result, "Recording stopped and transcribed"));
    }

    [HttpGet("transcriptions")]
    public async Task<ActionResult<ApiResponse<List<TranscriptionResponse>>>> GetTranscriptions(
        [FromQuery] int limit = 20)
    {
        var userId = GetUserId();
        var result = await _witnessService.GetTranscriptionsAsync(userId, limit);
        return Ok(ApiResponse<List<TranscriptionResponse>>.SuccessResponse(result));
    }

    [HttpGet("summary/{recordingId}")]
    public async Task<ActionResult<ApiResponse<WitnessSummary>>> GetSummary(Guid recordingId)
    {
        try
        {
            var result = await _witnessService.GetSummaryAsync(recordingId);
            return Ok(ApiResponse<WitnessSummary>.SuccessResponse(result));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ApiResponse<WitnessSummary>.ErrorResponse(ex.Message));
        }
    }

    [HttpGet("summaries")]
    public async Task<ActionResult<ApiResponse<List<WitnessSummary>>>> GetSummaries(
        [FromQuery] int limit = 20)
    {
        var userId = GetUserId();
        var result = await _witnessService.GetSummariesAsync(userId, limit);
        return Ok(ApiResponse<List<WitnessSummary>>.SuccessResponse(result));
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
