namespace GuardianAI.Data.Entities;

public class WitnessRecording
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public string AudioUrl { get; set; } = string.Empty;
    public string? Transcription { get; set; }
    public string? Summary { get; set; }
    public int Duration { get; set; }

    public User User { get; set; } = null!;
}
