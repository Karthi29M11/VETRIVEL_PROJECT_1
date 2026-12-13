using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BillingApi.Controllers;

[ApiController]
[Route("api/customers")]
public class CustomersController(AppDbContext db) : ControllerBase
{
    public const string WalkIn = "Walk-in customer";
    public record CustomerIn(string? Name, string? Phone, string? Address);

    private static string CodeFor(int id) => $"VSC{id:D5}"; // VSC00001, VSC00002 ...

    [HttpGet]
    public async Task<IActionResult> List()
    {
        // Give an ID to customers saved before IDs existed
        var missing = await db.Customers.Where(c => c.Code == "" && c.Name != WalkIn).ToListAsync();
        if (missing.Count > 0)
        {
            foreach (var c in missing) c.Code = CodeFor(c.Id);
            await db.SaveChangesAsync();
        }

        var list = await db.Customers.Where(c => c.Name != WalkIn).OrderBy(c => c.Name).Take(5000)
            .Select(c => new
            {
                c.Id,
                c.Code,
                c.Name,
                c.Phone,
                c.Address,
                Bills = db.Invoices.Count(i => i.CustomerId == c.Id),
                Spent = db.Invoices.Where(i => i.CustomerId == c.Id).Sum(i => (decimal?)i.Total) ?? 0,
                Last = db.Invoices.Where(i => i.CustomerId == c.Id).Max(i => (DateTime?)i.Date),
            }).ToListAsync();
        return Ok(list);
    }

    [HttpPost]
    public async Task<IActionResult> Add(CustomerIn input)
    {
        var problem = await Check(input, 0);
        if (problem is not null) return problem;

        var customer = new Customer
        {
            Name = input.Name!.Trim(),
            Phone = input.Phone?.Trim() ?? "",
            Address = input.Address?.Trim() ?? "",
        };
        db.Customers.Add(customer);
        await db.SaveChangesAsync();
        customer.Code = CodeFor(customer.Id);
        await db.SaveChangesAsync();
        return Ok(customer);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Edit(int id, CustomerIn input)
    {
        var customer = await db.Customers.FindAsync(id);
        if (customer is null) return NotFound("Customer not found.");
        var problem = await Check(input, id);
        if (problem is not null) return problem;

        customer.Name = input.Name!.Trim();
        customer.Phone = input.Phone?.Trim() ?? "";
        customer.Address = input.Address?.Trim() ?? "";
        if (customer.Code == "") customer.Code = CodeFor(customer.Id);
        await db.SaveChangesAsync();
        return Ok(customer);
    }

    private async Task<IActionResult?> Check(CustomerIn input, int id)
    {
        var name = (input.Name ?? "").Trim();
        if (name == "") return BadRequest("Customer name is required.");
        if (!Rules.IsName(name)) return BadRequest("Name can have letters and spaces only.");
        var phone = (input.Phone ?? "").Trim();
        if (phone != "" && !Rules.IsPhone(phone)) return BadRequest("Phone number must be exactly 10 digits.");
        if (phone != "")
        {
            var other = await db.Customers.FirstOrDefaultAsync(c => c.Phone == phone && c.Id != id);
            if (other is not null) return Conflict($"This phone number already belongs to {other.Name} ({other.Code}).");
        }
        return null;
    }
}