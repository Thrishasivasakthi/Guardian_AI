namespace GuardianAI.Models.Dashboard;

public class AnalyticsData
{
    public List<DailyStats> DailyIncidents { get; set; } = new();
    public List<RiskDistribution> RiskDistribution { get; set; } = new();
    public List<SeverityCount> SeverityBreakdown { get; set; } = new();
    public double AverageResponseTime { get; set; }
    public double FalsePositiveRate { get; set; }
    public List<PeakHour> PeakIncidentHours { get; set; } = new();
}

public class DailyStats
{
    public DateTime Date { get; set; }
    public int IncidentCount { get; set; }
    public double AverageRiskScore { get; set; }
}

public class RiskDistribution
{
    public string Level { get; set; } = string.Empty;
    public int Count { get; set; }
    public double Percentage { get; set; }
}

public class SeverityCount
{
    public string Severity { get; set; } = string.Empty;
    public int Count { get; set; }
}

public class PeakHour
{
    public int Hour { get; set; }
    public int IncidentCount { get; set; }
}
