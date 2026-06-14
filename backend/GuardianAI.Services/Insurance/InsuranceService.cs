using System.Text;
using System.Text.Json;
using GuardianAI.Data.Entities;
using GuardianAI.Data.Repositories;
using GuardianAI.Models.Insurance;
using GuardianAI.Services.AI;
using GuardianAI.Services.PDF;
using Microsoft.Extensions.Logging;

namespace GuardianAI.Services.Insurance;

public class InsuranceService : IInsuranceService
{
    private readonly IRepository<InsuranceReport> _reportRepository;
    private readonly IRepository<CrashEvent> _crashEventRepository;
    private readonly IUserRepository _userRepository;
    private readonly IAiService _aiService;
    private readonly ILogger<InsuranceService> _logger;
    private readonly ReportPdfGenerator _pdfGenerator;

    public InsuranceService(
        IRepository<InsuranceReport> reportRepository,
        IRepository<CrashEvent> crashEventRepository,
        IUserRepository userRepository,
        IAiService aiService,
        ILogger<InsuranceService> logger)
    {
        _reportRepository = reportRepository;
        _crashEventRepository = crashEventRepository;
        _userRepository = userRepository;
        _aiService = aiService;
        _logger = logger;
        _pdfGenerator = new ReportPdfGenerator();
    }

    public async Task<InsuranceReportResponse> GenerateReportAsync(Guid userId, InsuranceReportRequest request)
    {
        var user = await _userRepository.GetByIdAsync(userId)
            ?? throw new KeyNotFoundException("User not found");

        string crashData = "No crash data available";
        string? aiGeneratedReport = null;
        double latitude = 0;
        double longitude = 0;
        double impactForce = 0;
        string severity = "Unknown";
        bool isConfirmed = false;
        string? sensorSnapshot = null;

        if (request.CrashEventId.HasValue)
        {
            var crashEvent = await _crashEventRepository.GetByIdAsync(request.CrashEventId.Value);
            if (crashEvent != null)
            {
                crashData = JsonSerializer.Serialize(new
                {
                    crashEvent.Timestamp,
                    crashEvent.Latitude,
                    crashEvent.Longitude,
                    Severity = crashEvent.Severity.ToString(),
                    crashEvent.ImpactForce,
                    crashEvent.SensorSnapshot
                });

                latitude = crashEvent.Latitude;
                longitude = crashEvent.Longitude;
                impactForce = crashEvent.ImpactForce;
                severity = crashEvent.Severity.ToString();
                isConfirmed = crashEvent.IsConfirmed;
                sensorSnapshot = crashEvent.SensorSnapshot;

                var driverInfo = $"{user.FirstName} {user.LastName}, {user.Email}, {user.PhoneNumber}";
                aiGeneratedReport = await _aiService.GenerateInsuranceReportAsync(
                    crashData, driverInfo, "Vehicle information not provided");
            }
        }

        var reportData = new
        {
            userId,
            userName = $"{user.FirstName} {user.LastName}",
            userEmail = user.Email,
            userPhone = user.PhoneNumber,
            crashEventId = request.CrashEventId,
            crashData,
            additionalData = request.ReportData,
            aiGeneratedReport,
            latitude,
            longitude,
            impactForce,
            severity,
            isConfirmed,
            sensorSnapshot,
            generatedAt = DateTime.UtcNow
        };

        var report = new InsuranceReport
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            CrashEventId = request.CrashEventId,
            CreatedAt = DateTime.UtcNow,
            ReportData = JsonSerializer.Serialize(reportData),
            ClaimStatus = ClaimStatus.Draft
        };

        await _reportRepository.AddAsync(report);

        _logger.LogInformation("Insurance report {ReportId} generated for user {UserId}", report.Id, userId);

