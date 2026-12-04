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
  const native = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  if (!native && (location.hostname === 'localhost' || location.hostname === '127.0.0.1')) return 'ws://localhost:8787';
  return '';
}

export class Net {
  constructor() { this.ws = null; this.id = null; this.offset = 0; this.handlers = {}; }
  connect(url) {
    this.close();
    return new Promise((resolve, reject) => {
      let settled = false;
      let ws;
      try { ws = new WebSocket(url); } catch (e) { reject(new Error('That server address is not valid.')); return; }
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
