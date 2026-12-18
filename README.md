# Warehouse

Projekt do nauki C# i SQL. Angular pobiera dane przez HTTP z dwóch kontrolerów ASP.NET Core. Kontrolery wykonują parametryzowane zapytania przez Microsoft.Data.Sqlite.

## Start w Visual Studio Community 2026

1. Przygotuj .NET 10, środowisko ASP.NET i narzędzia JavaScript w Visual Studio, Node.js i npm. Sprawdzone wersje to SDK 11.0.101 z runtime 10.0.16, Node 26.13.1 i npm 11.20.0.
2. Upewnij się, że istnieje lokalna baza `data/warehouse.db`. Git jej nie przechowuje. W nowej kopii repozytorium trzeba dostarczyć istniejący plik zawierający Items i Batches.
3. Otwórz `Warehouse.slnx`, poczekaj na przywrócenie pakietów i wybierz **Warehouse - API + Angular** obok zielonej strzałki. Profil jest w `Warehouse.slnLaunch`. Gdy IDE nie zaznaczy profilu, można też ustawić oba projekty startowe w konfiguracji rozwiązania z akcją Start. Cele to **http** oraz **Angular + Browser**.
4. Naciśnij **F5**. Projekt esproj buduje SPA, w razie braku CLI wykonuje npm ci. Node udostępnia wynik na porcie 4201 i otwiera domyślną przeglądarkę po udanych odczytach obu list z API na porcie 5109. Adres startowy to http://127.0.0.1:4201/dashboard.
5. Ustaw breakpoint wewnątrz GetItems w ItemsController.cs i kliknij odświeżanie w aplikacji. F5 wznawia debugowanie, **Shift+F5** zatrzymuje oba procesy. Zmiany w Angularze w tym trybie wymagają ponownego zbudowania.

## Uruchamianie w PowerShell 5.1

W pierwszym terminalu od katalogu rozwiązania wykonaj

```powershell
dotnet run --project src/Warehouse.Api --launch-profile http
```

W drugim terminalu uruchom serwer z automatycznym przeładowaniem na http://localhost:4201

```powershell
Set-Location src/Warehouse.Angular
npm.cmd ci
npm.cmd start
```

Oba tryby mają proxy /api do http://127.0.0.1:5109. Nie uruchamiaj ich jednocześnie. W katalogu zawierającym znak # Vite ostrzega o ścieżkach. W razie problemów z HMR użyj F5.

## Gdzie szukać kodu

- `src/Warehouse.Api/Program.cs` rozwiązuje ścieżkę z appsettings.json względem katalogu Warehouse.slnx. Tryb ReadWrite wymaga istniejącego pliku. Po publikacji poza repo ustaw zmienną ConnectionStrings__WarehouseDb na Data Source= z pełną ścieżką.
- `Controllers/ItemsController.cs` obsługuje /api/items, a `Controllers/BatchController.cs` obsługuje /api/Batch. GET zwraca listę, POST dodaje, PUT i DELETE przyjmują /{id}. Klasy Item i Batch są w Models, DispatchRequest w DTOs.
- `src/Warehouse.Angular/src/app` zawiera układ i routing w app.*, stan i modele w core, ikony w shared oraz widoki w features. Style są w src/styles.scss. Język i motyw zapisują się w localStorage.
- Dashboard sumuje ilość i wartość z Items. Licznik partii obejmuje tylko rekordy zwrócone przez API. Widoki /products i /batches obsługują formularze i tabele. Przy dodawaniu identyczna nazwa produktu zwiększa ilość z zachowaniem dotychczasowej ceny.
- POST /api/Batch/wydanie przyjmuje JSON `{"itemId":1,"quantity":2}`. Kontroler wybiera dodatnie partie produktu według rosnącego Id, niezależnie od daty. Odpowiedź jest tekstowa. Formularz pokazuje sumę dostępnych sztuk z partii.
- Historyczne notatki w docs, w tym instrukcje wdrożeniowe, mogą odnosić się do poprzedniego rozwiązania. WarehouseConsole pozostaje oddzielnym projektem z własną bazą.

## Testy

Uruchom w katalogu głównym po instalacji npm. Na maszynie bez Chromium dla Playwright wykonaj w katalogu Angulara `npx.cmd playwright install chromium`.

```powershell
dotnet restore Warehouse.slnx
dotnet build Warehouse.slnx --no-restore
Set-Location src/Warehouse.Angular
npm.cmd test -- --watch=false
npm.cmd run test:e2e
```

Build rozwiązania tworzy też produkcyjny frontend. Sam frontend buduje `npm.cmd run build`. Test E2E uruchamia skompilowane API Debug i SPA na osobnych portach. Tworzy przez node:sqlite osobny plik data/test-UUID.db i zachowuje go do kontroli. Test wyłącza własne procesy w finally. Repozytorium nie zawiera projektu testowego .NET.

## Ograniczenia istniejącej logiki

CRUD partii nie synchronizuje ilości w Items. Usunięcie produktu może pozostawić partie niewidoczne dla INNER JOIN. Wydanie sprawdza zapas partii i osobno zmniejsza stan produktu, co może dać ujemną ilość. Brakuje wspólnej transakcji i walidacji dodatniej ilości po stronie API. Formularz ogranicza wydania do dodatnich ilości dostępnych w partiach. Podczas nauki sprawdzaj obie tabele na osobnej kopii bazy.
