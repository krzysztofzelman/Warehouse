using System.Globalization;
using Microsoft.AspNetCore.Mvc;
using Warehouse.Api.Data;
using Warehouse.Api.DTOs;
using Warehouse.Api.Models;

namespace Warehouse.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class BatchController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public IActionResult GetBatches() => Ok((
        from b in db.Batches
        join i in db.Items on b.ItemId equals i.Id
        orderby b.Id
        select new { b.Id, b.ItemId, i.Name, b.Quantity, b.Price, b.Date, b.Status, b.BatchNumber }
    ).ToList());

    [HttpPost]
    public IActionResult AddBatch(Batch input) => SaveBatch(null, input);

    [HttpPut("{id}")]
    public IActionResult UpdateBatch(int id, Batch input) => SaveBatch(id, input);

    private IActionResult SaveBatch(int? id, Batch input)
    {
        if (input.Quantity < 0 || input.Price < 0 || decimal.Round(input.Price, 2) != input.Price
            || string.IsNullOrWhiteSpace(input.BatchNumber) || string.IsNullOrWhiteSpace(input.Status)
            || !DateOnly.TryParseExact(input.Date, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out _))
            return BadRequest("Invalid batch.");

        using var transaction = db.Database.BeginTransaction();
        if (!db.Items.Any(i => i.Id == input.ItemId)) return BadRequest("Unknown product.");
        var batch = id.HasValue ? db.Batches.Find(id.Value) : new Batch();
        if (batch == null) return NotFound();
        if (!id.HasValue) db.Batches.Add(batch);
        batch.ItemId = input.ItemId;
        batch.BatchNumber = input.BatchNumber.Trim();
        batch.Quantity = input.Quantity;
        batch.Price = input.Price;
        batch.Date = input.Date;
        batch.Status = input.Status.Trim();
        db.SaveChanges();
        transaction.Commit();
        return NoContent();
    }

    [HttpDelete("{id}")]
    public IActionResult DeleteBatch(int id)
    {
        var batch = db.Batches.Find(id);
        if (batch == null) return NotFound();
        db.Batches.Remove(batch);
        db.SaveChanges();
        return NoContent();
    }

    [HttpPost("wydanie")]
    public IActionResult Dispatch(DispatchRequest request)
    {
        if (request.Quantity <= 0) return BadRequest("Quantity must be positive.");
        using var transaction = db.Database.BeginTransaction();
        if (!db.Items.Any(i => i.Id == request.ItemId)) return NotFound();
        var batches = db.Batches.Where(b => b.ItemId == request.ItemId && b.Quantity > 0)
            .OrderBy(b => b.Date).ThenBy(b => b.Id).ToList();
        if (batches.Sum(b => (long)b.Quantity) < request.Quantity)
            return BadRequest("Not enough stock in the warehouse");

        var remaining = request.Quantity;
        foreach (var batch in batches)
        {
            var take = Math.Min(remaining, batch.Quantity);
            batch.Quantity -= take;
            remaining -= take;
            if (batch.Quantity == 0) batch.Status = "Issued";
            if (remaining == 0) break;
        }
        db.SaveChanges();
        transaction.Commit();
        return Ok("Wydano towar");
    }
}
