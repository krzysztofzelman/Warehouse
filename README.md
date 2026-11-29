# Warehouse

Projekt nauki C#: API + strona Blazor na **wspólnej bazie** `data/warehouse.db`.
Konsola jest teraz **osobnym projektem** — `D:\Dane\Projekty\Nauka C#\WarehouseConsole\` — i ma własną bazę.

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

## Konsola

Osobny projekt: `D:\Dane\Projekty\Nauka C#\WarehouseConsole\` (rozwiązanie `WarehouseConsole.slnx`).

```
cd ..\WarehouseConsole
dotnet run
```

Konsola czyta **własną** bazę `WarehouseConsole\data\warehouse.db` — dane z konsoli nie pojawiają się na stronie `/batches` i odwrotnie.

## Notatki z nauki

W `docs\` leżą `mapa-projektu.md`, `drzewo-plikow.md`, `slowniczek-batches.md` i `wdrozenie-vps.md`.
Notatki z nauki (`nauka-dzien-*.md`, `rozmowa-2026-08-09.md`) są **poza repo** — od 2026-11-29 leżą
w folderze `Notatki\Warehouse\` obok repo.

**`docs\wdrozenie-vps.md`** — mapa wdrożenia na serwer (stan 2026-11-17): cztery rzeczy,
które blokują kontenery, co już czeka na VPS (domena, cert, porty), kolejność dwóch sesji
i pułapki (WebSockety Blazora, wolumen na bazę, `*.db` w `.gitignore`).
