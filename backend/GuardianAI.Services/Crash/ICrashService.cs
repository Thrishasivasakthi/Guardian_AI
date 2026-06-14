using GuardianAI.Data.Entities;
using GuardianAI.Models.Crash;
using GuardianAI.Models.Risk;

namespace GuardianAI.Services.Crash;

public interface ICrashService
{
    Task<CrashEventResponse> ReportCrashAsync(Guid userId, CrashReportRequest request);
    Task<CrashEventResponse> DetectCrashAsync(Guid userId, SensorDataRequest sensorData);
    Task<List<CrashEventResponse>> GetCrashEventsAsync(Guid userId, int limit = 20);
    Task<CrashEventResponse?> GetCrashDetailsAsync(Guid crashId);
    Task<CrashEventResponse> ConfirmCrashAsync(Guid crashId, bool isConfirmed);
}
