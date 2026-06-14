namespace GuardianAI.Models.Dashboard;

public class DriverScoreResponse
{
    public double OverallScore { get; set; }
    public double SpeedScore { get; set; }
    public double BrakingScore { get; set; }
    public double AccelerationScore { get; set; }
    public double CorneringScore { get; set; }
    public double FatigueScore { get; set; }
    public double DistractionScore { get; set; }
    public string Period { get; set; } = string.Empty;
    public DateTime CalculatedAt { get; set; }
    public List<ScoreTrend> Trends { get; set; } = new();
}

public class ScoreTrend
{
    public string Metric { get; set; } = string.Empty;
    public double PreviousScore { get; set; }
    public double CurrentScore { get; set; }
    public double Change { get; set; }
}
