using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BillingApi.Controllers;

[ApiController]
[Route("api/bills")]
public class BillsController(AppDbContext db) : ControllerBase
{
    public record Line(int ProductId, int Quantity);
    public record NewBill(List<Line> Items, int? CustomerId, decimal? DiscountPercent, decimal? DiscountAmount);

    [HttpGet]
    public async Task<IActionResult> Recent()
    {
        var bills = await db.Invoices
            .OrderByDescending(i => i.Id).Take(5000)
            .Select(i => new
            {
                i.Id,
                i.Date,
                Customer = i.Customer!.Name,
                Code = i.Customer!.Code,
                Phone = i.Customer!.Phone,
                Items = i.Items.Sum(x => x.Quantity),
                i.Total,
            })
            .ToListAsync();
        return Ok(bills);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> One(int id)
    {
        var bill = await db.Invoices.Where(i => i.Id == id)
            .Select(i => new
            {
                i.Id,
                i.Date,
                i.Total,
                i.Discount,
                i.DiscountPercent,
                Subtotal = i.Items.Sum(x => x.Quantity * x.UnitPrice),
                Customer = i.Customer!.Name,
                CustomerCode = i.Customer!.Code,
                Phone = i.Customer!.Phone,
                Address = i.Customer!.Address,
                Items = i.Items.Select(x => new { Name = x.Product!.Name, Hsn = x.Product!.HsnCode, x.Quantity, x.UnitPrice, x.GstPercent }).ToList(),
            }).FirstOrDefaultAsync();
        return bill is null ? NotFound("Bill not found.") : Ok(bill);
    }

    [HttpPost]
    public async Task<IActionResult> Create(NewBill bill)
    {
        if (bill.Items is null || bill.Items.Count == 0) return BadRequest("Add at least one item.");

        var lines = bill.Items.GroupBy(l => l.ProductId)
            .Select(g => new Line(g.Key, g.Sum(l => l.Quantity))).ToList();
        var ids = lines.Select(l => l.ProductId).ToList();
        var products = await db.Products.Where(p => ids.Contains(p.Id)).ToDictionaryAsync(p => p.Id);

        var invoice = new Invoice { Date = DateTime.Now };
        decimal subtotal = 0;
        foreach (var l in lines)
        {
            if (l.Quantity <= 0) return BadRequest("Quantity must be at least 1.");
            if (!products.TryGetValue(l.ProductId, out var p)) return BadRequest("Product not found.");
            if (p.Stock < l.Quantity) return Conflict($"Only {p.Stock} of {p.Name} in stock.");

            p.Stock -= l.Quantity;
            invoice.Items.Add(new InvoiceItem
            {
                ProductId = p.Id,
                Quantity = l.Quantity,
                UnitPrice = p.Price,
                GstPercent = p.GstPercent,
            });
            subtotal += p.Price * l.Quantity;
        }

        // Discount: either a percentage or a rupee amount, never both
        if (bill.DiscountPercent < 0 || bill.DiscountAmount < 0) return BadRequest("Discount can't be negative.");
        if (bill.DiscountPercent > 0 && bill.DiscountAmount > 0)
            return BadRequest("Use either discount % or discount amount, not both.");
        decimal discount = 0, percent = 0;
        if (bill.DiscountPercent > 0)
        {
            if (bill.DiscountPercent > 100) return BadRequest("Discount % can't be more than 100.");
            percent = bill.DiscountPercent.Value;
            discount = Math.Round(subtotal * percent / 100, 2, MidpointRounding.AwayFromZero);
        }
        else if (bill.DiscountAmount > 0)
        {
            discount = bill.DiscountAmount.Value;
        }
        if (discount > subtotal) return BadRequest("Discount can't be more than the bill amount.");

        invoice.Discount = discount;
        invoice.DiscountPercent = percent;
        invoice.Total = subtotal - discount;

        Customer? customer;
        if (bill.CustomerId is int customerId)
        {
            customer = await db.Customers.FindAsync(customerId);
            if (customer is null) return BadRequest("Customer not found.");
        }
        else
        {
            customer = await db.Customers.FirstOrDefaultAsync(c => c.Name == CustomersController.WalkIn)
                ?? new Customer { Name = CustomersController.WalkIn };
        }
        invoice.Customer = customer;

        db.Invoices.Add(invoice);
        await db.SaveChangesAsync(); // bill and stock change are saved together
        return Ok(new { invoice.Id, invoice.Total });
    }
}