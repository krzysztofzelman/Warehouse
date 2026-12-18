using Warehouse.Api.DTOs;
using Warehouse.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.Sqlite;

namespace Warehouse.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class BatchController : ControllerBase
{
    private readonly IConfiguration _configuration;

    public BatchController(IConfiguration config)
    {
        _configuration = config;
    }

    [HttpGet]
    public List<Batch> GetBatches()
    {
        List<Batch> lista = new List<Batch>();
        string connectionString = _configuration.GetConnectionString("WarehouseDb")!;

        using (SqliteConnection connection = new SqliteConnection(connectionString))
        {
            connection.Open();
            SqliteCommand command = connection.CreateCommand();
            command.CommandText = "SELECT Batches.Id, Batches.ItemId, Items.Name, Batches.Quantity," +
                " Batches.Price, Batches.Date, Batches.Status, Batches.BatchNumber FROM Batches JOIN Items" +
                " ON Batches.ItemId = Items.Id";
            SqliteDataReader reader = command.ExecuteReader();
            while (reader.Read())
            {
                lista.Add(new Batch
                {
                    Id = Convert.ToInt32(reader["Id"]),
                    ItemId = Convert.ToInt32(reader["ItemId"]),
                    Name = Convert.ToString(reader["Name"]) ?? "",
                    Quantity = Convert.ToInt32(reader["Quantity"]),
                    Price = Convert.ToDecimal(reader["Price"]),
                    Date = Convert.ToString(reader["Date"]),
                    Status = Convert.ToString(reader["Status"]),
                    BatchNumber = Convert.ToString(reader["BatchNumber"]) ?? ""
                });
            }
        }
        return lista;
    }
    [HttpPost]
    public void AddBatch(Batch batch)
    {
        string connectionString = _configuration.GetConnectionString("WarehouseDb")!;
        using (SqliteConnection connection = new SqliteConnection(connectionString))
        {
            connection.Open();
            SqliteCommand command = connection.CreateCommand();
            command.CommandText = "INSERT INTO Batches (ItemId, Quantity, Price, Date, Status, BatchNumber)" +
                " VALUES (@ItemId, @Quantity, @Price, @Date, @Status, @BatchNumber)";
            command.Parameters.AddWithValue("@ItemId", batch.ItemId);
            command.Parameters.AddWithValue("@Quantity", batch.Quantity);
            command.Parameters.AddWithValue("@Price", batch.Price);
            command.Parameters.AddWithValue("@Date", batch.Date);
            command.Parameters.AddWithValue("@Status", batch.Status);
            command.Parameters.AddWithValue("@BatchNumber", batch.BatchNumber);
            command.ExecuteNonQuery();
        }
    }
    [HttpPut("{id}")]
    public void UpdateBatch(int id, Batch batch)
    {
        string connectionString = _configuration.GetConnectionString("WarehouseDb")!;
        using (SqliteConnection connection = new SqliteConnection(connectionString))
        {
            connection.Open();
            SqliteCommand command = connection.CreateCommand();
            command.CommandText = "UPDATE Batches SET ItemId=@ItemId, Quantity=@Quantity, Price=@Price, Date=@Date, Status=@Status, BatchNumber=@BatchNumber WHERE Id=@Id";
            command.Parameters.AddWithValue("@Id", id);
            command.Parameters.AddWithValue("@ItemId", batch.ItemId);
            command.Parameters.AddWithValue("@Quantity", batch.Quantity);
            command.Parameters.AddWithValue("@Price", batch.Price);
            command.Parameters.AddWithValue("@Date", batch.Date);
            command.Parameters.AddWithValue("@Status", batch.Status);
            command.Parameters.AddWithValue("@BatchNumber", batch.BatchNumber);
            command.ExecuteNonQuery();
        }
    }
    [HttpDelete("{id}")]
    public void DeleteBatch(int id)
    {
        string connectionString = _configuration.GetConnectionString("WarehouseDb")!;
        using (SqliteConnection connection = new SqliteConnection(connectionString))
        {
            connection.Open();
            SqliteCommand command = connection.CreateCommand();
            command.CommandText = "DELETE FROM Batches WHERE Id=@Id";
            command.Parameters.AddWithValue("@Id", id);
            command.ExecuteNonQuery();
        }
    }
    [HttpPost("wydanie")]
    public IActionResult Wydanie(DispatchRequest request)
    {
        string connectionString = _configuration.GetConnectionString("WarehouseDb")!;

        // 1. read the item batches (oldest first)
        List<int> batchIds = new List<int>();
        List<int> batchSizes = new List<int>();
        using (SqliteConnection connection = new SqliteConnection(connectionString))
        {
            connection.Open();
            SqliteCommand command = connection.CreateCommand();
            command.CommandText = "SELECT Id, Quantity FROM Batches WHERE ItemId = @itemId AND Quantity > 0 ORDER BY Id ASC";
            command.Parameters.AddWithValue("@itemId", request.ItemId);
            SqliteDataReader reader = command.ExecuteReader();
            while (reader.Read())
            {
                batchIds.Add(Convert.ToInt32(reader["Id"]));
                batchSizes.Add(Convert.ToInt32(reader["Quantity"]));
            }
        }

        // 2. check there is enough stock at all
        int total = 0;
        foreach (int size in batchSizes) total += size;
        if (total < request.Quantity)
            return BadRequest("Not enough stock in the warehouse");

        // 3. issue from the oldest batches (FIFO)
        int remaining = request.Quantity;
        using (SqliteConnection connection = new SqliteConnection(connectionString))
        {
            connection.Open();
            for (int i = 0; i < batchIds.Count && remaining > 0; i++)
            {
                if (batchSizes[i] <= remaining)
                {
                    SqliteCommand command = connection.CreateCommand();
                    command.CommandText = "UPDATE Batches SET Quantity = 0, Status = 'Issued' WHERE Id = @batchId";
                    command.Parameters.AddWithValue("@batchId", batchIds[i]);
                    command.ExecuteNonQuery();
                    remaining -= batchSizes[i];
                }
                else
                {

                    SqliteCommand command = connection.CreateCommand();
                    command.CommandText = "UPDATE Batches SET Quantity = Quantity - @take WHERE Id = @batchId";
                    command.Parameters.AddWithValue("@take", remaining);
                    command.Parameters.AddWithValue("@batchId", batchIds[i]);
                    command.ExecuteNonQuery();
                    remaining = 0;
                }
            }
        }

        // 4. decrease the item quantity
        using (SqliteConnection connection = new SqliteConnection(connectionString))
        {
            connection.Open();
            SqliteCommand command = connection.CreateCommand();
            command.CommandText = "UPDATE Items SET Quantity = Quantity - @quantity WHERE Id = @itemId";
            command.Parameters.AddWithValue("@quantity", request.Quantity);
            command.Parameters.AddWithValue("@itemId", request.ItemId);
            command.ExecuteNonQuery();
        }

        return Ok("Wydano towar");
    }
}