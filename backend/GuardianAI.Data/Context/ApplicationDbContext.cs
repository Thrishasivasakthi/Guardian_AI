using GuardianAI.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace GuardianAI.Data.Context;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<EmergencyContact> EmergencyContacts => Set<EmergencyContact>();
    public DbSet<SensorData> SensorDataRecords => Set<SensorData>();
    public DbSet<RiskScore> RiskScores => Set<RiskScore>();
    public DbSet<CrashEvent> CrashEvents => Set<CrashEvent>();
    public DbSet<EmergencyAlert> EmergencyAlerts => Set<EmergencyAlert>();
    public DbSet<InsuranceReport> InsuranceReports => Set<InsuranceReport>();
    public DbSet<WitnessRecording> WitnessRecordings => Set<WitnessRecording>();
    public DbSet<IncidentTimeline> IncidentTimelines => Set<IncidentTimeline>();
    public DbSet<DriverScore> DriverScores => Set<DriverScore>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => e.Email).IsUnique();
            entity.Property(e => e.Email).IsRequired().HasMaxLength(256);
            entity.Property(e => e.PasswordHash).IsRequired();
            entity.Property(e => e.FirstName).IsRequired().HasMaxLength(100);
            entity.Property(e => e.LastName).IsRequired().HasMaxLength(100);
            entity.Property(e => e.PhoneNumber).HasMaxLength(20);
            entity.Property(e => e.Role).HasConversion<string>().HasMaxLength(50);
            entity.Property(e => e.RefreshToken).HasMaxLength(500);
        });

        modelBuilder.Entity<EmergencyContact>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Name).IsRequired().HasMaxLength(200);
            entity.Property(e => e.PhoneNumber).IsRequired().HasMaxLength(20);
            entity.Property(e => e.Relationship).IsRequired().HasMaxLength(100);
            entity.HasOne(e => e.User)
                  .WithMany(u => u.EmergencyContacts)
                  .HasForeignKey(e => e.UserId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<SensorData>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => new { e.UserId, e.Timestamp });
            entity.HasOne(e => e.User)
                  .WithMany(u => u.SensorDataRecords)
                  .HasForeignKey(e => e.UserId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<RiskScore>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => new { e.UserId, e.Timestamp });
            entity.Property(e => e.Factors).HasColumnType("nvarchar(max)");
            entity.HasOne(e => e.User)
                  .WithMany(u => u.RiskScores)
                  .HasForeignKey(e => e.UserId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<CrashEvent>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => new { e.UserId, e.Timestamp });
            entity.Property(e => e.SensorSnapshot).HasColumnType("nvarchar(max)");
            entity.HasOne(e => e.User)
                  .WithMany(u => u.CrashEvents)
                  .HasForeignKey(e => e.UserId)
                  .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<EmergencyAlert>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => new { e.UserId, e.Timestamp });
            entity.Property(e => e.ContactsNotified).HasColumnType("nvarchar(max)");
            entity.HasOne(e => e.User)
                  .WithMany(u => u.EmergencyAlerts)
                  .HasForeignKey(e => e.UserId)
                  .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(e => e.CrashEvent)
                  .WithMany(c => c.EmergencyAlerts)
                  .HasForeignKey(e => e.CrashEventId)
                  .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<InsuranceReport>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.ReportData).HasColumnType("nvarchar(max)");
            entity.HasOne(e => e.User)
                  .WithMany(u => u.InsuranceReports)
                  .HasForeignKey(e => e.UserId)
                  .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(e => e.CrashEvent)
                  .WithMany(c => c.InsuranceReports)
                  .HasForeignKey(e => e.CrashEventId)
                  .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<WitnessRecording>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => new { e.UserId, e.Timestamp });
            entity.HasOne(e => e.User)
                  .WithMany(u => u.WitnessRecordings)
                  .HasForeignKey(e => e.UserId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<IncidentTimeline>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Events).HasColumnType("nvarchar(max)");
            entity.HasOne(e => e.CrashEvent)
                  .WithOne(c => c.IncidentTimeline)
                  .HasForeignKey<IncidentTimeline>(e => e.CrashEventId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<DriverScore>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => new { e.UserId, e.Period });
            entity.HasOne(e => e.User)
                  .WithMany(u => u.DriverScores)
                  .HasForeignKey(e => e.UserId)
                  .OnDelete(DeleteBehavior.Cascade);
        });
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        foreach (var entry in ChangeTracker.Entries<BaseEntity>())
        {
            switch (entry.State)
            {
                case EntityState.Added:
                    entry.Entity.CreatedAt = DateTime.UtcNow;
                    break;
                case EntityState.Modified:
                    entry.Entity.UpdatedAt = DateTime.UtcNow;
                    break;
            }
        }
        return base.SaveChangesAsync(cancellationToken);
    }
}

public abstract class BaseEntity
{
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
