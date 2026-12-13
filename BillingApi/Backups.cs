using Microsoft.EntityFrameworkCore;

namespace BillingApi;

public static class Backups
{
    public static string Folder(IConfiguration config) =>
        config["Backup:Folder"] is { Length: > 0 } f ? f : @"C:\Users\Public\VetrivelBackups";

    public static async Task<string> RunAsync(AppDbContext db, IConfiguration config, bool daily)
    {
        var folder = Folder(config);
        Directory.CreateDirectory(folder);

        var dbName = db.Database.GetDbConnection().Database;
        var stamp = DateTime.Now.ToString(daily ? "yyyy-MM-dd" : "yyyy-MM-dd_HHmm");
        var file = Path.Combine(folder, $"{dbName}_{stamp}.bak");

        await db.Database.ExecuteSqlRawAsync($"BACKUP DATABASE [{dbName.Replace("]", "]]")}] TO DISK = {{0}} WITH INIT", file);

        // Optional second copy, for example on the external drive
        var copyTo = config["Backup:CopyTo"];
        if (!string.IsNullOrWhiteSpace(copyTo) && Directory.Exists(copyTo))
            File.Copy(file, Path.Combine(copyTo, Path.GetFileName(file)), true);

        // Keep the newest 30 backups
        foreach (var old in new DirectoryInfo(folder).GetFiles("*.bak").OrderByDescending(f => f.CreationTime).Skip(30))
            old.Delete();

        return file;
    }
}

// Backs up the database once a day, after the closing hour (default 9 PM)
public class BackupService(IServiceScopeFactory scopes, IConfiguration config, ILogger<BackupService> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stop)
    {
        while (!stop.IsCancellationRequested)
        {
            try
            {
                var hour = config.GetValue<int?>("Backup:DailyHour") ?? 21;
                var folder = Backups.Folder(config);
                var done = Directory.Exists(folder) &&
                           Directory.GetFiles(folder, $"*_{DateTime.Now:yyyy-MM-dd}.bak").Length > 0;
                if (DateTime.Now.Hour >= hour && !done)
                {
                    using var scope = scopes.CreateScope();
                    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                    log.LogInformation("Daily backup saved: {File}", await Backups.RunAsync(db, config, true));
                }
            }
            catch (Exception ex)
            {
                log.LogError(ex, "Daily backup failed");
            }
            await Task.Delay(TimeSpan.FromMinutes(30), stop);
        }
    }
}