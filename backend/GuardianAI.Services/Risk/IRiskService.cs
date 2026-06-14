using GuardianAI.Data.Entities;
using GuardianAI.Models.Risk;

namespace GuardianAI.Services.Risk;

public interface IRiskService
{
    Task<RiskScoreResponse> AnalyzeSensorDataAsync(Guid userId, SensorDataRequest request);
    Task<RiskScoreResponse> GetLatestRiskScoreAsync(Guid userId);
    Task<List<RiskScoreResponse>> GetRiskHistoryAsync(Guid userId, int hours = 24);
    Task<RiskPrediction> GetRiskPredictionAsync(Guid userId);
}
