namespace GuardianAI.Services.AI;

public interface IAiService
{
    Task<string> GenerateIncidentSummaryAsync(string sensorData, string location, DateTime timestamp);
    Task<string> GenerateEmergencyMessageAsync(string userName, string location, string severity);
    Task<string> GenerateAccidentTimelineAsync(List<string> events);
    Task<string> GenerateInsuranceReportAsync(string crashData, string driverInfo, string vehicleInfo);
    Task<string> AnalyzeDriverBehaviorAsync(List<string> sensorHistory);
    Task<string> GenerateRiskPredictionAsync(string currentData, string historicalPatterns);
    Task<string> TranscribeAudioAsync(byte[] audioData);
    Task<string> GenerateWitnessSummaryAsync(string transcription);
}
