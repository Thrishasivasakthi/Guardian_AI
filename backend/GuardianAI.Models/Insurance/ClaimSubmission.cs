using System.ComponentModel.DataAnnotations;

namespace GuardianAI.Models.Insurance;

public class ClaimSubmission
{
    [Required]
    public Guid ReportId { get; set; }

    [Required]
    [MaxLength(1000)]
    public string Description { get; set; } = string.Empty;

    public string? AdditionalDocuments { get; set; }
}
