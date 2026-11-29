using Microsoft.Data.Sqlite;
var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services.AddControllers();
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();

string cs = builder.Configuration.GetConnectionString("WarehouseDb");
using (SqliteConnection connection = new SqliteConnection(cs))
{
    connection.Open();
    SqliteCommand command = connection.CreateCommand();
    command.CommandText = "CREATE TABLE IF NOT EXISTS Batches (Id INTEGER PRIMARY KEY AUTOINCREMENT, ItemId INTEGER, Quantity INTEGER, Price REAL, Date TEXT, Status TEXT, BatchNumber TEXT)";
    command.ExecuteNonQuery();
}

app.Run();
