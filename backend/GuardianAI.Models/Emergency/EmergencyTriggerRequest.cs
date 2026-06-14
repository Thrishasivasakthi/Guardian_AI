using System.ComponentModel.DataAnnotations;

namespace GuardianAI.Models.Emergency;

public class EmergencyTriggerRequest
{
    public Guid? CrashEventId { get; set; }

    [Required]
    public double Latitude { get; set; }

    [Required]
    public double Longitude { get; set; }

    public string? Message { get; set; }

    public bool NotifyContacts { get; set; } = true;

    public bool ShareLocation { get; set; } = true;
}
