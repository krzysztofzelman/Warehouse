# Warehouse

A learning project focused on C# and SQL. The Angular frontend retrieves data over HTTP from two ASP.NET Core controllers. EF Core 10 handles SQLite data access.

## Getting started in Visual Studio Community 2026

1. Install .NET 10, the ASP.NET and JavaScript tooling in Visual Studio, Node.js and npm. Tested versions: SDK 11.0.101 with runtime 10.0.16, Node 26.13.1 and npm 11.20.0.
2. The http profile starts in Development mode. On its first run, the application creates data/warehouse-demo.db, applies migrations and adds 9 sample products in 10 batches. The original warehouse.db file remains separate.
3. Open `Warehouse.slnx`, wait for package restoration and select **Warehouse - API + Angular** next to the green arrow. The profile is defined in `Warehouse.slnLaunch`. If the IDE does not select the profile, configure both startup projects with the Start action. The targets are **http** and **Angular + Browser**.
4. Press **F5**. The esproj builds the SPA and runs npm ci if the CLI is missing. Node serves the output on port 4201 and opens the default browser after both lists have been retrieved successfully from the API on port 5109. The startup URL is http://127.0.0.1:4201/dashboard.
5. Set a breakpoint inside GetItems in ItemsController.cs and refresh the application. F5 resumes debugging; **Shift+F5** stops both processes. Angular changes in this mode require a rebuild.

## Running in PowerShell 5.1

In the first terminal, from the solution directory, run:

```powershell
dotnet run --project src/Warehouse.Api --launch-profile http
```

In the second terminal, start the development server with live reload at http://localhost:4201:

```powershell
Set-Location src/Warehouse.Angular
npm.cmd ci
npm.cmd start
```

Both modes proxy /api to http://127.0.0.1:5109. Do not run them simultaneously. Vite warns about paths containing #. If HMR causes issues, use F5 instead.

## Where to find the code

- `src/Warehouse.Api/Program.cs` resolves the path from appsettings.json relative to the Warehouse.slnx directory. Outside the local demo, use an absolute path in ConnectionStrings__WarehouseDb and prepare the database using migrations beforehand.
- `Controllers/ItemsController.cs` handles /api/items and `Controllers/BatchController.cs` handles /api/Batch. GET returns a list, POST adds records, and PUT and DELETE accept /{id}. Item and Batch are in Models; DispatchRequest is in DTOs.
- `src/Warehouse.Angular/src/app` contains the layout and routing in app.*, state and models in core, icons in shared and views in features. Styles are in src/styles.scss. Language and theme preferences are stored in localStorage.
- The dashboard totals item quantities and values. The batch counter includes only records returned by the API. The /products and /batches views provide forms and tables. Adding a product with an identical name increases its quantity while retaining the existing price.
- POST /api/Batch/wydanie accepts JSON `{"itemId":1,"quantity":2}`. The controller selects positive-quantity batches ordered by receipt date and then ascending Id. The response is text. The form shows the total units available in batches.
- Historical notes in docs, including deployment instructions, may refer to the previous implementation. WarehouseConsole remains a separate project with its own database.

## Tests

Run from the root directory after installing npm dependencies. On a machine without Chromium for Playwright, run `npx.cmd playwright install chromium` from the Angular directory.

```powershell
dotnet restore Warehouse.slnx
dotnet build Warehouse.slnx --no-restore
Set-Location src/Warehouse.Angular
npm.cmd test -- --watch=false
npm.cmd run test:e2e
```

Building the solution also builds the production frontend. To build the frontend alone, use `npm.cmd run build`. The E2E test runs the compiled Debug API and SPA on separate ports. It creates a separate test-results/UUID/warehouse-demo.db file and retains it for inspection. The test stops its own processes in finally. The repository does not contain a .NET test project.

## Stock management rules

A product's quantity is the sum of its batch quantities. Posting a product with a positive quantity creates a batch with the current UTC date. When editing a product, supply its current stock level; make quantity changes through batches. The API rejects deleting a product that still has batches. Deleting a batch decreases stock by the full batch quantity. FIFO dispatch runs in a single transaction.

The demo data includes 157 units valued at PLN 25,350 at catalogue prices. Lawn mowers have two batches of 4 and 3 units. This dataset is for practice. No original data was imported.

This is a local learning project. Before exposing it on a VPS, restrict access to the API and website, configure persistent database storage and prepare backups. The application does not require authentication.
