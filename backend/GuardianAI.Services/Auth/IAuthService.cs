using GuardianAI.Models.Auth;

namespace GuardianAI.Services.Auth;

public interface IAuthService
{
    Task<AuthResponse> RegisterAsync(RegisterRequest request);
    Task<AuthResponse> LoginAsync(LoginRequest request);
    Task<AuthResponse> RefreshTokenAsync(string refreshToken);
    Task<UserProfile> GetProfileAsync(Guid userId);
    Task RevokeRefreshTokenAsync(Guid userId);
}
