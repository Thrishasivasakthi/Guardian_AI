using GuardianAI.Models.Crash;

namespace GuardianAI.Data.Entities;

public class CrashEvent
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public CrashSeverity Severity { get; set; }
    public double ImpactForce { get; set; }
    public bool IsConfirmed { get; set; }
    public bool IsFalsePositive { get; set; }
    public string SensorSnapshot { get; set; } = "{}";
    public string? AudioLogUrl { get; set; }

    public User User { get; set; } = null!;
    public ICollection<EmergencyAlert> EmergencyAlerts { get; set; } = new List<EmergencyAlert>();
    public ICollection<InsuranceReport> InsuranceReports { get; set; } = new List<InsuranceReport>();
    public IncidentTimeline? IncidentTimeline { get; set; }
}
