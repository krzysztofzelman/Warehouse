# Krok 2 z 2 — wersja DOCELOWA, po wystawieniu certu.
# Wgrywana jako /etc/nginx/sites-available/warehouse.kzelman.pl
# Do czasu wdrożenia aplikacji blok 443 oddaje 404 (dowód: TLS i routing działają).
server {
    listen 443 ssl;
    server_name warehouse.kzelman.pl;

    # Po wdrożeniu kontenerów zamienić na:
    # location / {
    #     proxy_pass http://127.0.0.1:5108;
    #     proxy_http_version 1.1;
    #     proxy_set_header Host $host;
    #     proxy_set_header X-Real-IP $remote_addr;
    #     proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    #     proxy_set_header X-Forwarded-Proto $scheme;
    #     proxy_set_header Upgrade $http_upgrade;
    #     proxy_set_header Connection "upgrade";
    # }
    return 404;

    ssl_certificate /etc/letsencrypt/live/warehouse.kzelman.pl/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/warehouse.kzelman.pl/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;
}

server {
    listen 80;
    server_name warehouse.kzelman.pl;

    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }

    location / {
        return 301 https://warehouse.kzelman.pl$request_uri;
    }
}
