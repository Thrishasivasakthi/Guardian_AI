namespace GuardianAI.Models.Dashboard;

public class LiveLocation
{
    public Guid UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public double Speed { get; set; }
    public double RiskScore { get; set; }
    public DateTime LastUpdated { get; set; }
}
