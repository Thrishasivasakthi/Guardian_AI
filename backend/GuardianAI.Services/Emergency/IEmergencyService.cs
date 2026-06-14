using GuardianAI.Data.Entities;
using GuardianAI.Models.Emergency;

namespace GuardianAI.Services.Emergency;

public interface IEmergencyService
{
    Task<EmergencyAlertResponse> TriggerEmergencyAsync(Guid userId, EmergencyTriggerRequest request);
    Task<List<EmergencyContact>> GetEmergencyContactsAsync(Guid userId);
    Task<EmergencyContact> AddEmergencyContactAsync(Guid userId, EmergencyContactRequest request);
    Task<EmergencyContact> UpdateEmergencyContactAsync(Guid contactId, EmergencyContactRequest request);
    Task DeleteEmergencyContactAsync(Guid contactId);
    Task<EmergencyAlertResponse> CancelEmergencyAsync(Guid alertId, Guid userId);
    Task<List<EmergencyAlertResponse>> GetEmergencyHistoryAsync(Guid userId, int limit = 20);
}
