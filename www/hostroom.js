// A multiplayer room hosted on this phone, so friends on the same Wi-Fi or on
// this phone's hotspot can play without a computer running the room server.
// The Android app's RoomHost plugin owns the sockets; the room rules are the
// same ones the computer server uses (room.js).
import { createRoomServer } from './room.js';

export const HOST_PORT = 8787;

// The RoomHost plugin of the Android app, or null on the web.
export function roomHostPlugin() {
  const C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return null;
  return (C.Plugins && C.Plugins.RoomHost) || (C.registerPlugin && C.registerPlugin('RoomHost')) || null;
}

// plugin: { start({port}) -> {port, ips}, send({ids, data}), announce({code, name, players}),
//           stop(), addListener('open'|'message'|'close', fn) -> {remove()} }
export function createPhoneHost(plugin) {
  const srv = createRoomServer();
  const conns = new Map();                 // the plugin's socket id -> room connection
  let out = new Map(), queued = false;     // text -> socket ids: one bridge call per message
  const flush = () => {
    queued = false;
    const batch = out; out = new Map();
    for (const [data, ids] of batch) Promise.resolve(plugin.send({ ids, data })).catch(() => {});
  };
  const remote = sid => ({
    id: srv.newId(), room: null, readyState: 1,
    send(text) {
      let ids = out.get(text);
      if (!ids) out.set(text, ids = []);
      ids.push(sid);
      if (!queued) { queued = true; queueMicrotask(flush); }
    },
  });
  const subs = [];
  let running = false;

  async function start() {
    subs.push(await plugin.addListener('open', e => { conns.set(String(e.id), remote(String(e.id))); }));
    subs.push(await plugin.addListener('message', e => {
      const c = conns.get(String(e.id));
      if (!c) return;
      // the same allowance as the computer server: about 40 messages a second
      const now = Date.now();
      c.bucket = Math.min(60, (c.bucket ?? 60) + (now - (c.last ?? now)) * 0.04);
      c.last = now;
      if (c.bucket < 1) return;
      c.bucket--;
      let m;
      try { m = JSON.parse(e.data); } catch (err) { return; }
      if (m && typeof m.t === 'string') srv.handle(c, m);
    }));
    subs.push(await plugin.addListener('close', e => {
      const c = conns.get(String(e.id));
      if (!c) return;
      conns.delete(String(e.id));
      c.readyState = 3;
      srv.leave(c);
    }));
    try {
      const info = await plugin.start({ port: HOST_PORT });
      running = true;
      return info || {};
    } catch (e) {
      for (const s of subs.splice(0)) s.remove();
      throw e;
    }
  }

  // The host's own game joins in-process, through an object that behaves
  // like a WebSocket (what Net.connect expects).
  function open() {
    const sock = {
      readyState: 0, onopen: null, onmessage: null, onclose: null, onerror: null,
      send(text) {
        if (sock.readyState !== 1) return;
        let m;
        try { m = JSON.parse(text); } catch (err) { return; }
        if (m && typeof m.t === 'string') srv.handle(conn, m);
      },
      close() {
        if (sock.readyState === 3) return;
        sock.readyState = 3; conn.readyState = 3;
        srv.leave(conn);
        if (sock.onclose) sock.onclose();
      },
    };
    const conn = {
      id: srv.newId(), room: null, readyState: 1,
      // delivered later, in order, like a real socket
      send: text => setTimeout(() => { if (sock.readyState === 1 && sock.onmessage) sock.onmessage({ data: text }); }),
    };
    setTimeout(() => { if (sock.readyState !== 0) return; sock.readyState = 1; if (sock.onopen) sock.onopen(); });
    return sock;
  }

  // Tell phones searching the network about the room, so they fill in its code.
  const announce = (code, name, players) => Promise.resolve(plugin.announce({ code: code || '', name: name || '', players: players | 0 })).catch(() => {});

  async function stop() {
    running = false;
    for (const s of subs.splice(0)) s.remove();
    for (const c of conns.values()) { c.readyState = 3; srv.leave(c); }
    conns.clear();
    await Promise.resolve(plugin.stop()).catch(() => {});
  }

  return { start, open, announce, stop, get running() { return running; }, rooms: srv.rooms };
}
