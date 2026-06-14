namespace GuardianAI.Data.Entities;

public enum AlertStatus
{
    Active = 0,
    Acknowledged = 1,
    Resolved = 2,
    Cancelled = 3
}

public class EmergencyAlert
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public Guid? CrashEventId { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    public AlertStatus Status { get; set; } = AlertStatus.Active;
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public string ContactsNotified { get; set; } = "[]";
    public string? AiSummary { get; set; }

    public User User { get; set; } = null!;
    public CrashEvent? CrashEvent { get; set; }
}
