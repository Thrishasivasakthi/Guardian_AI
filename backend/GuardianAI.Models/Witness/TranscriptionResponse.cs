namespace GuardianAI.Models.Witness;

public class TranscriptionResponse
{
    public Guid RecordingId { get; set; }
    public string Transcription { get; set; } = string.Empty;
    public DateTime Timestamp { get; set; }
    public int Duration { get; set; }
}
