namespace GuardianAI.Data.Entities;

public class SensorData
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public double AccelerometerX { get; set; }
    public double AccelerometerY { get; set; }
    public double AccelerometerZ { get; set; }
    public double GyroscopeX { get; set; }
    public double GyroscopeY { get; set; }
    public double GyroscopeZ { get; set; }
    public double Speed { get; set; }
    public bool ScreenActive { get; set; }
    public int BatteryLevel { get; set; }

    public User User { get; set; } = null!;
}
