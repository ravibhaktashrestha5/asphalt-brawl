// Multiplayer room tests: the shared room rules (www/room.js), a room hosted on
// a phone (www/hostroom.js, with a stand-in for the Android plugin) and the
// computer room server (server/server.mjs) end to end.
// Run: npm test   (the server test needs `npm ci` in server/ first)
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import net from 'node:net';
import { createRoomServer } from '../www/room.js';
import { createPhoneHost } from '../www/hostroom.js';

const tick = (ms = 0) => new Promise(r => setTimeout(r, ms));

// A connection the room rules can talk to, recording what it receives.
function conn(srv) {
  const c = { id: srv.newId(), room: null, readyState: 1, got: [], send(t) { c.got.push(JSON.parse(t)); } };
  c.last = type => [...c.got].reverse().find(m => m.t === type);
  return c;
}

test('room rules: create, join, start with CPU riders, relay state, rank results', () => {
  const srv = createRoomServer();
  const a = conn(srv), b = conn(srv);
  srv.handle(a, { t: 'create', name: 'Ravi' });
  const code = a.last('lobby').code;
  assert.match(code, /^[A-Z]{4}$/);
  srv.handle(b, { t: 'join', code, name: 'Sita' });
  assert.equal(b.last('lobby').players.length, 2);

  srv.handle(b, { t: 'start' });                       // only the host can start
  assert.equal(a.last('start'), undefined);
  srv.handle(a, { t: 'start', bots: true });
  const start = b.last('start');
  assert.equal(start.grid.length, 8);
  assert.equal(start.bots.length, 6);
  assert.equal(start.botHost, a.id);

  srv.handle(a, { t: 's', d: 120, x: 9, v: 50 });       // clamped and relayed to the others only
  const s = b.last('s');
  assert.equal(s.id, a.id); assert.equal(s.d, 120); assert.equal(s.x, 4);
  assert.equal(a.got.filter(m => m.t === 's').length, 0);

  srv.handle(a, { t: 'bfin', id: 'cpu1', status: 'finished', time: 61, d: 9000 });
  srv.handle(a, { t: 'finish', status: 'finished', time: 70, d: 9000 });
  srv.handle(b, { t: 'finish', status: 'wrecked', time: 40, d: 3000 });
  const res = b.last('results').list;
  assert.deepEqual(res.slice(0, 2).map(r => r.id), ['cpu1', a.id]);
  assert.equal(res.find(r => r.id === b.id).status, 'wrecked');
  assert.equal(srv.rooms.get(code).state, 'lobby');
});

test('room rules: the room closes when the last rider leaves', () => {
  const srv = createRoomServer();
  const a = conn(srv);
  srv.handle(a, { t: 'create', name: 'A' });
  assert.equal(srv.rooms.size, 1);
  srv.leave(a);
  assert.equal(srv.rooms.size, 0);
});

// Stand-in for the Android RoomHost plugin: records sends, lets the test
// play remote phones opening sockets and sending messages.
function fakePlugin({ failStart = false } = {}) {
  const listeners = {};
  const p = {
    sent: [], stopped: false, announced: null,
    async addListener(ev, fn) { (listeners[ev] ||= []).push(fn); return { remove() { listeners[ev] = listeners[ev].filter(f => f !== fn); } }; },
    async start({ port }) { if (failStart) throw new Error('port in use'); return { port, ips: ['192.168.43.1'] }; },
    async send({ ids, data }) { p.sent.push({ ids: [...ids], msg: JSON.parse(data) }); },
    async announce(o) { p.announced = o; },
    async stop() { p.stopped = true; },
    emit(ev, e) { for (const f of listeners[ev] || []) f(e); },
    count: ev => (listeners[ev] || []).length,
    to: (sid, type) => p.sent.filter(s => s.ids.includes(sid) && s.msg.t === type),
  };
  return p;
}
// What Net.connect does with the host's in-process socket.
async function openLocal(host) {
  const sock = host.open();
  const got = [];
  sock.onmessage = e => got.push(JSON.parse(e.data));
  await new Promise(r => { sock.onopen = r; });
  return { sock, got, send: m => sock.send(JSON.stringify(m)), last: t => [...got].reverse().find(m => m.t === t) };
}

