namespace GuardianAI.Models.Dashboard;

public class DashboardStats
{
    public int TotalIncidents { get; set; }
    public int ActiveAlerts { get; set; }
    public double AverageRiskScore { get; set; }
    public double DriverScore { get; set; }
    public int TotalDrivingHours { get; set; }
    public int TotalMilesDriven { get; set; }
    public int EmergencyCount { get; set; }
    public int CrashCount { get; set; }
    public DateTime LastUpdated { get; set; }
}
