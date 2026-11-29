# Docelowa zawartość /etc/nginx/sites-available/magazyn.kzelman.pl
# (ten sam plik trzyma blok api.kzelman.pl → localhost:3001 — NIE ruszać go).
# Zmiana 2026-11-29: blok magazyn.kzelman.pl z "return 404" na przekierowanie 301
# na https://warehouse.kzelman.pl
server {
    listen 443 ssl;
    server_name api.kzelman.pl;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Tenant-Id "";
    }

    ssl_certificate /etc/letsencrypt/live/kzelman.pl/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/kzelman.pl/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;
}

server {
    listen 80;
    server_name api.kzelman.pl;
    return 301 https://$host$request_uri;
}


server {
    listen 443 ssl;
    server_name magazyn.kzelman.pl;

    return 301 https://warehouse.kzelman.pl$request_uri;

    ssl_certificate /etc/letsencrypt/live/kzelman.pl/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/kzelman.pl/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;
}

server {
    listen 80;
    server_name magazyn.kzelman.pl;
    return 301 https://warehouse.kzelman.pl$request_uri;
}
