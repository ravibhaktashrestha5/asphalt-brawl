# Asphalt Brawl room server

Small Node.js WebSocket server for online rooms (2 to 8 riders). Each client simulates its own rider; the server keeps rooms, starts races on a shared clock, forwards hits and ranks results. No database, no accounts. Rooms live in memory.

## Run

```bash
npm install
PORT=8787 ALLOWED_ORIGINS=https://ravibhaktashrestha5.github.io,https://localhost node server.mjs
```

- `PORT`: listen port (default 8787).
- `ALLOWED_ORIGINS`: comma list of page origins allowed to connect. Empty allows any origin. The Android app (Capacitor) connects from `https://localhost`. Add your web host's origin.
- Health check: `GET /health` returns `{"ok":true,"rooms":N,"players":N}`.

## Deploy

Run it behind HTTPS so browsers and the Android app can use `wss://` (a `https` page cannot open plain `ws://`). Typical setup on a VPS:

1. Copy this folder and `www/room.js` to the server, keeping the layout (`server/` next to `www/room.js`, since the server imports `../www/room.js`), with the root `package.json` beside them so Node reads `room.js` as an ES module. Then run `npm ci --omit=dev` in `server/`.
2. Keep it running with systemd or pm2, for example `pm2 start server.mjs --name asphalt-brawl -- ` with the env vars above.
3. Put it behind Nginx or Caddy with TLS and WebSocket upgrade headers. Nginx location block:

```nginx
location / {
    proxy_pass http://127.0.0.1:8787;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_read_timeout 120s;
}
```

4. Put the public address (for example `wss://brawl.yourdomain.com`) in `DEFAULT_SERVER` in `www/net.js`, then run `npm run android:sync` in the project root and republish `www/`.

## Limits

- Messages over 4 KB are rejected; each socket is rate limited to about 40 messages a second.
- Clients are trusted for their own position and for hit detection (it is a relay, not an authoritative server), so a modified client could cheat. Fine for friends' rooms; a public ranked mode would need server-side simulation.
