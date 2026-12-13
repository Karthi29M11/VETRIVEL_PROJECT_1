using System.Globalization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BillingApi.Controllers;

[ApiController]
[Route("api/reports")]
public class ReportsController(AppDbContext db) : ControllerBase
{
    // GST inside a bill, reduced in proportion to any discount given on that bill
    private static decimal GstOf(decimal rawGst, decimal subtotal, decimal total) =>
        subtotal > 0 ? rawGst * total / subtotal : rawGst;

    [HttpGet]
    public async Task<IActionResult> Get(DateTime? from, DateTime? to)
    {
        var today = DateTime.Today;
        var start = (from ?? new DateTime(today.Year, today.Month, 1)).Date;
        var end = (to ?? today).Date.AddDays(1);

        var invoices = db.Invoices.Where(i => i.Date >= start && i.Date < end);
        var lines = db.Set<InvoiceItem>().Where(x => invoices.Any(i => i.Id == x.InvoiceId));

        var sales = await invoices.SumAsync(i => (decimal?)i.Total) ?? 0;
        var bills = await invoices.CountAsync();

        var perBill = await invoices.Select(i => new
        {
            i.Total,
            Subtotal = i.Items.Sum(x => x.Quantity * x.UnitPrice),
            Raw = i.Items.Sum(x => x.Quantity * x.UnitPrice * x.GstPercent / (100 + x.GstPercent)),
        }).ToListAsync();
        var gst = perBill.Sum(b => GstOf(b.Raw, b.Subtotal, b.Total));

        var daily = await invoices.GroupBy(i => i.Date.Date)
            .Select(g => new { Day = g.Key, Bills = g.Count(), Total = g.Sum(i => i.Total) })
            .OrderByDescending(x => x.Day).ToListAsync();

        var top = await lines.GroupBy(x => x.Product!.Name)
            .Select(g => new { Name = g.Key, Qty = g.Sum(x => x.Quantity), Amount = g.Sum(x => x.Quantity * x.UnitPrice) })
            .OrderByDescending(x => x.Amount).Take(10).ToListAsync();

        var low = await db.Products.Where(p => p.Stock <= 5).OrderBy(p => p.Stock).ThenBy(p => p.Name).Take(50)
            .Select(p => new { p.Name, p.Barcode, p.Stock }).ToListAsync();

        var purchased = await db.Purchases.SumAsync(p => (decimal?)p.Amount) ?? 0;
        var paid = await db.SupplierPayments.SumAsync(p => (decimal?)p.Amount) ?? 0;

        return Ok(new { sales, bills, gst, supplierBalance = purchased - paid, daily, top, lowStock = low });
    }

    // Everything bought and sold in one month, for the audit PDF
    [HttpGet("monthly")]
    public async Task<IActionResult> Monthly(string? month)
    {
        var start = DateTime.TryParseExact(month, "yyyy-MM", CultureInfo.InvariantCulture, DateTimeStyles.None, out var m)
            ? m : new DateTime(DateTime.Today.Year, DateTime.Today.Month, 1);
        var end = start.AddMonths(1);

        var rows = await db.Invoices.Where(i => i.Date >= start && i.Date < end).OrderBy(i => i.Id)
            .Select(i => new
            {
                i.Id,
                i.Date,
                Customer = i.Customer!.Name,
                i.Discount,
                i.Total,
                Subtotal = i.Items.Sum(x => x.Quantity * x.UnitPrice),
                Raw = i.Items.Sum(x => x.Quantity * x.UnitPrice * x.GstPercent / (100 + x.GstPercent)),
            }).ToListAsync();
        var sales = rows.Select(b => new
        {
            b.Id,
            b.Date,
            b.Customer,
            b.Subtotal,
            b.Discount,
            b.Total,
            Gst = Math.Round(GstOf(b.Raw, b.Subtotal, b.Total), 2),
        }).ToList();

        var purchases = await db.Purchases.Where(p => p.Date >= start && p.Date < end)
            .OrderBy(p => p.Date).ThenBy(p => p.Id)
            .Select(p => new { p.Date, Supplier = p.Supplier!.Name, p.BillNo, p.Description, p.Amount }).ToListAsync();

        var paidToSuppliers = await db.SupplierPayments.Where(p => p.Date >= start && p.Date < end)
            .SumAsync(p => (decimal?)p.Amount) ?? 0;
        var stockValue = await db.Products.SumAsync(p => (decimal?)(p.Stock * p.PurchasePrice)) ?? 0;

        var salesTotal = sales.Sum(s => s.Total);
        var gstTotal = sales.Sum(s => s.Gst);
        return Ok(new
        {
            month = start.ToString("MMMM yyyy", CultureInfo.InvariantCulture),
            sales,
            purchases,
            totals = new
            {
                salesTotal,
                discountTotal = sales.Sum(s => s.Discount),
                gstTotal,
                salesExGst = salesTotal - gstTotal,
                purchaseTotal = purchases.Sum(p => p.Amount),
                paidToSuppliers,
                stockValue,
            },
        });
    }
}