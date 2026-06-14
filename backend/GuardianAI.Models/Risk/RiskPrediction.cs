namespace GuardianAI.Models.Risk;

public class RiskPrediction
{
    public double FatigueProbability { get; set; }
    public double DistractionProbability { get; set; }
    public double CrashProbability { get; set; }
    public double SpeedRiskScore { get; set; }
    public double TimeToFatigueMinutes { get; set; }
    public string Recommendation { get; set; } = string.Empty;
    public List<string> Warnings { get; set; } = new();
}
