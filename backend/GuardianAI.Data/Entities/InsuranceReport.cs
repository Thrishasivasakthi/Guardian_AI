namespace GuardianAI.Data.Entities;

public enum ClaimStatus
{
    Draft = 0,
    Submitted = 1,
    UnderReview = 2,
    Approved = 3,
    Denied = 4,
    Closed = 5
}

public class InsuranceReport
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public Guid? CrashEventId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public string ReportData { get; set; } = "{}";
    public string? PdfUrl { get; set; }
    public ClaimStatus ClaimStatus { get; set; } = ClaimStatus.Draft;

    public User User { get; set; } = null!;
    public CrashEvent? CrashEvent { get; set; }
}
