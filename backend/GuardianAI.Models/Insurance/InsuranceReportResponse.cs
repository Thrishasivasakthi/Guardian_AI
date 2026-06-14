namespace GuardianAI.Models.Insurance;

public class InsuranceReportResponse
{
    public Guid Id { get; set; }
    public Guid? CrashEventId { get; set; }
    public DateTime CreatedAt { get; set; }
    public string ReportData { get; set; } = "{}";
    public string? PdfUrl { get; set; }
    public string ClaimStatus { get; set; } = string.Empty;
}
