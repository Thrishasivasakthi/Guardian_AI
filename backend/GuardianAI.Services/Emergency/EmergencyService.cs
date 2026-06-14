using System.Text.Json;
using GuardianAI.Data.Entities;
using GuardianAI.Data.Repositories;
using GuardianAI.Models.Emergency;
using GuardianAI.Services.AI;
using Microsoft.Extensions.Logging;

namespace GuardianAI.Services.Emergency;

public class EmergencyService : IEmergencyService
{
    private readonly IRepository<EmergencyAlert> _alertRepository;
    private readonly IRepository<EmergencyContact> _contactRepository;
    private readonly IUserRepository _userRepository;
    private readonly IAiService _aiService;
    private readonly ILogger<EmergencyService> _logger;

    public EmergencyService(
        IRepository<EmergencyAlert> alertRepository,
        IRepository<EmergencyContact> contactRepository,
        IUserRepository userRepository,
        IAiService aiService,
        ILogger<EmergencyService> logger)
    {
        _alertRepository = alertRepository;
        _contactRepository = contactRepository;
        _userRepository = userRepository;
        _aiService = aiService;
        _logger = logger;
    }

    public async Task<EmergencyAlertResponse> TriggerEmergencyAsync(Guid userId, EmergencyTriggerRequest request)
    {
        var user = await _userRepository.GetByIdAsync(userId)
            ?? throw new KeyNotFoundException("User not found");

        var contacts = await _contactRepository.FindAsync(c => c.UserId == userId);
        var contactList = contacts.ToList();

        var notifiedContacts = new List<string>();
        if (request.NotifyContacts && contactList.Any())
        {
            var message = await _aiService.GenerateEmergencyMessageAsync(
                $"{user.FirstName} {user.LastName}",
                $"{request.Latitude}, {request.Longitude}",
                "Emergency");

            foreach (var contact in contactList)
            {
                notifiedContacts.Add(JsonSerializer.Serialize(new
                {
                    contactId = contact.Id,
                    name = contact.Name,
                    phone = contact.PhoneNumber,
                    notifiedAt = DateTime.UtcNow,
                    message = message
                }));

                _logger.LogInformation("Emergency contact {ContactName} notified for user {UserId}",
                    contact.Name, userId);
            }
        }

        var alert = new EmergencyAlert
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            CrashEventId = request.CrashEventId,
            Timestamp = DateTime.UtcNow,
            Status = AlertStatus.Active,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            ContactsNotified = JsonSerializer.Serialize(notifiedContacts),
            AiSummary = request.Message
        };

        await _alertRepository.AddAsync(alert);

        _logger.LogWarning("Emergency triggered for user {UserId} at ({Lat}, {Lng})",
            userId, request.Latitude, request.Longitude);

        return MapToResponse(alert);
    }

    public async Task<List<EmergencyContact>> GetEmergencyContactsAsync(Guid userId)
    {
        var contacts = await _contactRepository.FindAsync(c => c.UserId == userId);
        return contacts.OrderByDescending(c => c.IsPrimary).ThenBy(c => c.Name).ToList();
    }

    public async Task<EmergencyContact> AddEmergencyContactAsync(Guid userId, EmergencyContactRequest request)
    {
        var existingContacts = await _contactRepository.FindAsync(c => c.UserId == userId);
        var contactList = existingContacts.ToList();

        if (request.IsPrimary)
        {
            foreach (var existing in contactList.Where(c => c.IsPrimary))
            {
                existing.IsPrimary = false;
                await _contactRepository.UpdateAsync(existing);
            }
        }

        if (!contactList.Any())
        {
            request.IsPrimary = true;
        }

        var contact = new EmergencyContact
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Name = request.Name.Trim(),
            PhoneNumber = request.PhoneNumber.Trim(),
            Relationship = request.Relationship.Trim(),
            IsPrimary = request.IsPrimary
        };

        await _contactRepository.AddAsync(contact);
        return contact;
    }

    public async Task<EmergencyContact> UpdateEmergencyContactAsync(Guid contactId, EmergencyContactRequest request)
    {
        var contact = await _contactRepository.GetByIdAsync(contactId)
            ?? throw new KeyNotFoundException("Emergency contact not found");

        if (request.IsPrimary)
        {
            var userContacts = await _contactRepository.FindAsync(c =>
                c.UserId == contact.UserId && c.Id != contactId);

            foreach (var existing in userContacts.Where(c => c.IsPrimary))
            {
                existing.IsPrimary = false;
                await _contactRepository.UpdateAsync(existing);
            }
        }

        contact.Name = request.Name.Trim();
        contact.PhoneNumber = request.PhoneNumber.Trim();
        contact.Relationship = request.Relationship.Trim();
        contact.IsPrimary = request.IsPrimary;

        await _contactRepository.UpdateAsync(contact);
        return contact;
    }

    public async Task DeleteEmergencyContactAsync(Guid contactId)
    {
        var contact = await _contactRepository.GetByIdAsync(contactId)
            ?? throw new KeyNotFoundException("Emergency contact not found");

        await _contactRepository.DeleteAsync(contact);
    }

    public async Task<EmergencyAlertResponse> CancelEmergencyAsync(Guid alertId, Guid userId)
    {
        var alert = await _alertRepository.GetByIdAsync(alertId)
            ?? throw new KeyNotFoundException("Emergency alert not found");

        if (alert.UserId != userId)
        {
            throw new UnauthorizedAccessException("You can only cancel your own emergency alerts");
        }

        alert.Status = AlertStatus.Cancelled;
        await _alertRepository.UpdateAsync(alert);

        _logger.LogInformation("Emergency alert {AlertId} cancelled by user {UserId}", alertId, userId);

        return MapToResponse(alert);
    }

    public async Task<List<EmergencyAlertResponse>> GetEmergencyHistoryAsync(Guid userId, int limit = 20)
    {
        var alerts = await _alertRepository.FindAsync(a => a.UserId == userId);
        return alerts
            .OrderByDescending(a => a.Timestamp)
            .Take(limit)
            .Select(MapToResponse)
            .ToList();
    }

    private EmergencyAlertResponse MapToResponse(EmergencyAlert alert)
    {
        var notifiedContacts = new List<string>();
        try
        {
            notifiedContacts = JsonSerializer.Deserialize<List<string>>(alert.ContactsNotified) ?? new List<string>();
        }
        catch { }

        return new EmergencyAlertResponse
        {
            Id = alert.Id,
            CrashEventId = alert.CrashEventId,
            Timestamp = alert.Timestamp,
            Status = alert.Status.ToString(),
            Latitude = alert.Latitude,
            Longitude = alert.Longitude,
            ContactsNotified = notifiedContacts,
            AiSummary = alert.AiSummary
        };
    }
}
