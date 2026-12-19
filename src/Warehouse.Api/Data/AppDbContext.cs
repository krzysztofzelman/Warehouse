using Microsoft.EntityFrameworkCore;
using Warehouse.Api.Models;

namespace Warehouse.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Item> Items => Set<Item>();
    public DbSet<Batch> Batches => Set<Batch>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        var items = model.Entity<Item>();
        items.Ignore(i => i.Quantity); // Input for initial stock only.
        items.HasIndex(i => i.Name).IsUnique();

        var batches = model.Entity<Batch>();
        batches.Ignore(b => b.Name);
        batches.Property(b => b.Date).IsRequired();
        batches.Property(b => b.Status).IsRequired();
        batches.HasOne<Item>().WithMany().HasForeignKey(b => b.ItemId)
            .OnDelete(DeleteBehavior.Restrict);
        batches.HasIndex(b => new { b.ItemId, b.Date, b.Id });
        batches.ToTable(t => t.HasCheckConstraint("CK_Quantity", "Quantity >= 0"));
    }
}
