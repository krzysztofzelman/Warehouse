using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Warehouse.Api.Data;

var builder = WebApplication.CreateBuilder(new WebApplicationOptions
{
    Args = args,
    ContentRootPath = AppContext.BaseDirectory
});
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
if (Path.GetFileName(database.DataSource).Equals("warehouse.db", StringComparison.OrdinalIgnoreCase))
    throw new InvalidOperationException("Use a separate EF database. Legacy warehouse.db is protected.");
database.ForeignKeys = true;
var demo = builder.Environment.IsDevelopment() && Path.GetFileName(database.DataSource) == "warehouse-demo.db";
database.Mode = demo ? SqliteOpenMode.ReadWriteCreate : SqliteOpenMode.ReadWrite;
builder.Services.AddDbContext<AppDbContext>(o => o.UseSqlite(database.ToString()));
builder.Services.AddControllers();
builder.Services.AddOpenApi();

var app = builder.Build();
if (app.Environment.IsDevelopment()) app.MapOpenApi();
if (demo)
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    var firstRun = !db.Database.GetAppliedMigrations().Any();
    db.Database.Migrate();
    if (firstRun) DemoData.Initialize(db);
}
app.MapControllers();
app.Run();
