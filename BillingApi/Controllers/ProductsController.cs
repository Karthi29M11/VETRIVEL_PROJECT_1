using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BillingApi.Controllers;

[ApiController]
[Route("api/products")]
public class ProductsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<List<Product>> GetAll() =>
        await db.Products.OrderBy(p => p.Name).ToListAsync();

    [HttpPost]
    public async Task<IActionResult> Add(Product product)
    {
        product.Id = 0;
        return await Save(product);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Edit(int id, Product product)
    {
        if (!await db.Products.AnyAsync(p => p.Id == id)) return NotFound("Product not found.");
        product.Id = id;
        return await Save(product);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var product = await db.Products.FindAsync(id);
        if (product is null) return NotFound("Product not found.");
        if (await db.Set<InvoiceItem>().AnyAsync(i => i.ProductId == id) || await db.PurchaseItems.AnyAsync(i => i.ProductId == id))
            return Conflict("This product is on a bill or a purchase, so it can't be deleted.");
        db.Products.Remove(product);
        await db.SaveChangesAsync();
        return NoContent();
    }

    private async Task<IActionResult> Save(Product p)
    {
        p.Barcode = p.Barcode.Trim();
        p.Name = p.Name.Trim();
        if (p.Barcode == "" || p.Name == "") return BadRequest("Barcode and name are required.");
        if (p.Price < 0 || p.PurchasePrice < 0 || p.Stock < 0 || p.GstPercent < 0) return BadRequest("Numbers can't be negative.");
        if (await db.Products.AnyAsync(x => x.Barcode == p.Barcode && x.Id != p.Id))
            return Conflict("This barcode is already used.");
        db.Products.Update(p); // adds when Id is 0
        await db.SaveChangesAsync();
        return Ok(p);
    }
}