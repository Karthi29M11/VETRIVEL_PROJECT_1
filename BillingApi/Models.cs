using Microsoft.EntityFrameworkCore;

namespace BillingApi;

[Index(nameof(Barcode), IsUnique = true)]
public class Product
{
    public int Id { get; set; }
    public string Barcode { get; set; } = "";
    public string Name { get; set; } = "";
    public string HsnCode { get; set; } = "";
    public decimal GstPercent { get; set; }
    public decimal PurchasePrice { get; set; } // what we pay the supplier
    public decimal Price { get; set; }         // selling price
    public int Stock { get; set; }
}

public class Customer
{
    public int Id { get; set; }
    public string Code { get; set; } = "";   // unique customer ID, for example VSC00001
    public string Name { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Address { get; set; } = "";
}

public class Invoice
{
    public int Id { get; set; }
    public DateTime Date { get; set; } = DateTime.UtcNow;
    public int CustomerId { get; set; }
    public Customer? Customer { get; set; }
    public List<InvoiceItem> Items { get; set; } = new();
    public decimal Discount { get; set; }        // discount in rupees
    public decimal DiscountPercent { get; set; } // 0 when a rupee amount was used
    public decimal Total { get; set; }           // amount after discount
}

public class InvoiceItem
{
    public int Id { get; set; }
    public int InvoiceId { get; set; }
    public int ProductId { get; set; }
    public Product? Product { get; set; }
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }   // price at time of sale
    public decimal GstPercent { get; set; }  // GST at time of sale
}

public class Supplier
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Phone { get; set; } = "";
    public string City { get; set; } = "";
}

public class Purchase
{
    public int Id { get; set; }
    public int SupplierId { get; set; }
    public Supplier? Supplier { get; set; }
    public DateTime Date { get; set; }
    public string BillNo { get; set; } = "";
    public string Description { get; set; } = "";
    public decimal Amount { get; set; }
}

public class PurchaseItem
{
    public int Id { get; set; }
    public int PurchaseId { get; set; }
    public Purchase? Purchase { get; set; }
    public int ProductId { get; set; }
    public Product? Product { get; set; }
    public int Quantity { get; set; }
}

public class SupplierPayment
{
    public int Id { get; set; }
    public int SupplierId { get; set; }
    public Supplier? Supplier { get; set; }
    public DateTime Date { get; set; }
    public decimal Amount { get; set; }
    public string Mode { get; set; } = "";
    public string Note { get; set; } = "";
}

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Invoice> Invoices => Set<Invoice>();
    public DbSet<Supplier> Suppliers => Set<Supplier>();
    public DbSet<Purchase> Purchases => Set<Purchase>();
    public DbSet<PurchaseItem> PurchaseItems => Set<PurchaseItem>();
    public DbSet<SupplierPayment> SupplierPayments => Set<SupplierPayment>();

    protected override void ConfigureConventions(ModelConfigurationBuilder b)
        => b.Properties<decimal>().HavePrecision(18, 2);
}