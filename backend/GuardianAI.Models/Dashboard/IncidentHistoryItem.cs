namespace GuardianAI.Models.Dashboard;

public class IncidentHistoryItem
{
    public Guid Id { get; set; }
    public string Type { get; set; } = string.Empty;
    public string Severity { get; set; } = string.Empty;
    public DateTime Timestamp { get; set; }
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public string? Description { get; set; }
    public string Status { get; set; } = string.Empty;
}
