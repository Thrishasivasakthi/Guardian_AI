using GuardianAI.Data.Entities;

namespace GuardianAI.Data.Repositories;

public interface IUserRepository : IRepository<User>
{
    Task<User?> GetByEmailAsync(string email);
    Task<User?> GetByRefreshTokenAsync(string refreshToken);
    Task<User?> GetWithEmergencyContactsAsync(Guid userId);
    Task<IEnumerable<User>> GetActiveUsersAsync();
}
