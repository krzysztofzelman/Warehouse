using Warehouse.Api.Models;

namespace Warehouse.Api.Data;

internal static class DemoData
{
    public static void Initialize(AppDbContext db)
    {
        if (db.Items.Any()) return;
        (string Name, int Quantity, decimal Price)[] products =
        [
            ("Kosiarka", 7, 540), ("Kosa spalinowa", 5, 1500),
            ("Glebogryzarka", 3, 830), ("Piła łańcuchowa", 4, 780),
            ("Wąż ogrodowy", 20, 45), ("Taczka", 9, 320),
            ("Sekator", 45, 35), ("Łopata", 49, 45), ("Grabie", 15, 60)
        ];
        using var transaction = db.Database.BeginTransaction();
        foreach (var product in products)
        {
            var item = new Item { Name = product.Name, Price = product.Price };
            db.Items.Add(item);
            db.SaveChanges();
            int[] sizes = product.Name == "Kosiarka" ? [4, 3] : [product.Quantity];
            for (var n = 0; n < sizes.Length; n++)
                db.Batches.Add(new Batch {
                    ItemId = item.Id, BatchNumber = $"DEMO-{item.Id}-{n+1}",
                    Quantity = sizes[n], Price = item.Price, Date = $"2026-12-0{n+1}", Status = "Received"
                });
        }
        db.SaveChanges();
        transaction.Commit();
    }
}
