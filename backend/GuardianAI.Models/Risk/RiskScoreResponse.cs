namespace GuardianAI.Models.Risk;

public class RiskScoreResponse
{
    public Guid Id { get; set; }
    public int Score { get; set; }
    public string RiskLevel { get; set; } = string.Empty;
    public List<RiskFactor> Factors { get; set; } = new();
    public double FatigueLevel { get; set; }
    public double DistractionLevel { get; set; }
    public double SpeedRisk { get; set; }
    public DateTime Timestamp { get; set; }
    public string? WarningMessage { get; set; }
}
