using Microsoft.AspNetCore.SignalR;

namespace GuardianAI.Api.Hubs;

public class AlertHub : Hub
{
    private readonly ILogger<AlertHub> _logger;

    public AlertHub(ILogger<AlertHub> logger)
    {
        _logger = logger;
    }

    public async Task JoinUserGroup(string userId)
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, $"user_{userId}");
        _logger.LogInformation("User {UserId} joined alert group", userId);
    }

    public async Task LeaveUserGroup(string userId)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"user_{userId}");
        _logger.LogInformation("User {UserId} left alert group", userId);
    }

    public async Task SendCrashAlert(string userId, string alertData)
    {
        await Clients.Group($"user_{userId}").SendAsync("CrashAlert", alertData);
        await Clients.All.SendAsync("GlobalCrashAlert", new { userId, alertData, timestamp = DateTime.UtcNow });
    }

    public async Task SendEmergencyNotification(string userId, string emergencyData)
    {
        await Clients.Group($"user_{userId}").SendAsync("EmergencyNotification", emergencyData);
    }

    public async Task SendRiskWarning(string userId, string riskData)
    {
        await Clients.Group($"user_{userId}").SendAsync("RiskWarning", riskData);
    }

    public async Task SendLocationUpdate(string userId, double latitude, double longitude)
    {
        await Clients.Group($"user_{userId}").SendAsync("LocationUpdate", new
        {
            userId,
            latitude,
            longitude,
            timestamp = DateTime.UtcNow
        });
    }

    public async Task SendEmergencyContactNotification(string contactId, string message)
    {
        await Clients.Group($"contact_{contactId}").SendAsync("ContactNotification", message);
    }

    public override async Task OnConnectedAsync()
    {
        _logger.LogInformation("Client connected: {ConnectionId}", Context.ConnectionId);
        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        _logger.LogInformation("Client disconnected: {ConnectionId}", Context.ConnectionId);
        await base.OnDisconnectedAsync(exception);
    }
}