        return MapToResponse(report);
    }

    public async Task<List<InsuranceReportResponse>> GetReportsAsync(Guid userId, int limit = 20)
    {
        var reports = await _reportRepository.FindAsync(r => r.UserId == userId);
        return reports
            .OrderByDescending(r => r.CreatedAt)
            .Take(limit)
            .Select(MapToResponse)
            .ToList();
    }

    public async Task<InsuranceReportResponse?> GetReportByIdAsync(Guid reportId)
    {
        var report = await _reportRepository.GetByIdAsync(reportId);
        return report == null ? null : MapToResponse(report);
    }

    public async Task<byte[]> GenerateReportPdfAsync(Guid reportId)
    {
        var report = await _reportRepository.GetByIdAsync(reportId)
            ?? throw new KeyNotFoundException("Report not found");

        var reportData = JsonSerializer.Deserialize<JsonElement>(report.ReportData);

        var pdfData = new IncidentReportData
        {
            ReportId = report.Id,
            GeneratedAt = report.CreatedAt,
            ClaimStatus = report.ClaimStatus.ToString()
        };

        if (reportData.TryGetProperty("userName", out var name))
            pdfData.DriverName = name.GetString() ?? string.Empty;
        if (reportData.TryGetProperty("userEmail", out var email))
            pdfData.DriverEmail = email.GetString() ?? string.Empty;
        if (reportData.TryGetProperty("userPhone", out var phone))
            pdfData.DriverPhone = phone.GetString() ?? string.Empty;
        if (reportData.TryGetProperty("latitude", out var lat))
            pdfData.Latitude = lat.GetDouble();
        if (reportData.TryGetProperty("longitude", out var lon))
            pdfData.Longitude = lon.GetDouble();
        if (reportData.TryGetProperty("impactForce", out var force))
            pdfData.ImpactForce = force.GetDouble();
        if (reportData.TryGetProperty("severity", out var sev))
            pdfData.Severity = sev.GetString() ?? "Unknown";
        if (reportData.TryGetProperty("isConfirmed", out var conf))
            pdfData.IsConfirmed = conf.GetBoolean();
        if (reportData.TryGetProperty("sensorSnapshot", out var sensor))
            pdfData.SensorSnapshot = sensor.GetString();
        if (reportData.TryGetProperty("aiGeneratedReport", out var aiReport) && aiReport.ValueKind != JsonValueKind.Null)
            pdfData.AiGeneratedReport = aiReport.GetString();

        return _pdfGenerator.BuildPdf(pdfData);
    }

    public async Task<InsuranceReportResponse> SubmitClaimAsync(Guid userId, ClaimSubmission submission)
    {
        var report = await _reportRepository.GetByIdAsync(submission.ReportId)
            ?? throw new KeyNotFoundException("Report not found");

        if (report.UserId != userId)
        {
            throw new UnauthorizedAccessException("You can only submit claims for your own reports");
        }

        if (report.ClaimStatus != ClaimStatus.Draft)
        {
            throw new InvalidOperationException("Only draft reports can be submitted as claims");
        }

        report.ClaimStatus = ClaimStatus.Submitted;

        var existingData = JsonSerializer.Deserialize<Dictionary<string, object>>(report.ReportData)
            ?? new Dictionary<string, object>();
        existingData["claimDescription"] = submission.Description;
        existingData["additionalDocuments"] = submission.AdditionalDocuments;
        existingData["submittedAt"] = DateTime.UtcNow;
        report.ReportData = JsonSerializer.Serialize(existingData);

        await _reportRepository.UpdateAsync(report);

        _logger.LogInformation("Claim submitted for report {ReportId} by user {UserId}", submission.ReportId, userId);

        return MapToResponse(report);
    }

    private InsuranceReportResponse MapToResponse(InsuranceReport report)
    {
        return new InsuranceReportResponse
        {
            Id = report.Id,
            CrashEventId = report.CrashEventId,
            CreatedAt = report.CreatedAt,
            ReportData = report.ReportData,
            PdfUrl = report.PdfUrl,
            ClaimStatus = report.ClaimStatus.ToString()
        };
    }
}
