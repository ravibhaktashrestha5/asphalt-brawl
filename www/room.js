// Asphalt Brawl multiplayer rooms: the rules shared by the room server on a
// computer (server/server.mjs) and a room hosted on a phone (hostroom.js).
// A light relay: clients simulate their own rider and send state; the room
// keeps players, starts races on a shared clock, forwards hits and ranks results.
//
// A connection is any object with { id, room, readyState, send(text) }:
// a ws socket on the computer, or an adapter over the phone's socket server.
export function createRoomServer({ finishGrace = 45000 } = {}) {
  const MAX_PLAYERS = 8;
  const TRACKS = 5;
  const START_DELAY = 4000;      // ms between "start" and the green light
  const FINISH_GRACE = finishGrace;   // ms the others get after the first rider finishes
  const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

  const rooms = new Map();
  let nextId = 1;

  const clampNum = (v, a, b, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
  const cleanName = s => (typeof s === 'string' ? s.replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 16) : '') || 'Rider';
  const WEAPONS = new Set(['fists', 'club', 'chain', 'baton']);
  // CPU riders that fill empty grid spots. The host's game drives them and
  // sends their state; the server relays it like a player's.
  const BOT_NAMES = ['Kale', 'Saili', 'Dawa', 'Pemba', 'Maila', 'Bhote', 'Rocky'];
  const isBot = (room, id) => !!room && room.bots.has(id);
  // One rider's state, clamped, as relayed to the others.
  const riderState = (id, m) => ({
    t: 's', id,
    d: clampNum(m.d, -1e3, 1e7), x: clampNum(m.x, -4, 4), v: clampNum(m.v, 0, 20000),
    l: clampNum(m.l, -2, 2), sw: clampNum(m.sw, 0, 1), sd: m.sd === -1 ? -1 : 1,
    c: clampNum(m.c, 0, 8), a: clampNum(m.a, -1e4, 1e4), cd: m.cd === -1 ? -1 : 1,
    w: WEAPONS.has(m.w) ? m.w : 'fists', hp: clampNum(m.hp, 0, 100),
  });

  function newCode() {
    for (let i = 0; i < 1000; i++) {
      let c = '';
      for (let k = 0; k < 4; k++) c += CODE_CHARS[(Math.random() * CODE_CHARS.length) | 0];
      if (!rooms.has(c)) return c;
    }
    throw new Error('no free room codes');
  }
  const send = (ws, msg) => { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); };
  function broadcast(room, msg, except) {
    const data = JSON.stringify(msg);
    for (const p of room.players.values()) if (p.ws !== except && p.ws.readyState === 1) p.ws.send(data);
  }
  function lobbyMsg(room) {
    return {
      t: 'lobby', code: room.code, host: room.host, track: room.track, state: room.state,
      players: [...room.players.values()].map(p => ({ id: p.id, name: p.name, slot: p.slot })),
    };
  }
  function freeSlot(room) {
    const used = new Set([...room.players.values()].map(p => p.slot));
    for (let i = 0; i < MAX_PLAYERS; i++) if (!used.has(i)) return i;
    return 0;
  }
  function addPlayer(room, ws, name) {
    const p = { id: ws.id, name: cleanName(name), slot: freeSlot(room), ws, status: null, time: 0, d: 0 };
    room.players.set(ws.id, p);
    ws.room = room;
    room.touched = Date.now();
    send(ws, { t: 'joined', id: ws.id, now: Date.now() });
    broadcast(room, lobbyMsg(room));
  }
  function leave(ws) {
    const room = ws.room;
    if (!room) return;
    room.players.delete(ws.id);
    ws.room = null;
    if (!room.players.size) { clearTimeout(room.timer); rooms.delete(room.code); return; }
    if (room.host === ws.id) {
      room.host = room.players.keys().next().value;
      if (room.state === 'racing' && room.bots.size) broadcast(room, { t: 'bothost', id: room.host });
    }
    broadcast(room, { t: 'left', id: ws.id });
    broadcast(room, lobbyMsg(room));
    if (room.state === 'racing') maybeFinish(room);
  }
  function maybeFinish(room) {
    const all = [...room.players.values()];
    if (all.every(p => p.status)) finalize(room);
  }
  function finalize(room) {
    if (room.state !== 'racing') return;
    clearTimeout(room.timer);
    room.timer = null;             // so the next race arms its own grace timer
    const list = [...room.players.values()].map(p => ({ id: p.id, name: p.name, status: p.status || 'dnf', time: p.time, d: p.d }))
      .concat([...room.bots.values()].map(b => ({ id: b.id, name: b.name, cpu: true, status: b.status || 'racing', time: b.time, d: b.d })));   // CPU riders still out on the road
    list.sort((a, b) => {
      const af = a.status === 'finished', bf = b.status === 'finished';
      if (af && bf) return a.time - b.time;
      if (af) return -1;
      if (bf) return 1;
      return b.d - a.d;
    });
    room.state = 'lobby';
    room.bots.clear();
    for (const p of room.players.values()) { p.status = null; p.time = 0; p.d = 0; }
    broadcast(room, { t: 'results', list });
    broadcast(room, lobbyMsg(room));
  }

  function handle(ws, m) {
    const room = ws.room;
    switch (m.t) {
      case 'hello':
        send(ws, { t: 'welcome', id: ws.id, now: Date.now() });
        break;
      case 'create': {
        if (room) leave(ws);
        const code = newCode();
        const r = { code, host: ws.id, players: new Map(), bots: new Map(), state: 'lobby', track: 0, timer: null, touched: Date.now() };
        rooms.set(code, r);
        addPlayer(r, ws, m.name);
        break;
      }
      case 'join': {
        const code = typeof m.code === 'string' ? m.code.toUpperCase().slice(0, 4) : '';
        const r = rooms.get(code);
        if (!r) return send(ws, { t: 'error', msg: 'No room with that code.' });
        if (r.state !== 'lobby') return send(ws, { t: 'error', msg: 'That race has already started. Try again when it ends.' });
        if (r.players.size >= MAX_PLAYERS) return send(ws, { t: 'error', msg: 'That room is full.' });
        if (room) leave(ws);
        addPlayer(r, ws, m.name);
        break;
      }
      case 'track':
        if (room && room.host === ws.id && room.state === 'lobby') {
          room.track = clampNum(Math.round(m.idx), 0, TRACKS - 1);
          broadcast(room, lobbyMsg(room));
        }
        break;
      case 'start':
        if (room && room.host === ws.id && room.state === 'lobby') {
          room.state = 'racing';
          room.touched = Date.now();
          const grid = [...room.players.values()].map(p => p.id);
          room.bots.clear();
          const want = m.bots === false ? 0 : MAX_PLAYERS - grid.length;
          for (let i = 0; i < want; i++) {
            const id = 'cpu' + (i + 1);
            room.bots.set(id, { id, name: BOT_NAMES[i], status: null, time: 0, d: 0 });
            grid.push(id);
          }
          const bots = [...room.bots.values()].map((b, i) => ({ id: b.id, name: b.name, i }));
          broadcast(room, { t: 'start', track: room.track, startAt: Date.now() + START_DELAY, grid, bots, botHost: room.host, now: Date.now() });
        }
        break;
      case 's':
        if (room && room.state === 'racing') {
          broadcast(room, riderState(ws.id, m), ws);
        }
        break;
      case 'hit':
        if (room && room.state === 'racing') {
          const to = String(m.to), dmg = clampNum(m.dmg, 0, 20), side = m.side === -1 ? -1 : 1;
          if (isBot(room, to)) {
            const host = room.players.get(room.host);
            if (host && host.ws !== ws) send(host.ws, { t: 'bhit', id: to, from: ws.id, dmg, side });
            break;
          }
          const target = room.players.get(to);
          if (target && target.ws !== ws) send(target.ws, { t: 'hit', from: ws.id, dmg, side });
        }
        break;
      case 'ko':
        if (room && room.state === 'racing') {
          const by = room.players.get(String(m.by));
          const id = room.host === ws.id && isBot(room, String(m.bot)) ? String(m.bot) : ws.id;
          if (by && by.ws !== ws) send(by.ws, { t: 'ko', id });
        }
        break;
      case 'finish':
        if (room && room.state === 'racing') {
          const p = room.players.get(ws.id);
          if (!p || p.status) return;
          p.status = ['finished', 'wrecked', 'busted'].includes(m.status) ? m.status : 'dnf';
          p.time = clampNum(m.time, 0, 3600);
          p.d = clampNum(m.d, 0, 1e7);
          broadcast(room, { t: 'fin', id: ws.id, status: p.status, time: p.time }, ws);
          if (!room.timer) room.timer = setTimeout(() => finalize(room), FINISH_GRACE);
          maybeFinish(room);
        }
        break;
      case 'bs':
        if (room && room.state === 'racing' && room.host === ws.id && Array.isArray(m.list)) {
          for (const b of m.list.slice(0, MAX_PLAYERS)) {
            const bot = b && room.bots.get(String(b.id));
            if (!bot) continue;
            bot.d = clampNum(b.d, 0, 1e7);
            broadcast(room, riderState(bot.id, b), ws);
          }
        }
        break;
      case 'bfin':
        if (room && room.state === 'racing' && room.host === ws.id) {
          const bot = room.bots.get(String(m.id));
          if (!bot || bot.status) break;
          bot.status = ['finished', 'wrecked'].includes(m.status) ? m.status : 'dnf';
          bot.time = clampNum(m.time, 0, 3600);
          bot.d = clampNum(m.d, 0, 1e7);
          broadcast(room, { t: 'fin', id: bot.id, status: bot.status, time: bot.time }, ws);
        }
        break;
      case 'leave':
        leave(ws);
        break;
    }
  }


  return { rooms, handle, leave, newId: () => String(nextId++) };
}
