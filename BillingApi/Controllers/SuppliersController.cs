using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BillingApi.Controllers;

[ApiController]
[Route("api/suppliers")]
public class SuppliersController(AppDbContext db) : ControllerBase
{
    public record SupplierIn(string? Name, string? Phone, string? City);
    public record StockLine(int ProductId, int Quantity);
    public record PurchaseIn(DateTime? Date, string? BillNo, string? Description, decimal Amount, List<StockLine>? Stock);
    public record PaymentIn(DateTime? Date, decimal Amount, string? Mode, string? Note);

    [HttpGet]
    public async Task<IActionResult> List(string? search)
    {
        var q = db.Suppliers.AsQueryable();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim();
            q = q.Where(x => x.Name.Contains(s) || x.Phone.Contains(s) || x.City.Contains(s));
        }
        var list = await q.OrderBy(x => x.Name).Take(5000)
            .Select(x => new
            {
                x.Id,
                x.Name,
                x.Phone,
                x.City,
                Purchased = db.Purchases.Where(p => p.SupplierId == x.Id).Sum(p => (decimal?)p.Amount) ?? 0,
                Paid = db.SupplierPayments.Where(p => p.SupplierId == x.Id).Sum(p => (decimal?)p.Amount) ?? 0,
            }).ToListAsync();
        return Ok(list);
    }

    [HttpPost]
    public async Task<IActionResult> Add(SupplierIn input)
    {
        var name = input.Name?.Trim() ?? "";
        if (name == "") return BadRequest("Supplier name is required.");
        if (!Rules.IsName(name)) return BadRequest("Name can have letters and spaces only.");
        var phone = input.Phone?.Trim() ?? "";
        if (phone != "" && !Rules.IsPhone(phone)) return BadRequest("Phone number must be exactly 10 digits.");
        var city = input.City?.Trim() ?? "";
        if (city != "" && !Rules.IsName(city)) return BadRequest("City can have letters and spaces only.");
        var supplier = new Supplier { Name = name, Phone = phone, City = city };
        db.Suppliers.Add(supplier);
        await db.SaveChangesAsync();
        return Ok(supplier);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> One(int id)
    {
        var s = await db.Suppliers.FindAsync(id);
        if (s is null) return NotFound("Supplier not found.");
        var purchases = await db.Purchases.Where(p => p.SupplierId == id)
            .OrderByDescending(p => p.Date).ThenByDescending(p => p.Id)
            .Select(p => new
            {
                p.Id,
                p.Date,
                p.BillNo,
                p.Description,
                p.Amount,
                Items = db.PurchaseItems.Where(i => i.PurchaseId == p.Id).Select(i => new { Name = i.Product!.Name, i.Quantity }).ToList(),
            }).ToListAsync();
        var payments = await db.SupplierPayments.Where(p => p.SupplierId == id)
            .OrderByDescending(p => p.Date).ThenByDescending(p => p.Id)
            .Select(p => new { p.Id, p.Date, p.Amount, p.Mode, p.Note }).ToListAsync();
        return Ok(new { s.Id, s.Name, s.Phone, s.City, Purchases = purchases, Payments = payments });
    }

    [HttpPost("{id:int}/purchases")]
    public async Task<IActionResult> AddPurchase(int id, PurchaseIn input)
    {
        if (!await db.Suppliers.AnyAsync(x => x.Id == id)) return NotFound("Supplier not found.");
        if (input.Amount <= 0) return BadRequest("Amount must be more than 0.");

        var lines = (input.Stock ?? new List<StockLine>()).GroupBy(l => l.ProductId)
            .Select(g => new StockLine(g.Key, g.Sum(l => l.Quantity))).ToList();
        var ids = lines.Select(l => l.ProductId).ToList();
        var products = await db.Products.Where(p => ids.Contains(p.Id)).ToDictionaryAsync(p => p.Id);

        var purchase = new Purchase
        {
            SupplierId = id,
            Date = input.Date ?? DateTime.Today,
            Amount = input.Amount,
            BillNo = input.BillNo?.Trim() ?? "",
            Description = input.Description?.Trim() ?? "",
        };
        db.Purchases.Add(purchase);
        foreach (var l in lines)
        {
            if (l.Quantity <= 0 || !products.TryGetValue(l.ProductId, out var product))
                return BadRequest("Check the stock lines.");
            product.Stock += l.Quantity; // stock goes up automatically
            db.PurchaseItems.Add(new PurchaseItem { Purchase = purchase, ProductId = l.ProductId, Quantity = l.Quantity });
        }
        await db.SaveChangesAsync();
        return Ok();
    }

    [HttpPost("{id:int}/payments")]
    public async Task<IActionResult> AddPayment(int id, PaymentIn input)
    {
        if (!await db.Suppliers.AnyAsync(x => x.Id == id)) return NotFound("Supplier not found.");
        if (input.Amount <= 0) return BadRequest("Amount must be more than 0.");
        db.SupplierPayments.Add(new SupplierPayment
        {
            SupplierId = id,
            Date = input.Date ?? DateTime.Today,
            Amount = input.Amount,
            Mode = input.Mode?.Trim() ?? "",
            Note = input.Note?.Trim() ?? "",
        });
        await db.SaveChangesAsync();
        return Ok();
    }

    [HttpDelete("purchases/{id:int}")]
    public async Task<IActionResult> DeletePurchase(int id)
    {
        var p = await db.Purchases.FindAsync(id);
        if (p is null) return NotFound();
        var items = await db.PurchaseItems.Include(i => i.Product).Where(i => i.PurchaseId == id).ToListAsync();
        foreach (var i in items) i.Product!.Stock = Math.Max(0, i.Product.Stock - i.Quantity); // undo the stock added
        db.PurchaseItems.RemoveRange(items);
        db.Purchases.Remove(p);
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("payments/{id:int}")]
    public async Task<IActionResult> DeletePayment(int id)
    {
        var p = await db.SupplierPayments.FindAsync(id);
        if (p is null) return NotFound();
        db.SupplierPayments.Remove(p);
        await db.SaveChangesAsync();
        return NoContent();
    }
}