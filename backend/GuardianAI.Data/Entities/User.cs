namespace GuardianAI.Data.Entities;

public enum UserRole
{
    Driver = 0,
    Admin = 1,
    EmergencyResponder = 2,
    InsuranceAgent = 3
}

public class User
{
    public Guid Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
    public UserRole Role { get; set; } = UserRole.Driver;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public bool IsActive { get; set; } = true;
    public string? RefreshToken { get; set; }
    public DateTime? RefreshTokenExpiry { get; set; }

    public ICollection<EmergencyContact> EmergencyContacts { get; set; } = new List<EmergencyContact>();
    public ICollection<SensorData> SensorDataRecords { get; set; } = new List<SensorData>();
    public ICollection<RiskScore> RiskScores { get; set; } = new List<RiskScore>();
    public ICollection<CrashEvent> CrashEvents { get; set; } = new List<CrashEvent>();
    public ICollection<EmergencyAlert> EmergencyAlerts { get; set; } = new List<EmergencyAlert>();
    public ICollection<InsuranceReport> InsuranceReports { get; set; } = new List<InsuranceReport>();
    public ICollection<WitnessRecording> WitnessRecordings { get; set; } = new List<WitnessRecording>();
    public ICollection<DriverScore> DriverScores { get; set; } = new List<DriverScore>();
}
