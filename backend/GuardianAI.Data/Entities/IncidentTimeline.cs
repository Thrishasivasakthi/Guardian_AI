namespace GuardianAI.Data.Entities;

public class IncidentTimeline
{
    public Guid Id { get; set; }
    public Guid CrashEventId { get; set; }
    public string Events { get; set; } = "[]";
    public DateTime GeneratedAt { get; set; } = DateTime.UtcNow;
    public string? AiAnalysis { get; set; }

    public CrashEvent CrashEvent { get; set; } = null!;
}
