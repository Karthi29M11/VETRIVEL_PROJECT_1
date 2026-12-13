using Microsoft.AspNetCore.Mvc;

namespace BillingApi.Controllers;

[ApiController]
[Route("api/backup")]
public class BackupController(AppDbContext db, IConfiguration config) : ControllerBase
{
    [HttpGet]
    public IActionResult List()
    {
        var folder = Backups.Folder(config);
        var files = Directory.Exists(folder)
            ? new DirectoryInfo(folder).GetFiles("*.bak").OrderByDescending(f => f.CreationTime).Take(15)
                .Select(f => new { f.Name, SizeMb = Math.Round(f.Length / 1048576.0, 1), Date = f.CreationTime })
                .Cast<object>().ToList()
            : new List<object>();
        return Ok(new { folder, files });
    }

    [HttpPost]
    public async Task<IActionResult> Run()
    {
        try
        {
            return Ok(new { file = await Backups.RunAsync(db, config, false) });
        }
        catch (Exception ex)
        {
            return StatusCode(500, "Backup failed: " + ex.Message);
        }
    }
}