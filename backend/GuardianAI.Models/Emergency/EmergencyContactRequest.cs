using System.ComponentModel.DataAnnotations;

namespace GuardianAI.Models.Emergency;

public class EmergencyContactRequest
{
    [Required(ErrorMessage = "Name is required")]
    [MaxLength(200)]
    public string Name { get; set; } = string.Empty;

    [Required(ErrorMessage = "Phone number is required")]
    [Phone(ErrorMessage = "Invalid phone number")]
    public string PhoneNumber { get; set; } = string.Empty;

    [Required(ErrorMessage = "Relationship is required")]
    [MaxLength(100)]
    public string Relationship { get; set; } = string.Empty;

    public bool IsPrimary { get; set; }
}
