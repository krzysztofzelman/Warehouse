# DRZEWO PLIKÓW — co gdzie leży i co robi

> ⚠️ **2026-11-16 — konsola odłączona:** `Warehouse.Console` ma teraz własny folder
> `D:\Dane\Projekty\Nauka C#\WarehouseConsole\`, własne rozwiązanie `WarehouseConsole.slnx`
> i **własną, osobną bazę** `data\warehouse.db`. Opis „jeden folder, jedno repo” poniżej
> dotyczy już tylko API + strony + `WarehouseShared`; zdania o wspólnej bazie z konsolą
> są historią.

> Ściąga do notatek `mapa-projektu.md`. Tu patrzysz, GDZIE co jest; tam — JAK to działa (piosenki).

## ⚠️ AKTUALNY UKŁAD (od 2026-11-16 — jeden folder, jedno repo)

Cały projekt leży w `D:\Dane\Projekty\Nauka C#\Warehouse\` i jest **jednym repo git**:
https://github.com/krzysztofzelman/Warehouse

Wcześniej były CZTERY osobne foldery/repo (`Magazyn`, `WarehouseApi`, `WarehouseWeb`, `WarehouseShared`)
plus folder `MagazynBaza` z bazą. Ten układ jest **nieaktualny** — historia dni 1–29 niżej
zostaje tylko jako zapis, jak wtedy wyglądało.

```
Warehouse/
├── Warehouse.slnx     ← rozwiązanie: TO otwierasz w Visual Studio (Ctrl+F5 startuje API + stronę)
├── README.md        ← mapa projektu + jak uruchomić
├── .gitignore       ← bin/ obj/ .vs/ *.user *.db — baza NIE idzie do repo
├── data/
│   └── warehouse.db   ← BAZA (jeden plik na wszystko: konsola, API, strona)
└── src/
    ├── WarehouseConsole/ ← KONSOLA (stara kasa — menu 1-8)
    ├── WarehouseApi/    ← API (kuchnia — port 5109)
    ├── WarehouseWeb/    ← STRONA (sala — port 5008)
    └── WarehouseShared/ ← WSPÓLNA PÓŁKA (modele: Batch, Item, DispatchRequest)
```

Ścieżka bazy w kodzie: `D:\Dane\Projekty\Nauka C#\Warehouse\data\warehouse.db`
— konsola: `src\Warehouse\Program.cs` → `connectionString`; API: `src\WarehouseApi\appsettings.json` → `ConnectionStrings:WarehouseDb`.

---

## Historia: jak to wyglądało do 2026-11-16 (NIEaktualne)

```
NaukaCSharp/
├── WarehouseConsole/ ← KONSOLA (stara kasa — menu 1-8)
├── WarehouseApi/       ← API (kuchnia — serwuje dane, port 5109)
├── WarehouseWeb/       ← STRONA (sala — pokazuje i zbiera kliknięcia, port 5008)
├── WarehouseShared/    ← WSPÓLNA PÓŁKA (modele dla API i strony — NIE ruszaj bez potrzeby)
└── MagazynBaza/      ← BAZA (jeden plik warehouse.db — cały magazyn)
```

---

## 📁 WarehouseConsole/ — konsola (stara kasa)

