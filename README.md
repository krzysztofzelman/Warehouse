# Warehouse

> **Aktualnie rozwijana wersja: [Angular + ASP.NET Core + EF Core 10](https://github.com/krzysztofzelman/Warehouse/tree/feature/ef-core-stock).**
> Gałąź `main` zawiera wcześniejszą wersję z Blazor. Instrukcje poniżej dotyczą tej historycznej wersji; aktualny kod, instrukcje uruchomienia i testy znajdziesz na gałęzi [`feature/ef-core-stock`](https://github.com/krzysztofzelman/Warehouse/tree/feature/ef-core-stock).

Projekt edukacyjny systemu magazynowego z ASP.NET Core Web API, Blazor i SQLite. Łączy naukę C# z praktycznymi zagadnieniami magazynowymi: artykułami, partiami i wydawaniem towaru.

## Technologie

- C# i .NET 10, ASP.NET Core Web API
- Blazor
- SQLite (`Microsoft.Data.Sqlite`)
- Wspólne modele C# w projekcie `WarehouseShared`

## Układ folderów

```
Warehouse\
├─ Warehouse.slnx          rozwiązanie z trzema projektami (start w Visual Studio)
├─ data\warehouse.db       baza SQLite — wspólna dla API i strony
├─ docs\                 notatki z nauki (dni 3–6, mapa projektu, drzewo plików)
└─ src\
   ├─ WarehouseApi\        API, port 5109: api/Batch, api/items
   ├─ WarehouseWeb\        strona Blazor, port 5008: / (artykuły), /partie
   └─ WarehouseShared\     wspólne modele: Batch, Item, DispatchRequest
```

Zależności: `WarehouseApi` i `WarehouseWeb` korzystają z `WarehouseShared`.

## Jak uruchomić

W Visual Studio: otwórz `Warehouse.slnx` i wciśnij **Ctrl+F5** (startuje API + stronę).
Strona: `http://localhost:5008`.

Z terminala (dwa okna):

```
cd src\WarehouseApi
dotnet run
```

```
cd src\WarehouseWeb
dotnet run
```

## Zakres projektu

API i strona Blazor korzystają z lokalnej bazy SQLite. Aplikacja konsolowa jest odrębnym projektem i nie jest częścią tego repozytorium.

## Dokumentacja

W `docs/` znajdują się materiały techniczne, m.in. mapa projektu, drzewo plików, słowniczek partii oraz notatki dotyczące wdrożenia na VPS.

Projekt służy do nauki i jest rozwijany etapami. Nie jest gotowym produkcyjnym systemem WMS.
