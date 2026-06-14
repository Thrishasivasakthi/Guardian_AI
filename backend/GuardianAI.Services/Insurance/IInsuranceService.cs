using GuardianAI.Data.Entities;
using GuardianAI.Models.Insurance;

namespace GuardianAI.Services.Insurance;

public interface IInsuranceService
{
    Task<InsuranceReportResponse> GenerateReportAsync(Guid userId, InsuranceReportRequest request);
    Task<List<InsuranceReportResponse>> GetReportsAsync(Guid userId, int limit = 20);
    Task<InsuranceReportResponse?> GetReportByIdAsync(Guid reportId);
    Task<byte[]> GenerateReportPdfAsync(Guid reportId);
    Task<InsuranceReportResponse> SubmitClaimAsync(Guid userId, ClaimSubmission submission);
}
