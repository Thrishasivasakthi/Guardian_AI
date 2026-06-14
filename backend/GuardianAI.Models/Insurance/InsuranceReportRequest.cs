using System.ComponentModel.DataAnnotations;

namespace GuardianAI.Models.Insurance;

public class InsuranceReportRequest
{
    public Guid? CrashEventId { get; set; }

    [Required]
    public string ReportData { get; set; } = "{}";
}
