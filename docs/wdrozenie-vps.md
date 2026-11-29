# Warehouse — wdrożenie na VPS (mapa)

Stan sprawdzony **2026-11-17**: repo `Warehouse`, commit `b7ae6b0`, drzewo czyste.
Cel: `https://warehouse.kzelman.pl` — strona `WarehouseWeb` + API `WarehouseApi` w dwóch kontenerach, baza `warehouse.db` w wolumenie.

---

## 1. Co blokuje wdrożenie (4 rzeczy)

### 1.1 Adresy API wpisane na sztywno — 12 linii

`http://localhost:5109/...` stoi w kodzie stron:

| plik | linie |
|---|---|
| `src\WarehouseWeb\Components\Pages\Home.razor` | 104, 152, 159, 165, 168, 175, 176 |
| `src\WarehouseWeb\Components\Pages\Batches.razor` | 133, 146, 154, 186, 201 |

`src\WarehouseWeb\Program.cs` ma `builder.Services.AddHttpClient();` — bez `BaseAddress`.

**Dlaczego to blokuje:** w kontenerze `localhost` znaczy „ten sam kontener". Strona
w kontenerze `warehouse-web` pod `localhost:5109` nie znajdzie API z kontenera `warehouse-api`.

**Naprawa — ten sam wzorzec co w Shopie, Dzień 20:**

1. `src\WarehouseWeb\appsettings.json` → `"ApiUrl": "http://localhost:5109"`
2. `Program.cs` →
   ```csharp
   var apiUrl = builder.Configuration["ApiUrl"] ?? "http://localhost:5109";
   builder.Services.AddScoped(sp => new HttpClient { BaseAddress = new Uri(apiUrl) });
   ```
3. w `.razor` zdjąć prefiks z 12 linii, zostaje sam koniec adresu:
   `"api/items"`, `$"api/items/{item.Id}"`, `"api/Batch"`, `$"api/Batch/{editedId}"`, `"api/Batch/wydanie"`.
4. w `docker-compose.yml` dla usługi strony: `ApiUrl: http://warehouse-api:8080`
   (nazwa usługi z compose = nazwa hosta w sieci Dockera).

To jest **jednocześnie** punkt „DI HttpClient" z kolejki Warehouse — jedna robota, dwa cele.

### 1.2 Connection string wskazuje ścieżkę Windows

`src\WarehouseApi\appsettings.json`:

```json
"WarehouseDb": "Data Source=D:\\Dane\\Projekty\\Nauka C#\\Warehouse\\data\\warehouse.db"
```

Na Linuksie nie ma `D:\`. **Naprawa:** `Data Source=/app/data/warehouse.db` + wolumen w compose.

### 1.3 Brak Dockera — 0 plików

Sprawdzone globem w całym `Warehouse\`: **nie ma** `Dockerfile`, `docker-compose.yml`, `.dockerignore`.

Potrzebne: 2 × `Dockerfile` (`WarehouseApi`, `WarehouseWeb`), 1 × `docker-compose.yml`, `.dockerignore`
i nazwany wolumen na bazę. To boilerplate — wzór leży w `Shop\`. Nie ma czego uczyć się na pamięć.

### 1.4 Baza nie pojedzie z gitem

`.gitignore` ma `*.db`, `*.db-shm`, `*.db-wal` ⇒ `git clone` na serwerze **nie przyniesie**
`data\warehouse.db` (16 384 B). Trzeba wgrać plik albo założyć pustą bazę:

```
scp -i "%USERPROFILE%\.ssh\vps_magazyn" -P 2022 "D:\Dane\Projekty\Nauka C#\Warehouse\data\warehouse.db" root@31.3.218.196:/root/warehouse/data/
```

(`scp` bierze `-P`, `ssh` bierze `-p`.)

---

## 2. Co już jest zrobione na serwerze (sprawdzone przez SSH, 2026-11-29)

- **DNS:** `warehouse.kzelman.pl` → A `31.3.218.196` ✅ (sprawdzone 2026-11-29, także przez `8.8.8.8`;
  stara `magazyn.kzelman.pl` wskazuje ten sam adres i przekierowuje)
- **nginx:** `/etc/nginx/sites-available/warehouse.kzelman.pl` **gotowy i włączony**
  (symlink w `sites-enabled`): blok 443 serwuje stronę-zaślepkę z `/var/www/warehouse`
  (`200`, nie gołe 404), blok 80 ma `/.well-known/acme-challenge/` i `return 301` na https.
  Bloki `magazyn.kzelman.pl` siedzą w `sites-available/magazyn.kzelman.pl` razem z
  `api.kzelman.pl` → `localhost:3001` — stara domena oddaje teraz
  `return 301 https://warehouse.kzelman.pl$request_uri;`, a blok API jest nietknięty.
- **cert:** `/etc/letsencrypt/live/warehouse.kzelman.pl/` — CN i SAN to tylko ta nazwa,
  ważny **2026-11-29 → 2027-02-27**, odnowienie webroot (`renewal/warehouse.kzelman.pl.conf`).
  Stary `live/kzelman.pl` (SAN `api`, `kzelman.pl`, `magazyn`, `www`) nadal obsługuje
  `api.kzelman.pl` i `magazyn.kzelman.pl` — nie ruszać.

