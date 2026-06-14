namespace GuardianAI.Models.Witness;

public class WitnessSummary
{
    public Guid RecordingId { get; set; }
    public string Summary { get; set; } = string.Empty;
    public List<string> KeyPoints { get; set; } = new();
    public DateTime GeneratedAt { get; set; }
}
