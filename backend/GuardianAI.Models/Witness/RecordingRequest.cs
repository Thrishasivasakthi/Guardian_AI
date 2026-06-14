using System.ComponentModel.DataAnnotations;

namespace GuardianAI.Models.Witness;

public class RecordingRequest
{
    public double Latitude { get; set; }
    public double Longitude { get; set; }

    [Range(1, 3600, ErrorMessage = "Duration must be between 1 and 3600 seconds")]
    public int Duration { get; set; }
}
