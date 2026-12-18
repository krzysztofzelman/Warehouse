using Warehouse.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.Sqlite;

namespace Warehouse.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ItemsController : ControllerBase
{
    private readonly IConfiguration _config;

    public ItemsController(IConfiguration config)
    {
        _config = config;
    }

    [HttpGet]
    public List<Item> GetItems() // GET: api/items
    {
        List<Item> items = new List<Item>();
        string connectionString = _config.GetConnectionString("WarehouseDb")
            ?? throw new InvalidOperationException("Missing connection string.");

        using (SqliteConnection connection = new SqliteConnection(connectionString))
        {
            connection.Open();
            SqliteCommand command = connection.CreateCommand();
            command.CommandText = "SELECT Id, Name, Quantity, Price FROM Items ORDER BY Name";
            SqliteDataReader reader = command.ExecuteReader();
            while (reader.Read())
            {
                items.Add(new Item
                {
                    Id = Convert.ToInt32(reader["Id"]),
                    Name = Convert.ToString(reader["Name"]) ?? "",
                    Quantity = Convert.ToInt32(reader["Quantity"]),
                    Price = Convert.ToDecimal(reader["Price"])
                });
            }
        }
        return items;
    }
    [HttpPost]
    public void AddItem(Item nowy) // POST: api/items
    {
        string connectionString = _config.GetConnectionString("WarehouseDb")?? "";
        using (SqliteConnection connection = new SqliteConnection(connectionString))
        {
            connection.Open();
            SqliteCommand command = connection.CreateCommand();
            command.CommandText = "INSERT INTO Items (Name, Quantity, Price) VALUES (@Name, @Quantity, @Price)";
            command.Parameters.AddWithValue("@Name", nowy.Name);
            command.Parameters.AddWithValue("@Quantity", nowy.Quantity);
            command.Parameters.AddWithValue("@Price", nowy.Price);
            command.ExecuteNonQuery();
        }
    }

    [HttpPut("{id}")]
    public void UpdateItem(int id, Item nowy) // PUT: api/items/5
    {
        string connectionString = _config.GetConnectionString("WarehouseDb")?? "";

        using (SqliteConnection connection = new SqliteConnection(connectionString))
        {
            connection.Open();
            SqliteCommand command = connection.CreateCommand();
            command.CommandText = "UPDATE Items SET Name =@Name, Quantity = @Quantity, Price = @Price WHERE Id = @Id";
            command.Parameters.AddWithValue("@Id", id);
            command.Parameters.AddWithValue("@Name", nowy.Name);
            command.Parameters.AddWithValue("@Quantity", nowy.Quantity);
            command.Parameters.AddWithValue("@Price", nowy.Price);
            command.ExecuteNonQuery();
        }
    }

    [HttpDelete("{id}")]
    public void DeleteItem(int id)
    {
        string connectionString = _config.GetConnectionString("WarehouseDb")?? "";
        using (SqliteConnection connection = new SqliteConnection(connectionString))
        {
            connection.Open();
            SqliteCommand command = connection.CreateCommand();
            command.CommandText = "DELETE FROM Items WHERE Id = @Id";
            command.Parameters.AddWithValue("@Id", id);
            command.ExecuteNonQuery();
        }
    }
}
