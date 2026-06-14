namespace GuardianAI.Services.Seed;

public interface ISeedService
{
    Task<bool> IsDatabaseEmptyAsync();
    Task SeedDemoDataAsync();
}
