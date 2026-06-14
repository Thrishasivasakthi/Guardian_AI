namespace GuardianAI.Models.Crash;

public class CrashEventResponse
{
    public Guid Id { get; set; }
    public DateTime Timestamp { get; set; }
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public string Severity { get; set; } = string.Empty;
    public double ImpactForce { get; set; }
    public bool IsConfirmed { get; set; }
    public bool IsFalsePositive { get; set; }
    public string? SensorSnapshot { get; set; }
    public string? AudioLogUrl { get; set; }
    public string? AiSummary { get; set; }
}