| Plik | Co robi |
|------|---------|
| `Program.cs` | CAŁY program: menu 1–8 (CRUD, 6 = PZ przyjmij, 7 = WZ wydaj FIFO). Tu uczysz się piosenki SQLite |
| `Item.cs` | Przepis na przedmiot: Nazwa, Ilość, Cena |
| ~~`nauka-dzien-3/4/5/6.md`~~ | Przeniesione 2026-11-29 do `Notatki\Warehouse\` (poza repo) |
| `mapa-projektu.md` | Ściąga 1-stronicowa: 3 warstwy, piosenki, tabela błędów |
| ~~`rozmowa-2026-08-09.md`~~ | Przeniesione 2026-11-29 do `Notatki\Warehouse\` (poza repo) |

## 📁 WarehouseApi/ — API (kuchnia)

| Plik | Co robi |
|------|---------|
| `Program.cs` | Start API, konfiguracja, połączenie z bazą (czyta connection string z appsettings) |
| `Controllers/BatchController.cs` | Obsługa **partii**: GET/POST/PUT/DELETE (`/api/Batch`) + **wydanie WZ** (`/api/Batch/wydanie` — logika FIFO, zmniejsza stan) |
| `Controllers/PrzedmiotyController.cs` | Obsługa **przedmiotów**: CRUD (`/api/items`) |
| `appsettings.json` | Konfiguracja — KLUCZ: `WarehouseDb` = ścieżka do pliku bazy |

## 📁 WarehouseShared/ — wspólna półka (modele)

| Plik | Co robi |
|------|---------|
| `Batch.cs` | Przepis na partię: Id, BatchNumber, ItemId, Quantity, Price, Date, Status, Nazwa |
| `Item.cs` | Przepis na przedmiot: Id, Name, Quantity, Price |
| `DispatchRequest.cs` | Przepis na żądanie wydania: ItemId, Quantity — to, co wysyła przycisk Wydaj |

API i strona używają TYCH SAMYCH przepisów — dlatego JSON się zgadza.

## 📁 WarehouseWeb/ — strona (sala)

| Plik | Co robi |
|------|---------|
| `Program.cs` | Start strony |
| `Lang.cs` | Tłumacz PL/EN: 2 słowniki + `T()` (pytaj), `Toggle()` (przełącz), `Set()` (ustaw) |
| `Components/App.razor` | Korzeń aplikacji — pierwszy komponent, łączy wszystko |
| `Components/Routes.razor` | Mapa tras — który komponent odpowiada za który adres |
| `Components/_Imports.razor` | Wspólne usingi (żeby nie pisać ich w każdym pliku) |
| `Components/Layout/MainLayout.razor` | Szkielet strony: pasek u góry (navbar) + miejsce na treść |
| `Components/Layout/LangSwitch.razor` | Przycisk PL\|EN („wyspa interaktywna") |
| `Components/Layout/ReconnectModal.razor` | Okienko „łączenie z serwerem..." (szablon VS) |
| `Components/Pages/Home.razor` | Strona przedmiotów `/`: tabela + formularz + szukajka + sumy |
| `Components/Pages/Batches.razor` | Strona partii `/batches`: tabela + formularz + Wydaj (Dispatch) + Anuluj |
| `Components/Pages/Error.razor` | Strona błędu (nie dotykaj) |
| `Components/Pages/NotFound.razor` | Strona 404 (nie dotykaj) |
| `appsettings.json` | Konfiguracja strony |
| `Properties/launchSettings.json` | Profile startowe — porty (strona = 5008) |

## 📁 MagazynBaza/ — magazyn danych

| Plik | Co robi |
|------|---------|
| `warehouse.db` | **JEDEN plik bazy SQLite** dla konsoli, API i strony. Tabele: `Przedmioty` (stan) + `Partie` (dziennik dostaw) |

---

## Jak się to łączy (1 obrazek)

```
Konsola ──┐
API ──────┼──► MagazynBaza\warehouse.db   (wszyscy czytają/piszą TĘ SAMĄ bazę)
Strona ───┘

Strona ──HTTP──► API ──SQL──► baza     (strona NIE dotyka bazy bezpośrednio!)
API + Strona ──► WarehouseShared         (modele: wspólne przepisy)
```

## Czego NIE dotykać

- `bin/`, `obj/` — śmieci budowania (VS tworzy je sam)
- `.vs/`, `.git/` — ustawienia VS i Gita
- `Error.razor`, `NotFound.razor`, `ReconnectModal.razor` — szablon VS (przydatne, ale nie nasze)
- `WarehouseShared/` — bez wyraźnej potrzeby (zmiana modelu = zmiana wszędzie)
