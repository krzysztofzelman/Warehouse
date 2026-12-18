# Warehouse.Angular
1. Czysta gałąź feature/angular-migration. SHA256 data/warehouse.db przed pracą 8CBFED7C20A3B583425DAA6C0814E66B53588435272BDCA0DC8F691992A16F2E. Testy scripts/test.mjs używają kopii i istniejącego DLL. Prace tylko w tym projekcie. Bez commitów.
2. Plan: wspólny panel formularzy, nawigacja, pulpit, kartoteki, SCSS, build, testy i przegląd zrzutów.
3. Dodano znak regału, nawigację, wskaźnik odczytu API i wspólny edytor z dotychczasowymi żądaniami HTTP.
4. Widoki pulpitu i tabel, dodatkowe sortowanie oraz ID produktu w partiach gotowe. Trwają prace nad stylami i testami.
5. Gotowe wspólne style, responsywność i tryb ciemny. Uruchamianie testów.
6. Build, 2 testy jednostkowe i E2E przeszły. Testy układu wykryły anulowanie Escape przez false z handlera Angular. Poprawione i sprawdzone w 96 kombinacjach. Po przeglądzie zrzutów do poprawy widoczność akcji na telefonach.
7. Zakończono. Mobilne rekordy z etykietami i przyciskami, poprawione odstępy, saldo partii po wydaniu. npm.cmd run build, npm.cmd test -- --watch=false (2/2), npm.cmd run test:e2e -- --layout (Chromium, 96 kombinacji i scenariusz CRUD/API) zaliczone. Przejrzano zrzuty test-results/ui (48 PNG), zestawienie test-results/review.png. Oryginalny SHA256 bez zmian. Git wykazuje zmiany tylko w Warehouse.Angular. Serwery testowe zatrzymane. API OK oznacza ostatni udany odczyt. Statusy pochodzą z bazy. Bez commitów.
