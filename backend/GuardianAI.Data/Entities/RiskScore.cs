namespace GuardianAI.Data.Entities;

public enum RiskLevel
{
    Low = 0,
    Medium = 1,
    High = 2,
    Critical = 3
}

public class RiskScore
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public int Score { get; set; }
    public RiskLevel RiskLevel { get; set; }
    public string Factors { get; set; } = "{}";
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    public double FatigueLevel { get; set; }
    public double DistractionLevel { get; set; }
    public double SpeedRisk { get; set; }

    public User User { get; set; } = null!;
}
