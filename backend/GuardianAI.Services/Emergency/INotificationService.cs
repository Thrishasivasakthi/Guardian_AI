namespace GuardianAI.Services.Emergency;

public interface INotificationService
{
    Task SendSmsAsync(string phone, string message);
    Task SendPushNotificationAsync(Guid userId, string title, string body);
    List<NotificationLog> GetNotificationLog();
}

public class NotificationLog
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Type { get; set; } = string.Empty;
    public string Destination { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    public bool Delivered { get; set; } = true;
}
