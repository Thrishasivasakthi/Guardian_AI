namespace GuardianAI.Data.Entities;

public class DriverScore
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public double OverallScore { get; set; }
    public double SpeedScore { get; set; }
    public double BrakingScore { get; set; }
    public double AccelerationScore { get; set; }
    public double CorneringScore { get; set; }
    public double FatigueScore { get; set; }
    public double DistractionScore { get; set; }
    public string Period { get; set; } = string.Empty;
    public DateTime CalculatedAt { get; set; } = DateTime.UtcNow;

    public User User { get; set; } = null!;
}