Gdyby cert trzeba było wystawić od nowa (np. po dodaniu `www`):

```bash
# 1. blok 80 dla nowej domeny (z acme-challenge) → nginx -t && systemctl reload nginx
# 2. cert (webroot, NIE --nginx, żeby nie dopisywał redirectu do bloku 443)
certbot certonly --webroot -w /var/www/certbot -d warehouse.kzelman.pl
# 3. w bloku 443 wskazać nowy cert
#    ssl_certificate     /etc/letsencrypt/live/warehouse.kzelman.pl/fullchain.pem;
#    ssl_certificate_key /etc/letsencrypt/live/warehouse.kzelman.pl/privkey.pem;
```

Gotowe pliki leżą w `docs\nginx\` — wysyła się je `scp`, nie heredocem (wklejka
wielolinijkowa do SSH się urywa):

| Plik w repo | Trafia na serwer jako |
|---|---|
| `docs\nginx\warehouse.kzelman.pl.http-only` | `/etc/nginx/sites-available/warehouse.kzelman.pl` (przed certem) |
| `docs\nginx\warehouse.kzelman.pl` | ten sam plik, wersja docelowa (po wystawieniu certu) |
| `docs\nginx\magazyn.kzelman.pl` | `/etc/nginx/sites-available/magazyn.kzelman.pl` (blok API bez zmian + `magazyn` → 301) |
| `docs\nginx\index.html` | `/var/www/warehouse/index.html` (strona-zaślepka do czasu wdrożenia) |

- **porty:** 5008 i 5109 wolne; na serwerze stoją tylko `shop-shop-web-1` (127.0.0.1:5107)
  i `shop-shop-api-1` (127.0.0.1:5143)

### Wpis nginx — wzór z `sites-available/shop.kzelman.pl`

Zamiast bloku `root /var/www/warehouse` w 443:

```nginx
location / {
    proxy_pass http://127.0.0.1:5108;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
}
```

Ostatnie dwie linie są **obowiązkowe** dla Blazor Server — circuit leci po WebSockecie.
Potem: `nginx -t && systemctl reload nginx`.

API **nie musi wychodzić na zewnątrz** — strona gada z nim po nazwie usługi w sieci Dockera,
więc wystawiamy tylko port strony.

---

## 3. Czego NIE trzeba robić przed wdrożeniem (szlif, nie warunek)

- `min="1"` na polu ilości — `Batches.razor`, linia 83 (atrybutu brak)
- blokada podwójnego kliknięcia w `Dispatch` — flagi `isDispatching` w kodzie **nie ma**,
  trzeba napisać od zera (flaga + `return` na początku + `disabled` na przycisku)
- `??` na `List<Batch>?`
- „Przedmiot" → „Artykuł" na Home

---

## 4. Kolejność — dwie sesje

**Sesja A — kod, potem Docker:**

1. `ApiUrl` w `appsettings.json` + `BaseAddress` w `Program.cs`
2. 12 linii w `.razor` bez prefiksu → test lokalnie `Ctrl+F5`, `http://localhost:5008`
3. connection string → `/app/data/warehouse.db`
4. 2 × `Dockerfile` + `docker-compose.yml` + `.dockerignore` → lokalnie
   `docker compose up -d --build` → test na hoście
5. commit + push → na serwerze `git clone` do `/root/warehouse`, `scp` bazy,
   `docker compose up -d --build`

**Sesja B — nginx:**

6. `proxy_pass` zamiast zaślepki + WebSockety
7. `nginx -t` → `systemctl reload nginx`
8. test: `https://warehouse.kzelman.pl` → tabela artykułów, `/batches` → partie
   (`https://magazyn.kzelman.pl` ma oddawać 301 na nową nazwę)

**Kolejność ma znaczenie:** najpierw kod, potem kontenery. Odwrotnie debugujesz dwie rzeczy
naraz — czy kontener wstał, i czy strona znajduje API.

---

## 5. Pułapki

- **Blazor Server bez WebSocketów** — strona wstanie, HTML się wyświetli, ale przyciski będą
  „martwe" (circuit nie połączy się). Objaw: klikasz i nic.
- **Brak wolumenu na bazę** — dane znikają przy każdym `docker compose up --build`.
- **`data\` po `git clone`** — będzie tam tylko `.gitkeep`, bazy nie ma (patrz 1.4).
- **Porty na hoście** wiązać do `127.0.0.1`, nie `0.0.0.0` (tak jak Shop) — inaczej port
  omija `ufw`.
- **Dwa logowania** — SSH na serwer (klucz `vps_magazyn`, port 2022) to co innego niż
  wejście do aplikacji; Warehouse nie ma logowania, więc nic tu nie trzeba pamiętać.

---

## 6. Kiedy wracamy

Po zamknięciu `foreach` vs `while` w `ShoppingList` (jego własny kod, nie Warehouse).
Pierwsze 5 minut sesji A: `Ctrl+F5` na `Warehouse.slnx` i sprawdzenie, czy `http://localhost:5008`
pokazuje artykuły, a `/batches` — partie z `data\warehouse.db`.
