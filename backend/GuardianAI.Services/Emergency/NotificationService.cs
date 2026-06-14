using System.Collections.Concurrent;
using Microsoft.Extensions.Logging;

namespace GuardianAI.Services.Emergency;

public class NotificationService : INotificationService
{
    private readonly ILogger<NotificationService> _logger;
    private static readonly ConcurrentBag<NotificationLog> _notificationLog = new();

    public NotificationService(ILogger<NotificationService> logger)
    {
        _logger = logger;
    }

    public Task SendSmsAsync(string phone, string message)
    {
        var log = new NotificationLog
        {
            Type = "SMS",
            Destination = phone,
            Message = message,
            Timestamp = DateTime.UtcNow,
            Delivered = true
        };

        _notificationLog.Add(log);

        _logger.LogInformation("[MOCK SMS] To: {Phone} | Message: {Message} | Time: {Time}",
            phone, message, log.Timestamp.ToString("yyyy-MM-dd HH:mm:ss UTC"));

        return Task.CompletedTask;
    }

    public Task SendPushNotificationAsync(Guid userId, string title, string body)
    {
        var log = new NotificationLog
        {
            Type = "PushNotification",
            Destination = userId.ToString(),
            Message = $"[{title}] {body}",
            Timestamp = DateTime.UtcNow,
            Delivered = true
        };

        _notificationLog.Add(log);

        _logger.LogInformation("[MOCK PUSH] To: {UserId} | Title: {Title} | Body: {Body} | Time: {Time}",
            userId, title, body, log.Timestamp.ToString("yyyy-MM-dd HH:mm:ss UTC"));

        return Task.CompletedTask;
    }

    public List<NotificationLog> GetNotificationLog()
    {
        return _notificationLog
            .OrderByDescending(n => n.Timestamp)
            .ToList();
    }
}
