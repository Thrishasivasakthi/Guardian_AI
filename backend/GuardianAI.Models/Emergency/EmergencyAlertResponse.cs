namespace GuardianAI.Models.Emergency;

public class EmergencyAlertResponse
{
    public Guid Id { get; set; }
    public Guid? CrashEventId { get; set; }
    public DateTime Timestamp { get; set; }
    public string Status { get; set; } = string.Empty;
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public List<string> ContactsNotified { get; set; } = new();
    public string? AiSummary { get; set; }
}
