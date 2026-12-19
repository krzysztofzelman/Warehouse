using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Warehouse.Api.Data;
using Warehouse.Api.Models;

namespace Warehouse.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ItemsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public IActionResult GetItems() => Ok(db.Items.OrderBy(i => i.Name).Select(i => new
    {
        i.Id, i.Name, i.Price,
        Quantity = db.Batches.Where(b => b.ItemId == i.Id).Sum(b => (long)b.Quantity)
    }).ToList());

    private static bool Valid(Item item) => !string.IsNullOrWhiteSpace(item.Name)
        && item.Quantity >= 0 && item.Price >= 0 && decimal.Round(item.Price, 2) == item.Price;

    [HttpPost]
    public IActionResult AddItem(Item input)
    {
        if (!Valid(input)) return BadRequest("Invalid product.");
        using var transaction = db.Database.BeginTransaction();
        var name = input.Name.Trim();
        var item = db.Items.SingleOrDefault(i => i.Name == name);
        if (item == null)
        {
            item = new Item { Name = name, Price = input.Price };
            db.Items.Add(item);
            db.SaveChanges();
        }
        if (input.Quantity > 0)
        {
            db.Batches.Add(new Batch {
                ItemId = item.Id, BatchNumber = $"IN-{Guid.NewGuid():N}",
                Quantity = input.Quantity, Price = item.Price, Status = "Received",
                Date = DateTime.UtcNow.ToString("yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture)
            });
            db.SaveChanges();
        }
        transaction.Commit();
        return NoContent();
    }

    [HttpPut("{id}")]
    public IActionResult UpdateItem(int id, Item input)
    {
        if (!Valid(input)) return BadRequest("Invalid product.");
        using var transaction = db.Database.BeginTransaction();
        var item = db.Items.Find(id);
        if (item == null) return NotFound();
        if (db.Batches.Where(b => b.ItemId == id).Sum(b => (long)b.Quantity) != input.Quantity)
            return Conflict("Edit stock through batches.");
        var name = input.Name.Trim();
        if (db.Items.Any(i => i.Id != id && i.Name == name)) return Conflict("Duplicate name.");
        item.Name = name;
        item.Price = input.Price;
        db.SaveChanges();
        transaction.Commit();
        return NoContent();
    }

    [HttpDelete("{id}")]
    public IActionResult DeleteItem(int id)
    {
        using var transaction = db.Database.BeginTransaction();
        var item = db.Items.Find(id);
        if (item == null) return NotFound();
        if (db.Batches.Any(b => b.ItemId == id)) return Conflict("Product still has batches.");
        db.Items.Remove(item);
        db.SaveChanges();
        transaction.Commit();
        return NoContent();
    }
}
