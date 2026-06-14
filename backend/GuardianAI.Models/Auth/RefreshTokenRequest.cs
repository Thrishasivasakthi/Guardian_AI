using System.ComponentModel.DataAnnotations;

namespace GuardianAI.Models.Auth;

public class RefreshTokenRequest
{
    [Required]
    public string RefreshToken { get; set; } = string.Empty;
}
