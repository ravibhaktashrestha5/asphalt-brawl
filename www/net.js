// Client side of Asphalt Brawl online rooms.
// After deploying the room server, put its public wss:// address here so
// players do not have to type it. Leave empty to ask the player.
export const DEFAULT_SERVER = '';

// Turn what the player typed into a WebSocket address. A bare host or IP on
// the same Wi-Fi ("192.168.1.5" or "192.168.1.5:8787") becomes ws://...:8787.
export function serverUrl(input) {
  const s = (input || '').trim();
  if (!s) return '';
  if (/^wss?:\/\//i.test(s)) return s;
  if (/^https?:\/\//i.test(s)) return s.replace(/^http/i, 'ws');
  const host = s.replace(/\/+$/, '');
  return 'ws://' + (/:\d+$/.test(host) ? host : host + ':8787');
}

export function defaultServer() {
  try { const saved = localStorage.getItem('asphalt-brawl-server'); if (saved) return saved; } catch (e) { /* ignore */ }
  if (DEFAULT_SERVER) return DEFAULT_SERVER;
  if (isNative()) return '';
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') return 'ws://localhost:8787';
  // opened from a computer on the Wi-Fi (http://192.168.x.x:5181): that computer runs the server
  if (location.protocol === 'http:' && location.hostname) return location.hostname;
  return '';
}
export const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

// In the Android app, listen for a room server (a computer, or a phone hosting
// a game) announcing itself on the Wi-Fi or hotspot. Resolves to
// { address, code, name } (address as typed in the Server box), or null.
export async function findLanServer(timeout = 3000) {
  if (!isNative()) return null;
  const C = window.Capacitor;
  const P = (C.Plugins && C.Plugins.LanDiscovery) || (C.registerPlugin && C.registerPlugin('LanDiscovery'));
  if (!P || !P.find) return null;
  try {
    const r = await P.find({ timeout });
    if (!r || !r.host) return null;
    return { address: r.host + (r.port && r.port !== 8787 ? ':' + r.port : ''), code: r.code || '', name: r.name || '' };
  } catch (e) { return null; }
}

// Every game heard on the Wi-Fi or hotspot during the timeout: phones hosting
// a room (with its code) and room servers on computers (no code).
export async function scanLanGames(timeout = 2500) {
  if (!isNative()) return [];
  const C = window.Capacitor;
  const P = (C.Plugins && C.Plugins.LanDiscovery) || (C.registerPlugin && C.registerPlugin('LanDiscovery'));
  if (!P) return [];
  try {
    if (!P.scan) { const one = await findLanServer(timeout); return one ? [one] : []; }
    const r = await P.scan({ timeout });
    return ((r && r.games) || []).filter(g => g && g.host).map(g => ({
      address: g.host + (g.port && g.port !== 8787 ? ':' + g.port : ''),
      code: g.code || '', name: g.name || '', players: g.players | 0,
    }));
  } catch (e) { return []; }
}

export class Net {
  constructor() { this.ws = null; this.id = null; this.offset = 0; this.handlers = {}; }
  // url: a ws:// or wss:// address, or a room hosted on this phone (anything with open())
  connect(url) {
    this.close();
    return new Promise((resolve, reject) => {
      let settled = false;
      let ws;
      try { ws = typeof url === 'string' ? new WebSocket(url) : url.open(); } catch (e) { reject(new Error('That server address is not valid.')); return; }
      this.ws = ws;
      const timer = setTimeout(() => { if (!settled) { settled = true; reject(new Error('Could not reach the server.')); ws.close(); } }, 7000);
      ws.onopen = () => ws.send(JSON.stringify({ t: 'hello' }));
      ws.onmessage = e => {
        let m;
        try { m = JSON.parse(e.data); } catch (err) { return; }
        if (m.t === 'welcome' && !settled) {
          settled = true; clearTimeout(timer);
          this.id = m.id; this.offset = m.now - Date.now();
          resolve();
          return;
        }
        if (m.now) this.offset = m.now - Date.now();
        const f = this.handlers[m.t];
        if (f) f(m);
      };
      ws.onclose = () => {
        clearTimeout(timer);
        if (this.ws === ws) this.ws = null;
        if (!settled) { settled = true; reject(new Error('Could not reach the server.')); return; }
        const f = this.handlers.close;
        if (f) f({});
      };
      ws.onerror = () => {};
    });
  }
  get open() { return !!this.ws && this.ws.readyState === 1; }
  send(o) { if (this.open) this.ws.send(JSON.stringify(o)); }
  on(t, f) { this.handlers[t] = f; }
  serverNow() { return Date.now() + this.offset; }
  close() { const ws = this.ws; this.ws = null; if (ws) { ws.onclose = null; ws.close(); } }
}
