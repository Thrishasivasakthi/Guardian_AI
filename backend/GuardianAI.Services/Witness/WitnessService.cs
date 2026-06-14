using GuardianAI.Data.Entities;
using GuardianAI.Data.Repositories;
using GuardianAI.Models.Witness;
using GuardianAI.Services.AI;
using Microsoft.Extensions.Logging;

namespace GuardianAI.Services.Witness;

public class WitnessService : IWitnessService
{
    private readonly IRepository<WitnessRecording> _recordingRepository;
    private readonly IAiService _aiService;
    private readonly ILogger<WitnessService> _logger;

    public WitnessService(
        IRepository<WitnessRecording> recordingRepository,
        IAiService aiService,
        ILogger<WitnessService> logger)
    {
        _recordingRepository = recordingRepository;
        _aiService = aiService;
        _logger = logger;
    }

    public async Task<WitnessRecording> StartRecordingAsync(Guid userId, RecordingRequest request)
    {
        var recording = new WitnessRecording
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Timestamp = DateTime.UtcNow,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            AudioUrl = string.Empty,
            Duration = request.Duration
        };

        await _recordingRepository.AddAsync(recording);

        _logger.LogInformation("Recording {RecordingId} started for user {UserId}", recording.Id, userId);

        return recording;
    }

    public async Task<TranscriptionResponse> StopRecordingAsync(Guid recordingId, byte[] audioData)
    {
        var recording = await _recordingRepository.GetByIdAsync(recordingId)
            ?? throw new KeyNotFoundException("Recording not found");

        var audioUrl = $"/audio/{recordingId}.wav";
        recording.AudioUrl = audioUrl;

        var transcription = await _aiService.TranscribeAudioAsync(audioData);
        recording.Transcription = transcription;

        await _recordingRepository.UpdateAsync(recording);

        _logger.LogInformation("Recording {RecordingId} stopped and transcribed", recordingId);

        return new TranscriptionResponse
        {
            RecordingId = recording.Id,
            Transcription = transcription,
            Timestamp = recording.Timestamp,
            Duration = recording.Duration
        };
    }

    public async Task<List<TranscriptionResponse>> GetTranscriptionsAsync(Guid userId, int limit = 20)
    {
        var recordings = await _recordingRepository.FindAsync(r => r.UserId == userId && r.Transcription != null);
        return recordings
            .OrderByDescending(r => r.Timestamp)
            .Take(limit)
            .Select(r => new TranscriptionResponse
            {
                RecordingId = r.Id,
                Transcription = r.Transcription ?? string.Empty,
                Timestamp = r.Timestamp,
                Duration = r.Duration
            })
            .ToList();
    }

    public async Task<WitnessSummary> GetSummaryAsync(Guid recordingId)
    {
        var recording = await _recordingRepository.GetByIdAsync(recordingId)
            ?? throw new KeyNotFoundException("Recording not found");

        if (string.IsNullOrEmpty(recording.Transcription))
        {
            throw new InvalidOperationException("Recording has not been transcribed yet");
        }

        if (string.IsNullOrEmpty(recording.Summary))
        {
            var summary = await _aiService.GenerateWitnessSummaryAsync(recording.Transcription);
            recording.Summary = summary;
            await _recordingRepository.UpdateAsync(recording);
        }

        return new WitnessSummary
        {
            RecordingId = recording.Id,
            Summary = recording.Summary ?? string.Empty,
            KeyPoints = ExtractKeyPoints(recording.Summary ?? string.Empty),
            GeneratedAt = recording.Timestamp
        };
    }

    public async Task<List<WitnessSummary>> GetSummariesAsync(Guid userId, int limit = 20)
    {
        var recordings = await _recordingRepository.FindAsync(r => r.UserId == userId && r.Summary != null);
        return recordings
            .OrderByDescending(r => r.Timestamp)
            .Take(limit)
            .Select(r => new WitnessSummary
            {
                RecordingId = r.Id,
                Summary = r.Summary ?? string.Empty,
                KeyPoints = ExtractKeyPoints(r.Summary ?? string.Empty),
                GeneratedAt = r.Timestamp
            })
            .ToList();
    }

    private static List<string> ExtractKeyPoints(string summary)
    {
        var keyPoints = new List<string>();
        var lines = summary.Split('\n', StringSplitOptions.RemoveEmptyEntries);

        foreach (var line in lines)
        {
            var trimmed = line.Trim();
            if (trimmed.StartsWith("-") || trimmed.StartsWith("*") ||
                trimmed.StartsWith("1.") || trimmed.StartsWith("2.") ||
                trimmed.StartsWith("3.") || trimmed.StartsWith("Key"))
            {
                keyPoints.Add(trimmed.TrimStart('-', '*', ' ', '1', '2', '3', '.'));
            }
        }

        return keyPoints.Take(10).ToList();
    }
}
