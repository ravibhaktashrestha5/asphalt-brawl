// Asphalt Brawl multiplayer room server.
// A light relay: clients simulate their own rider and send state; the server
// keeps rooms, starts races on a shared clock, forwards hits and ranks results.
//
// Env: PORT (default 8787), ALLOWED_ORIGINS (comma list; empty = allow all),
// ANNOUNCE=0 to stop announcing the server on the local network.
import http from 'node:http';
import os from 'node:os';
import dgram from 'node:dgram';
import { WebSocketServer } from 'ws';
import { createRoomServer } from '../www/room.js';

const PORT = Number(process.env.PORT) || 8787;
const ORIGINS = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);

const { rooms, handle, leave, newId } = createRoomServer();

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    let players = 0;
    for (const r of rooms.values()) players += r.players.size;
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size, players }));
    return;
  }
  res.writeHead(404, { 'content-type': 'text/plain' }).end('Asphalt Brawl room server');
});

const wss = new WebSocketServer({
  server,
  maxPayload: 4096,
  verifyClient: ({ origin }) => !ORIGINS.length || ORIGINS.includes(origin),
});
wss.on('connection', ws => {
  ws.id = newId();
  ws.room = null;
  ws.alive = true;
  ws.bucket = 60;
  ws.last = Date.now();
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', raw => {
    const now = Date.now();
    ws.bucket = Math.min(60, ws.bucket + (now - ws.last) * 0.04);   // ~40 messages/s sustained
    ws.last = now;
    if (ws.bucket < 1) return;
    ws.bucket--;
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (m && typeof m.t === 'string') handle(ws, m);
  });
  ws.on('close', () => leave(ws));
  ws.on('error', () => {});
});

// Drop dead sockets and rooms nobody has used for an hour.
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false;
    ws.ping();
  }
  const stale = Date.now() - 3600e3;
  for (const r of rooms.values()) if (r.touched < stale && r.state === 'lobby') {
    for (const p of r.players.values()) p.ws.close();
    rooms.delete(r.code);
  }
}, 15000);

server.listen(PORT, () => {
  console.log(`Asphalt Brawl room server on :${PORT}${ORIGINS.length ? ' (origins: ' + ORIGINS.join(', ') + ')' : ''}`);
  // The address players on the same Wi-Fi type into the game's Server box.
  const lan = Object.values(os.networkInterfaces()).flat().filter(a => a && a.family === 'IPv4' && !a.internal).map(a => a.address);
  for (const ip of lan) console.log(`  Same Wi-Fi: type ${ip}${PORT === 8787 ? '' : ':' + PORT} in the game's Server box`);
  if (process.env.ANNOUNCE !== '0') announce();
});

// Broadcast a small "here I am" on UDP 8788 every second, so the Android app
// on the same Wi-Fi fills in this server's address by itself.
const ANNOUNCE_PORT = 8788;
function broadcastAddresses() {
  const out = new Set(['255.255.255.255']);
  for (const a of Object.values(os.networkInterfaces()).flat()) {
    if (!a || a.family !== 'IPv4' || a.internal || !a.netmask) continue;
    const ip = a.address.split('.').map(Number), mask = a.netmask.split('.').map(Number);
    out.add(ip.map((n, i) => (n | (~mask[i] & 255)) & 255).join('.'));
  }
  return [...out];
}
function announce() {
  const sock = dgram.createSocket({ type: 'udp4', reuseAddr: true });
  sock.on('error', err => { console.warn('Wi-Fi announce stopped:', err.message); sock.close(); });
  sock.bind(() => {
    sock.setBroadcast(true);
    const msg = Buffer.from(JSON.stringify({ game: 'asphalt-brawl', port: PORT, name: os.hostname().slice(0, 32) }));
    const tick = () => { for (const addr of broadcastAddresses()) sock.send(msg, ANNOUNCE_PORT, addr, () => {}); };
    tick();
    setInterval(tick, 1000).unref();
  });
}
