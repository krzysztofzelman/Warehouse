# Warehouse

> **Current development version: [Angular + ASP.NET Core + EF Core 10](https://github.com/krzysztofzelman/Warehouse/tree/feature/ef-core-stock).**
> The `main` branch contains the earlier Blazor version. The instructions below apply to this historical version. See the [development branch](https://github.com/krzysztofzelman/Warehouse/tree/feature/ef-core-stock) for the current code, setup instructions and tests.

An educational warehouse management project combining C# practice with practical warehouse operations: items, batches and stock dispatch.

## Technology stack (historical version)

- C# and .NET 10, ASP.NET Core Web API
- Blazor
- SQLite (`Microsoft.Data.Sqlite`)
- Shared C# models in `WarehouseShared`

## Project structure

```
Warehouse/
├─ Warehouse.slnx          Solution with three projects
├─ data/warehouse.db       SQLite database shared by the API and web app
├─ docs/                   Technical notes
└─ src/
   ├─ WarehouseApi/        API, port 5109: api/Batch, api/items
   ├─ WarehouseWeb/        Blazor app, port 5008: / (items), /partie
   └─ WarehouseShared/     Shared models: Batch, Item, DispatchRequest
```

Both WarehouseApi and WarehouseWeb reference WarehouseShared.

## Getting started

In Visual Studio, open `Warehouse.slnx` and press **Ctrl+F5** to start the API and website. The web app is available at http://localhost:5008.

Alternatively, run the following in two separate terminals:

```powershell
cd src\WarehouseApi
dotnet run
```

```powershell
cd src\WarehouseWeb
dotnet run
```

## Scope

The API and Blazor web app share a local SQLite database. The console application is a separate project and is not included in this repository.

## Documentation

The `docs/` directory contains technical documentation, including the project map, file tree, batch glossary and VPS deployment notes.

This is a learning project developed incrementally, not a production-ready WMS.