test('phone host: the host and a phone on its hotspot share one room', async () => {
  const plugin = fakePlugin();
  const host = createPhoneHost(plugin);
  const info = await host.start();
  assert.deepEqual(info.ips, ['192.168.43.1']);
  assert.equal(host.running, true);

  const me = await openLocal(host);
  me.send({ t: 'hello' });
  me.send({ t: 'create', name: 'Ravi' });
  await tick(5);
  const code = me.last('lobby').code;
  await host.announce(code, 'Ravi', 1);
  assert.deepEqual(plugin.announced, { code, name: 'Ravi', players: 1 });

  // a friend's phone connects through the plugin and joins with the code
  plugin.emit('open', { id: 7 });
  plugin.emit('message', { id: 7, data: JSON.stringify({ t: 'hello' }) });
  plugin.emit('message', { id: 7, data: JSON.stringify({ t: 'join', code, name: 'Sita' }) });
  plugin.emit('message', { id: 7, data: 'not json' });   // ignored
  await tick(5);
  assert.equal(plugin.to('7', 'welcome').length, 1);
  assert.equal(plugin.to('7', 'lobby').at(-1).msg.players.length, 2);
  assert.equal(me.last('lobby').players.length, 2);

  // broadcasts to several phones go out as one plugin call
  plugin.emit('open', { id: 8 });
  plugin.emit('message', { id: 8, data: JSON.stringify({ t: 'join', code, name: 'Hari' }) });
  await tick(5);
  const lobbyCall = plugin.sent.filter(s => s.msg.t === 'lobby').at(-1);
  assert.deepEqual(lobbyCall.ids.sort(), ['7', '8']);

  me.send({ t: 'start', bots: true });
  await tick(5);
  assert.equal(me.last('start').grid.length, 8);
  assert.equal(plugin.to('7', 'start').length, 1);

  // a phone dropping off the hotspot leaves the room
  plugin.emit('close', { id: 8 });
  await tick(5);
  assert.ok(me.got.some(m => m.t === 'left'));

  await host.stop();
  assert.equal(plugin.stopped, true);
  assert.equal(host.running, false);
  assert.equal(plugin.count('message'), 0);
});

test('phone host: a failed start reports the error and leaves nothing listening', async () => {
  const plugin = fakePlugin({ failStart: true });
  const host = createPhoneHost(plugin);
  await assert.rejects(host.start(), /port in use/);
  assert.equal(host.running, false);
  assert.equal(plugin.count('open') + plugin.count('message') + plugin.count('close'), 0);
});

test('computer server: two clients create, join and race over WebSocket', async t => {
  if (typeof WebSocket !== 'function') return t.skip('needs Node 22 or newer');
  const port = await new Promise(r => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
  const proc = spawn(process.execPath, ['server/server.mjs'], { env: { ...process.env, PORT: String(port), ANNOUNCE: '0' }, stdio: ['ignore', 'pipe', 'inherit'] });
  t.after(() => proc.kill());
  await once(proc.stdout, 'data');
  const client = async () => {
    const ws = new WebSocket('ws://127.0.0.1:' + port);
    const got = [];
    ws.onmessage = e => got.push(JSON.parse(e.data));
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    return { ws, got, send: m => ws.send(JSON.stringify(m)), wait: async type => { for (let i = 0; i < 100; i++) { const m = [...got].reverse().find(x => x.t === type); if (m) return m; await tick(20); } throw new Error('no ' + type); } };
  };
  const a = await client(), b = await client();
  a.send({ t: 'create', name: 'Ravi' });
  const code = (await a.wait('lobby')).code;
  b.send({ t: 'join', code, name: 'Sita' });
  assert.equal((await b.wait('lobby')).players.length, 2);
  a.send({ t: 'start', bots: false });
  assert.equal((await b.wait('start')).grid.length, 2);
  a.ws.close(); b.ws.close();
});

test('room rules: the finish grace timer arms again in the second race', async () => {
  const srv = createRoomServer({ finishGrace: 30 });
  const a = conn(srv), b = conn(srv);
  srv.handle(a, { t: 'create', name: 'A' });
  const code = a.last('lobby').code;
  srv.handle(b, { t: 'join', code, name: 'B' });
  for (let race = 1; race <= 2; race++) {
    srv.handle(a, { t: 'start' });
    assert.equal(srv.rooms.get(code).state, 'racing');
    srv.handle(a, { t: 'finish', status: 'finished', time: 60, d: 9000 });   // B never finishes
    await tick(80);
    assert.equal(srv.rooms.get(code).state, 'lobby', `race ${race} should close after the grace time`);
  }
});
