# Client refresh signal

`ggVocals` includes a tiny browser refresh mechanism for development and live tuning.

## How it works

1. The browser polls `/client-refresh` every 1 second.
2. The endpoint returns JSON:

   ```json
   { "refresh": false }
   ```

3. If the endpoint returns `false`, the browser does nothing.
4. If the endpoint returns `true`, the browser refreshes the page with `window.location.reload()`.
5. The server-side script resets the flag back to `false` immediately after delivering one `true`, so one trigger causes one refresh wave.

## Files

- Client poller: `src/clientRefresh.ts`
- Client wiring: `src/main.tsx`
- Endpoint script: `scripts/CLIENT_REFRESH.py`
- State file: `runtime/client-refresh.json`
- Nginx location snippet: `deploy/nginx-ggvocals.zmbies.com.conf`

## Server script

The endpoint script is a CGI-style Python script. On each request it reads `runtime/client-refresh.json`.

- `GET /client-refresh` returns the current flag.
- If the current flag is `true`, the script writes it back to `false` before exiting.
- `GET /client-refresh?set=true` sets the flag to `true` and returns `refresh: true`.
- `GET /client-refresh?set=false` manually resets it to `false`.

## Trigger a refresh from shell

After nginx CGI is enabled, trigger all polling browsers to refresh with:

```bash
curl -k 'https://ggvocals.zmbies.com/client-refresh?set=true'
```

Or directly on the server:

```bash
cd /srv/zmbies.com/ggvocals.zmbies.com
python3 scripts/CLIENT_REFRESH.py --set true
```

## Nginx setup

The deploy config contains this location:

```nginx
location = /client-refresh {
    include fastcgi_params;
    fastcgi_param SCRIPT_FILENAME /srv/zmbies.com/ggvocals.zmbies.com/scripts/CLIENT_REFRESH.py;
    fastcgi_pass unix:/run/fcgiwrap.socket;
    add_header Cache-Control "no-store" always;
}
```

This requires `fcgiwrap` to be installed and running:

```bash
sudo apt-get install fcgiwrap
sudo systemctl enable --now fcgiwrap
sudo nginx -t
sudo systemctl reload nginx
```

If you do not want CGI, run any tiny HTTP service that returns the same JSON at `/client-refresh`; the browser only depends on the JSON contract.
