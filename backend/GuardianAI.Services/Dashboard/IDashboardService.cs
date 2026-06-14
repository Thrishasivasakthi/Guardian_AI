using GuardianAI.Data.Entities;
using GuardianAI.Models.Dashboard;

namespace GuardianAI.Services.Dashboard;

public interface IDashboardService
{
    Task<DashboardStats> GetDashboardStatsAsync(Guid userId);
    Task<List<IncidentHistoryItem>> GetIncidentHistoryAsync(Guid userId, int limit = 50);
    Task<DriverScoreResponse> GetDriverScoreAsync(Guid userId, string period = "weekly");
    Task<List<LiveLocation>> GetLiveLocationsAsync(List<Guid> userIds);
    Task<AnalyticsData> GetAnalyticsAsync(Guid userId, DateTime? startDate = null, DateTime? endDate = null);
}
