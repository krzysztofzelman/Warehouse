# Warehouse — migracja Blazor do Angular, zachowanie API i SQLite
Start z czystego main. Gałąź feature/angular-migration. Plan portów 5109 / 4201. Następnie kopia, audyt, API, SPA, testy, F5 i porządki.
Audyt OK. Build pierwotny 15 ostrzeżeń, 0 błędów po ponowieniu poza sandboxem. data/warehouse.db → data/warehouse.pre-angular.db (SQLite backup), Items 9, Batches 17. FIFO po ItemId i Id. Następnie API i Angular.

API w src/Warehouse.Api z Models, DTOs i Controllers, bez Shared. ReadWrite od korzenia slnx, build 0 błędów. Angular CLI 22, npm install OK po odblokowaniu. Gotowy szkielet, proxy, core, shared, routing. Dalej ekrany i testy.

Widoki dashboard i inventory, PL/EN, motywy, formularze i CSS gotowe. Dodano slnLaunch, esproj i scripts na wzór CarRental. Pierwszy build wykrył typy select, Vitest problem # w ścieżce RxJS. Poprawiono odwołania i wydzielono models. Następnie weryfikacja.
Build Angular, 2/2 Vitest oraz scripts/test.mjs Playwright OK na osobnej kopii (CRUD, FIFO, PL/EN, motyw, 375–1440, offline i retry). Poprawiono zapis motywu i selektor dialogu. Kontrola SQLite OK. 13 osieroconych partii, JOIN zwraca 4. Dalej usunięcie starych projektów i F5.
Po testach przeniesiono WarehouseApi, WarehouseWeb, WarehouseShared i stary slnLaunch.user do ignorowanego .vs/BeforeAngular. Warehouse.slnx z API i esproj. dotnet restore i build OK bez ostrzeżeń. Dalej F5 i README.

Visual Studio 2026 przez DTE po ustawieniu StartupProjects: Debug.Start uruchomił oba procesy, Chrome, dashboard 9/150/21570/4. Breakpoint GetItems trafiony, usunięty. Debug.StopDebugging zwolniło porty. Narzędzie okien niedostępne, wybór nazwy profilu w menu pozostaje do sprawdzenia. Następnie końcowa regresja i dokumentacja.

## Stan końcowy

Migracja ukończona lokalnie. Dodano ID do obu tabel. Ponowny build rozwiązania i testy 2/2 OK. Playwright z Chromium przeszedł także pustą tabelę, sortowanie, filtr i stronicowanie po zawężeniu selektora stopki. ng serve na 4201 zwróciło 9 produktów przez proxy. Porty po testach zwolnione. Vite ostrzega o # w ścieżce. Brak projektów testowych .NET.

Zmiany obejmują .gitignore, README.md, Warehouse.slnx, Warehouse.slnLaunch, MIGRATION_STATUS.md, src/Warehouse.Api (Program, konfiguracja, projekt, HTTP, Controllers, Models, DTOs) i src/Warehouse.Angular (konfiguracja CLI i VS, package i lock, proxy, scripts, src/app, style i testy). Stare katalogi usunięte z drzewa źródeł. Bez commitów i push.

Baza oryginalna przed i po 9 Items i 17 Batches, SHA256 8CBFED7C20A3B583425DAA6C0814E66B53588435272BDCA0DC8F691992A16F2E. Kopia data/warehouse.pre-angular.db. Testowe data/test-*.db. Ryzyka opisano w README, w tym brak transakcji i niezależne stany produktów i partii.

Następny krok przy otwarciu na innym profilu VS to sprawdzenie wyboru Warehouse - API + Angular z listy startowej i F5. DTE sprawdziło oba cele razem, bez wyboru nazwy z listy. Przed ewentualnym commitem przejrzeć również nieśledzone pliki obu nowych projektów.
