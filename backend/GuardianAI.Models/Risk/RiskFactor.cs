namespace GuardianAI.Models.Risk;

public class RiskFactor
{
    public string Name { get; set; } = string.Empty;
    public double Weight { get; set; }
    public double Value { get; set; }
    public string Description { get; set; } = string.Empty;
}
