using GuardianAI.Data.Entities;
using GuardianAI.Models.Witness;

namespace GuardianAI.Services.Witness;

public interface IWitnessService
{
    Task<WitnessRecording> StartRecordingAsync(Guid userId, RecordingRequest request);
    Task<TranscriptionResponse> StopRecordingAsync(Guid recordingId, byte[] audioData);
    Task<List<TranscriptionResponse>> GetTranscriptionsAsync(Guid userId, int limit = 20);
    Task<WitnessSummary> GetSummaryAsync(Guid recordingId);
    Task<List<WitnessSummary>> GetSummariesAsync(Guid userId, int limit = 20);
}
