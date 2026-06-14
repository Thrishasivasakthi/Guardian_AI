using System.ComponentModel.DataAnnotations;

namespace GuardianAI.Models.Crash;

public class CrashReportRequest
{
    [Required]
    public double Latitude { get; set; }

    [Required]
    public double Longitude { get; set; }

    [Required]
    [Range(0, 1000, ErrorMessage = "Impact force must be between 0 and 1000 G")]
    public double ImpactForce { get; set; }

    public string? SensorSnapshot { get; set; }

    public string? AudioLogUrl { get; set; }
}
