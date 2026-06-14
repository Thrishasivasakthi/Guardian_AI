using System.ComponentModel.DataAnnotations;

namespace GuardianAI.Models.Risk;

public class SensorDataRequest
{
    [Required]
    public double Latitude { get; set; }

    [Required]
    public double Longitude { get; set; }

    [Required]
    public double AccelerometerX { get; set; }

    [Required]
    public double AccelerometerY { get; set; }

    [Required]
    public double AccelerometerZ { get; set; }

    [Required]
    public double GyroscopeX { get; set; }

    [Required]
    public double GyroscopeY { get; set; }

    [Required]
    public double GyroscopeZ { get; set; }

    [Required]
    [Range(0, 300, ErrorMessage = "Speed must be between 0 and 300 km/h")]
    public double Speed { get; set; }

    public bool ScreenActive { get; set; }

    [Range(0, 100)]
    public int BatteryLevel { get; set; }
}
