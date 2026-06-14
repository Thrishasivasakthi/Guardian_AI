using System.Security.Claims;
using GuardianAI.Models.Common;
using GuardianAI.Models.Insurance;
using GuardianAI.Services.Insurance;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GuardianAI.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class InsuranceController : ControllerBase
{
    private readonly IInsuranceService _insuranceService;
    private readonly ILogger<InsuranceController> _logger;

    public InsuranceController(IInsuranceService insuranceService, ILogger<InsuranceController> logger)
    {
        _insuranceService = insuranceService;
        _logger = logger;
    }

    [HttpPost("generate-report")]
    public async Task<ActionResult<ApiResponse<InsuranceReportResponse>>> GenerateReport(
        [FromBody] InsuranceReportRequest request)
    {
        var userId = GetUserId();
        var result = await _insuranceService.GenerateReportAsync(userId, request);
        return Ok(ApiResponse<InsuranceReportResponse>.SuccessResponse(result, "Report generated successfully"));
    }

    [HttpGet("reports")]
    public async Task<ActionResult<ApiResponse<List<InsuranceReportResponse>>>> GetReports(
        [FromQuery] int limit = 20)
    {
        var userId = GetUserId();
        var result = await _insuranceService.GetReportsAsync(userId, limit);
        return Ok(ApiResponse<List<InsuranceReportResponse>>.SuccessResponse(result));
    }

    [HttpGet("report/{reportId}")]
    public async Task<ActionResult<ApiResponse<InsuranceReportResponse>>> GetReport(Guid reportId)
    {
        var result = await _insuranceService.GetReportByIdAsync(reportId);
        if (result == null)
        {
            return NotFound(ApiResponse<InsuranceReportResponse>.ErrorResponse("Report not found", 404));
        }
        return Ok(ApiResponse<InsuranceReportResponse>.SuccessResponse(result));
    }

    [HttpGet("report/{reportId}/pdf")]
    public async Task<IActionResult> GetReportPdf(Guid reportId)
    {
        try
        {
            var pdfBytes = await _insuranceService.GenerateReportPdfAsync(reportId);
            return File(pdfBytes, "application/pdf", $"insurance-report-{reportId}.pdf");
        }
        catch (KeyNotFoundException)
        {
            return NotFound();
        }
    }

    [HttpPost("submit-claim")]
    public async Task<ActionResult<ApiResponse<InsuranceReportResponse>>> SubmitClaim(
        [FromBody] ClaimSubmission submission)
    {
        var userId = GetUserId();
        var result = await _insuranceService.SubmitClaimAsync(userId, submission);
        _logger.LogInformation("Claim submitted for report {ReportId} by user {UserId}",
            submission.ReportId, userId);
        return Ok(ApiResponse<InsuranceReportResponse>.SuccessResponse(result, "Claim submitted successfully"));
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
