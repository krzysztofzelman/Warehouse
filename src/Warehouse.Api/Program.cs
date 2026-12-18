using Microsoft.Data.Sqlite;
var builder = WebApplication.CreateBuilder(new WebApplicationOptions
{
    Args = args,
    ContentRootPath = AppContext.BaseDirectory
});

// Ścieżka względna jest liczona od katalogu rozwiązania, niezależnie od cwd.
var database = new SqliteConnectionStringBuilder(builder.Configuration.GetConnectionString("WarehouseDb")
    ?? throw new InvalidOperationException("Missing WarehouseDb."));
if (!Path.IsPathFullyQualified(database.DataSource))
{
    var root = new DirectoryInfo(AppContext.BaseDirectory);
    while (root != null && !File.Exists(Path.Combine(root.FullName, "Warehouse.slnx")))
        root = root.Parent;

    if (root == null)
        throw new InvalidOperationException("Set an absolute WarehouseDb path for deployment.");

    database.DataSource = Path.GetFullPath(database.DataSource, root.FullName);
}
database.Mode = SqliteOpenMode.ReadWrite;
builder.Configuration["ConnectionStrings:WarehouseDb"] = database.ToString();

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



app.UseAuthorization();

app.MapControllers();

string cs = database.ToString();
using (SqliteConnection connection = new SqliteConnection(cs))
{
    connection.Open();
    SqliteCommand command = connection.CreateCommand();
    command.CommandText = "CREATE TABLE IF NOT EXISTS Batches (Id INTEGER PRIMARY KEY AUTOINCREMENT, ItemId INTEGER, Quantity INTEGER, Price REAL, Date TEXT, Status TEXT, BatchNumber TEXT)";
    command.ExecuteNonQuery();
}

app.Run();
