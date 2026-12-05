// Mustang: the Kali Gandaki road north from Jomsom to Kagbeni and on up
// towards Muktinath. Out of Jomsom past the airport (the runway on the right,
// between the road and the river; blue roofs; a Twin Otter taking off beside
// the riders), over the road bridge onto the east bank, then along the wide
// grey gravel bed of the river with its braided silty channels: mani walls,
// chortens, prayer flag poles, the lodges of Eklebhatti. Kagbeni at the
// junction of the rivers: mud-brick houses, the orange-red Kag Chode
// monastery, green barley terraces. Then the climb up the dry valley to the
// finish below the hill of Muktinath. Nilgiri and Dhaulagiri stand behind,
// the Thorong peaks ahead.
//
// References (photos viewed on Wikimedia Commons, Wikipedia):
//   commons.wikimedia.org/wiki/Category:Jomsom_Airport
//   commons.wikimedia.org/wiki/File:Jomsom_Airport_(9415699150).jpg
//   en.wikipedia.org/wiki/Jomsom_Airport (739 x 20 m runway, between NH48 and the river)
//   commons.wikimedia.org/wiki/File:Mustang-Marpha-30-Hauptstrasse-2015-gje.jpg
//   commons.wikimedia.org/wiki/File:Mustang-Marpha-04-Torchoerten-2015-gje.jpg
//   commons.wikimedia.org/wiki/File:Mustang-Marpha-Gompa-10-Innenhof-2015-gje.jpg
//   commons.wikimedia.org/wiki/File:Farming_in_Kagbeni,_Nepal.jpg (mud-brick houses, barley terraces)
//   en.wikipedia.org/wiki/Kagbeni, en.wikipedia.org/wiki/Muktinath
import * as THREE from './vendor/three.module.min.js';
import { makeKit, ILAM_GEO } from './ilam.js';

export const MUSTANG_SPR = {
  thakali: { col: 0.6 }, jterm: { col: 0.6 }, jtower: { col: 0.3 }, jfence: { col: 0.03 }, wsock: { col: 0.03 },
  kani: { col: 0.4 }, mchorten: { col: 0.25, min: 1.6, len: 7 }, gompa: { col: 0.6 }, sbridge: { col: 0 },
  orchard: { col: 0.2 }, poplar: { col: 0.06, min: 1.5, len: 5 }, darchor: { col: 0.04, min: 1.4, len: 6 },
  mules: { col: 0 }, msign: { col: 0.03 }, field: { col: 0 }, shrub: { col: 0, min: 1.4, len: 4 },
  pines: { col: 0 }, kagvillage: { col: 0 }, rbridge: { col: 0 }, terrace: { col: 0 }, kagchode: { col: 0.6 }, pwall: { col: 0.1 }, muktinath: { col: 0 },
};
export const MUSTANG_HIT = { thakali: 9, jterm: 26, jtower: 5, gompa: 15, orchard: 22, kani: 6, mchorten: 3.6, kagchode: 18, pwall: 12 };
export const MUSTANG_BOARDS = ['MARPHA APPLE BRANDY', 'FLY TO JOMSOM', 'MUKTINATH BY JEEP', 'THAKALI KHANA', 'UPPER MUSTANG PERMITS', 'NILGIRI VIEW LODGE', 'KAGBENI APPLE PIE', 'MUSTANG TREKS'];

const NAMES = ['HOTEL NILGIRI VIEW', 'THAKALI KITCHEN', 'JOMSOM GUEST HOUSE', 'TREKKERS LODGE', 'MUSTANG APPLE PIE', 'YAK STEAK HOUSE', 'HOTEL DHAULAGIRI',
  'TIBETAN BREAD', 'MOUNTAIN COFFEE', 'AIRPORT LODGE', 'KALI GANDAKI INN', 'HOTEL MUSTANG'];
const EKLE_NAMES = ['EKLEBHATTI LODGE', 'TEA SHOP', 'APPLE PIE', 'THAKALI KHANA', 'HOTEL WIND'];
const RANI_NAMES = ['HOTEL MUKTINATH', 'BOB MARLEY HOTEL', 'PILGRIM LODGE', 'HOLY LODGE', 'THORONG LA INN', 'MOMO HOUSE'];
const FLAG = ['#2f5fb8', '#f4f2ec', '#c8322d', '#2f8f4e', '#f2c21b'];
const WASH = ['#f2f0ea', '#efebe2', '#f4f1e9', '#ebe5d8'];
const RED = '#6b2a1e', OCHRE = '#a8432a', SLATE = '#5e6a78', GOLD = '#c9a227';

export const MU_RW = 1.12 * 7;
// where things fall along the road, as fractions of its length
export const MU_F = { bridge: 0.175, ekle: 0.43, kag: 0.63, climb: 0.72 };
// Past Eklebhatti the road climbs onto a terrace, so at Kagbeni it runs some
// 22 m above the village, which lies below it on the fan by the river.
export function kagRise(N, i) {
  const a = Math.floor(N * 0.47), b = Math.floor(N * MU_F.kag) - 170;
  const k = Math.min(1, Math.max(0, (i - a) / (b - a)));
  return 22 * k * k * (3 - 2 * k);
}
// Muktinath's hill: a broken scree mound, not a smooth dome, flat on top for the temple
const MU_HILL = (() => {
  const gg = new THREE.SphereGeometry(1, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2), pa = gg.attributes.position, seen = new Map();
  for (let k = 0; k < pa.count; k++) {
    const x = pa.getX(k), y = pa.getY(k), z = pa.getZ(k), key = x.toFixed(3) + ',' + y.toFixed(3) + ',' + z.toFixed(3);
    if (!seen.has(key)) {
      const n = Math.sin(x * 6.3 + 1.1) * Math.cos(z * 5.1 - 0.4) * 0.5 + Math.sin(x * 12 + z * 10) * 0.3;
      const top = Math.min(1, y * 1.15);                          // a level shoulder on top
      const rim = Math.sin(Math.acos(Math.min(1, y)));               // 1 at the foot, 0 at the summit
      seen.set(key, [x * (1 + n * 0.14 * rim), y > 0.02 ? top * (1 + n * 0.12 * rim) : y, z * (1 + n * 0.14 * rim)]);
    }
    const q = seen.get(key); pa.setXYZ(k, q[0], q[1], q[2]);
  }
  gg.computeVertexNormals();
  return gg;
})();
// A wedge, base-anchored: full height at z = -0.5 sloping to nothing at z = +0.5.
const MU_WEDGE = (() => {
  const g = new THREE.BufferGeometry(), v = [];
  const A = [-0.5, 1, -0.5], B = [0.5, 1, -0.5], C = [-0.5, 0, -0.5], D = [0.5, 0, -0.5], E = [-0.5, 0, 0.5], F = [0.5, 0, 0.5];
  for (const t of [[A, E, F], [A, F, B], [A, C, E], [B, F, D], [A, B, D], [A, D, C], [C, D, F], [C, F, E]]) for (const p of t) v.push(...p);
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
})();
const hash = n => { const h = Math.sin(n * 91.3 + 7.7) * 43758.5453; return h - Math.floor(h); };
const sm01 = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

export function placeMustangLandmarks(segs, N, finishI, R) {
  const keep = s => s.type === 'milestone' || s.type === 'banner' || s.type === 'chev';
  const clear = (i0, i1, side) => {
    for (let i = Math.max(0, i0); i <= Math.min(N - 1, i1); i++)
      segs[i].sprites = segs[i].sprites.filter(s => keep(s) || (side && Math.sign(s.off) !== side));
  };
  const put = (i, s) => { if (i > 18 && i < N - 2) segs[i].sprites.push(s); };
  const at = f => Math.floor(N * f);
  const a0 = 40, a1 = 40 + 616;                 // the runway, 739 m
  const bc = at(MU_F.bridge), ek = at(MU_F.ekle), kg = at(MU_F.kag), cl = at(MU_F.climb);
  // Which side the river runs: on the right out of Jomsom (beyond the
  // airport), under the bridge, then on the left up to Kagbeni, where the
  // Kali Gandaki carries on north and the road turns up the dry side valley.
  // edge: where the level ground ends on the river side, metres from the road centre.
  const wetL = new Float32Array(N + 1), wetR = new Float32Array(N + 1), edge = new Float32Array(N + 1), riverO = new Float32Array(N + 1), open = new Float32Array(N + 1);
  for (let i = 0; i <= N; i++) {
    const k = sm01((i - bc + 45) / 90), under = sm01((47 - Math.abs(i - bc)) / 6);   // open under the whole deck, closed at the abutments
    // round the bridge both banks are riverbed, so the river can cross under it
    // on the diagonal without running into dry ground
    wetR[i] = Math.max(1 - sm01((i - bc - 40) / 60), under);
    wetL[i] = Math.max(sm01((i - bc + 100) / 60), under);                  // past Kagbeni the river carries on north, below the climbing road
    let e = 22;
    const air = sm01(Math.min(i - (a0 - 40), a1 + 40 - i) / 40);
    e = Math.max(e, 22 + 128 * air);
    e = Math.max(e, 22 + 38 * sm01((i - cl) / 200));    // up the climb the road runs along a shelf above the river
    // at Kagbeni the bank drops right at the road edge, so the village below is in view
    e -= 16 * sm01(Math.min(i - (kg - 160), kg + 100 - i) / 25);
    edge[i] = MU_RW + e + (3 - e) * under;
    open[i] = under;
    // the river's centre line, metres left of the road (negative: to the right)
    // at Kagbeni the river swings west round the village's fan
    const fanK = Math.max(0, 1 - Math.abs(i - kg + 10) / 260);
    riverO[i] = (2 * k - 1) * (edge[i] + 175) + 150 * fanK * fanK * (3 - 2 * fanK) + 160 * sm01((i - cl + 100) / 300);   // up the climb, clear of the high bank below the road
  }
  // the random scenery: nothing but boulders out on the gravel bed
  for (let i = 0; i < N; i++) segs[i].sprites = segs[i].sprites.filter(s => {
    if (keep(s) || s.type === 'rock') return true;
    const wet = s.off < 0 ? wetL[i] : wetR[i];
    return wet < 0.5 || Math.abs(s.off) * 7 < edge[i] - 4;
  });

  // Jomsom: lodges and houses on the left, the airport on the right
  clear(0, a1 + 40, 0);
  for (let i = 22; i < a1 + 30; i += 10) {
    put(i, { type: 'thakali', off: -2.2 - R() * 0.08, r: R(), name: R() < 0.55 ? NAMES[(R() * NAMES.length) | 0] : '', blue: true });
    if (R() < 0.7) put(i + 5, { type: 'thakali', off: -3.9 - R() * 0.3, r: R(), back: true, blue: true });
    if (i % 30 === 2) put(i + 5, { type: 'poplar', off: -1.5, r: R() });
  }
  for (let i = a0; i <= a1; i += 9) put(i, { type: 'jfence', off: 1.5 });
  put(a0 + 70, { type: 'jterm', off: 3.4, r: R() });
  put(a0 + 104, { type: 'jtower', off: 3.0 });
  put(a0 + 52, { type: 'msign', off: 1.32, txt: 'JOMSOM AIRPORT' });
  put(a1 - 30, { type: 'wsock', off: 2.0 });
  put(a1 + 60, { type: 'msign', off: -1.35, txt: 'KAGBENI 11 KM  MUKTINATH 22 KM' });
  // the road bridge over the Kali Gandaki onto the east bank
  clear(bc - 50, bc + 50, 0);
  put(bc, { type: 'rbridge', off: 0 });
  for (const k of [-46, 46]) put(bc + k, { type: 'darchor', off: k < 0 ? -1.5 : 1.5, r: R() });
  // Old Jomsom on the east bank
  for (let i = bc + 60; i < bc + 140; i += 12) put(i, { type: 'thakali', off: 2.2 + R() * 0.1, r: R(), stone: R() < 0.5 });
  // the open valley: mani walls, chortens, prayer flag poles, a mule train
  for (let i = bc + 170; i < kg - 140; i += 70 + ((R() * 60) | 0)) {
    if (Math.abs(i - ek) < 60) continue;
    const k = R(), sd = R() < 0.35 ? -1 : 1;
    if (k < 0.35) put(i, { type: 'mani', off: sd * 1.6 });
    else if (k < 0.6) put(i, { type: 'mchorten', off: sd * 1.75, r: R() });
    else put(i, { type: 'darchor', off: sd * 1.5, r: R() });
  }
  put(at(0.3), { type: 'mules', off: 1.42, r: R() });
  // Eklebhatti: a handful of lodges and tea shops on the right
  clear(ek - 50, ek + 50, 1);
  put(ek - 70, { type: 'msign', off: 1.35, txt: 'EKLEBHATTI' });
  for (let i = ek - 36; i < ek + 40; i += 13) put(i, { type: 'thakali', off: 2.2 + R() * 0.1, r: R(), stone: R() < 0.4, name: R() < 0.6 ? EKLE_NAMES[(R() * EKLE_NAMES.length) | 0] : '' });
  put(ek + 52, { type: 'msign', off: 1.35, txt: 'KAGBENI 3 KM  MUKTINATH 14 KM' });
  // Kagbeni: green barley terraces between the road and the river, the gate
  // chorten at the south end, mud-brick houses and towers, Kag Chode above
  // the river, a prayer wheel wall at the north end
  clear(kg - 230, kg + 90, 0);
  put(kg - 240, { type: 'msign', off: 1.35, txt: 'WELCOME TO KAGBENI' });
  put(kg, { type: 'kagvillage', off: 0, r: R() });
  // the lodges along the road at the south end of the village
  const LODGES = ['RED HOUSE LODGE', 'YAK DONALDS', 'NILGIRI VIEW LODGE', 'APPLE PIE BAKERY', 'HOTEL KAGBENI', 'MUSTANG GATEWAY'];
  for (let k = 0; k < 6; k++) put(kg - 95 + k * 11, { type: 'thakali', off: 2.2 + R() * 0.1, r: R(), name: LODGES[k], red: k === 0 });
  put(kg + 62, { type: 'pwall', off: 1.45 });
  put(kg + 40, { type: 'darchor', off: 1.5, r: R() });
  put(kg + 90, { type: 'msign', off: 1.35, txt: 'MUKTINATH 11 KM' });
  // the climb: dry slopes, chortens and prayer flags, a few poplars by the stream
  for (let i = kg + 120; i < finishI - 140; i += 80 + ((R() * 50) | 0)) {
    const k = R(), sd = R() < 0.5 ? -1 : 1;
    if (k < 0.4) put(i, { type: 'mchorten', off: sd * 1.75, r: R() });
    else if (k < 0.7) put(i, { type: 'darchor', off: sd * 1.5, r: R() });
    else put(i, { type: 'poplar', off: sd * 1.6, r: R() });
  }
  put(at(0.86), { type: 'msign', off: 1.35, txt: 'JHARKOT  MUKTINATH 4 KM' });
  // Ranipauwa at the top, and the temple of Muktinath on its hill beyond the finish
  clear(finishI - 90, N, 0);
  for (let i = finishI - 80; i < N - 4; i += 11) {
    if (Math.abs(i - finishI) < 6) continue;
    put(i, { type: 'thakali', off: -2.2 - R() * 0.1, r: R(), stone: true, name: R() < 0.4 ? RANI_NAMES[(R() * RANI_NAMES.length) | 0] : '' });
  }
  put(finishI - 40, { type: 'msign', off: 1.35, txt: 'MUKTINATH TEMPLE' });
  put(N - 3, { type: 'muktinath', off: 0, r: R() });
  // keep the random roadside scenery (boulders, shrubs, flag poles, hoardings)
  // clear of the landmarks, so nothing grows through a house or a chorten
  const GEN = { rock: 3, shrub: 1.2, flags: 1, billboard: 3.5, cliff: 8, chev: 0.6 };
  const LM = { thakali: 7, jterm: 14, jtower: 5, kani: 6, mchorten: 3.5, mani: 4, gompa: 11, orchard: 9, poplar: 2, darchor: 1.5, mules: 4, msign: 2.5, pines: 7, kagchode: 11, pwall: 5, terrace: 16, field: 12 };
  const marks = [];
  for (let i = 0; i < N; i++) for (const q of segs[i].sprites) if (LM[q.type]) marks.push({ z: i * 1.2, x: q.off * 7, r: LM[q.type] });
  marks.sort((p, q) => p.z - q.z);
  for (let i = 0; i < N; i++) {
    const z = i * 1.2;
    segs[i].sprites = segs[i].sprites.filter(q => {
      const rg = GEN[q.type];
      if (!rg) return true;
      const x = q.off * 7;
      let lo = 0, hi = marks.length;
      while (lo < hi) { const m = (lo + hi) >> 1; if (marks[m].z < z - 40) lo = m + 1; else hi = m; }
      for (let k = lo; k < marks.length && marks[k].z < z + 40; k++) {
        const mk = marks[k];
        if (Math.hypot(mk.x - x, mk.z - z) < mk.r + rg + 1) return false;
      }
      return true;
    });
  }
  // and the random pieces clear of each other: the bigger one stays
  const kept = [];
  for (let i = 0; i < N; i++) {
    const z = i * 1.2;
    segs[i].sprites = segs[i].sprites.filter(q => {
      const rg = GEN[q.type];
      if (!rg || q.type === 'chev') { if (rg) kept.push({ z, x: q.off * 7, r: rg }); return true; }
      const x = q.off * 7;
      for (let k = kept.length - 1; k >= 0 && kept[k].z > z - 20; k--) if (Math.hypot(kept[k].x - x, kept[k].z - z) < kept[k].r + rg + 0.5) return false;
      kept.push({ z, x, r: rg });
      return true;
    });
  }
  return { N, air: [a0, a1], edge, wetL, wetR, riverO, open, bridge: bc, ekle: ek, kagbeni: kg, climb: cl, finish: finishI };
}

// The ground across the valley at segment i: [metres from the road centre, height].
// The river side: the level ground, then the bank down to the gravel bed.
// The dry side: the foot of the valley wall rising towards the cliffs.
export function mustangProfile(mu, i, side, y, bed) {
  const RW = MU_RW, wet = side < 0 ? mu.wetL[i] : mu.wetR[i], e = mu.edge[i];
  // the bank falls to the bed at a slope that suits its height (a climbing road stands
  // high above the river); the bed under the gravel sheet sits a little lower so the
  // gravel and water always lie on top
  const dw = Math.max(9, (y - bed) * 1.3), lo = bed - 3;
  // under the bridge deck the ground falls straight from the road edge to the bed
  const yo = y + (lo - y) * mu.open[i];
  const W = [[RW, yo], [e, yo], [e + dw, lo], [e + dw + 60, lo], [e + dw + 120, lo]];
  const D = [[RW, y], [RW + 26, y], [RW + 90, y + 6], [RW + 200, y + 26], [RW + 330, y + 70]];
  return D.map((d, k) => [d[0] + (W[k][0] - d[0]) * wet, d[1] + (W[k][1] - d[1]) * wet]);
}
export function profileAt(pr, w) {
  if (w <= pr[0][0]) return pr[0][1];
  for (let k = 1; k < pr.length; k++) if (w <= pr[k][0]) { const [w0, y0] = pr[k - 1], [w1, y1] = pr[k]; return y0 + (y1 - y0) * (w - w0) / Math.max(1e-6, w1 - w0); }
  return pr[pr.length - 1][1];
}

// Directions across the valley, from a heavily smoothed copy of the road line,
// so wide bands beside the road never fold over themselves on a bend.
export function valleyNormals(N, cx, cz) {
  const pre = (a) => { const q = new Float64Array(N + 2); for (let i = 0; i <= N; i++) q[i + 1] = q[i] + a[i]; return q; };
  const px = pre(cx), pz = pre(cz), W = 260;
  const sx = new Float32Array(N + 1), sz = new Float32Array(N + 1);
  for (let i = 0; i <= N; i++) { const a = Math.max(0, i - W), b = Math.min(N, i + W); sx[i] = (px[b + 1] - px[a]) / (b - a + 1); sz[i] = (pz[b + 1] - pz[a]) / (b - a + 1); }
  const lx = new Float32Array(N + 1), lz = new Float32Array(N + 1);
  for (let i = 0; i <= N; i++) {
    const a = Math.max(0, i - 8), b = Math.min(N, i + 8);
    let fx = sx[b] - sx[a], fz = sz[b] - sz[a];
    const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l;
    lx[i] = fz; lz[i] = -fx;                                   // left of the direction of travel
  }
  return { lx, lz };
}

// Smooth value noise in world metres, for the valley walls
const hash2 = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// ridged: sharp crests and spurs, like the eroded walls of the Kali Gandaki
const ridged = (x, z) => { let s = 0, amp = 0.55, f = 1 / 520; for (let o = 0; o < 4; o++) { s += amp * (1 - Math.abs(vnoise(x * f, z * f) * 2 - 1)) ** 2; amp *= 0.5; f *= 2.1; } return s; };

// The valley walls: one continuous slope of scree and cliff each side,
// rising from behind the roadside (or from across the gravel bed) to bare
// ridges several hundred metres up, cut by gullies and banded with the
// ochre, grey and rust strata of Mustang.
export function buildMustangWalls(mu, api) {
  const { N, cx, cz, cy, bed } = api;
  const { lx, lz } = valleyNormals(N, cx, cz);
  const g = new THREE.Group();
  const STEP = 4, COLS = [0, 0.04, 0.1, 0.18, 0.28, 0.4, 0.55, 0.72, 0.88, 1.0], WIDE = 950;
  const bands = [new THREE.Color('#b39b7a'), new THREE.Color('#a77c5e'), new THREE.Color('#c4ad8a'), new THREE.Color('#8f8274'), new THREE.Color('#b08a66')];
  const scree = new THREE.Color('#bba585'), tmp = new THREE.Color();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: new THREE.Color('#2e2822') });   // softer shadowed faces
  const sm = (arr, r) => { const o = new Float32Array(N + 1); for (let i = 0; i <= N; i++) { let t = 0, n = 0; for (let j = Math.max(0, i - r); j <= Math.min(N, i + r); j += 4) { t += arr[j]; n++; } o[i] = t / n; } return o; };
  for (const side of [1, -1]) {                                   // +1 left, -1 right (left-offset sign)
    const st = new Float32Array(N + 1), base = new Float32Array(N + 1);
    for (let i = 0; i <= N; i++) {
      const wet = side > 0 ? mu.wetL[i] : mu.wetR[i], e = mu.edge[i], o = mu.riverO[i] * side;
      const wStart = Math.max(e + 190, o + 205), dStart = MU_RW + 260;   // tucked under the roadside slope's top
      st[i] = dStart + (wStart - dStart) * wet;
      base[i] = (cy[i] + 40) + (bed[i] - 0.6 - cy[i] - 40) * wet;
    }
    const S = sm(st, 60), B = sm(base, 60);
    const p = [], col = [], ix = [], K = COLS.length;
    let rows = 0;
    for (let i = 0; i <= N; i += STEP, rows++) {
      const H = 260 + 220 * vnoise(i * 0.004 + side * 7, 3.3);         // how high this stretch of wall rises
      for (const u of COLS) {
        const w = S[i] + u * Math.max(350, Math.min(WIDE, 1350 - S[i])), x = cx[i] + lx[i] * w * side, z = cz[i] + lz[i] * w * side;
        const rise = u < 0.04 ? u / 0.04 * 0.02 : 1 - (1 - Math.min(1, (u - 0.04) / 0.6)) ** 2.2;
        const r = ridged(x, z), gully = 0.82 + 0.18 * Math.abs(Math.sin(i * 0.11 + u * 9 + side));
        const y = B[i] + H * rise * (0.55 + 0.75 * r) * (u > 0.1 ? gully : 1);
        p.push(x, y, z);
        const hh = y - B[i];
        if (hh < 25) tmp.copy(scree);
        else { tmp.copy(bands[Math.floor(hh / 38 + vnoise(x / 300, z / 300) * 2) % bands.length]); }
        tmp.offsetHSL(0, 0, (vnoise(x / 90, z / 90) - 0.5) * 0.06);
        col.push(tmp.r, tmp.g, tmp.b);
      }
    }
    for (let r = 0; r < rows - 1; r++) for (let k = 0; k < K - 1; k++) {
      const a = r * K + k, b = a + K;
      if (side > 0) ix.push(a, b, a + 1, a + 1, b, b + 1); else ix.push(a, a + 1, b, a + 1, b + 1, b);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(ix);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    g.add(m);
  }
  return g;
}

// The Kali Gandaki: the gravel bed and its braided channels, and the airport's runway.
export function buildKaliGandaki(mu, api) {
  const { N, cx, cz, bed, lam, gravelTex, waterTex, ribbon, trackPos, SEG } = api;
  const g = new THREE.Group();
  // The river follows the valley, not every bend of the road: a heavily
  // smoothed copy of the road line gives the directions across, so the wide
  // bands never fold over themselves on the inside of a bend. Heights come
  // from the road segment alongside, so the bed falls with the valley.
  const { lx, lz } = valleyNormals(N, cx, cz);
  const band = (cols, mat, uvs, i0 = 0, i1 = N) => {
    const K = cols(i0).length, p = [], u = [], ix = [];
    for (let i = i0; i <= i1; i++) {
      for (const [w, dy] of cols(i)) {
        p.push(cx[i] + lx[i] * w, bed[i] + dy, cz[i] + lz[i] * w);
        u.push(w / uvs, i * 1.2 / uvs);
      }
      if (i < i1) for (let k = 0; k < K - 1; k++) { const a = (i - i0) * K + k, b2 = a + K; ix.push(a, b2, a + 1, a + 1, b2, b2 + 1); }
    }
    const m = new THREE.Mesh(ribbon(p, u, ix), mat);
    m.receiveShadow = true;
    g.add(m);
  };
  // the gravel bed, 400 m wide round the river's line (lower than the land, so hidden under it on the dry side)
  band(i => {
    const o = mu.riverO[i], e = mu.edge[i];
    let lo = o - 200, hi = o + 200;
    if (o > 0) lo = Math.min(lo, e + 2); else hi = Math.max(hi, -e - 2);
    if (mu.wetL[i] > 0.05) hi = Math.max(hi, e + 200);
    if (mu.wetR[i] > 0.05) lo = Math.min(lo, -e - 200);
    return [[lo, 0.02], [hi, 0.02]];
  }, lam('#ffffff', { map: gravelTex }), 10);
  // three channels wandering across the bed, merging and parting
  const wt = waterTex.clone(); wt.needsUpdate = true; wt.repeat.set(1, 1);
  const wmat = new THREE.MeshPhongMaterial({ color: 0x8f9aa0, map: wt, shininess: 70, specular: 0x667788 });
  for (const [k, wd, ph] of [[0, 18, 0.3], [1, 10, 2.2], [2, 7, 4.1]]) {
    band(i => {
      const mid = mu.riverO[i] + 120 * Math.sin(i / (150 + k * 37) + ph) * Math.cos(i / (410 + k * 51) + k) * (1 - Math.max(0, 1 - Math.abs(i - mu.bridge) / 80));
      const half = wd * (0.7 + 0.3 * Math.sin(i / 60 + k * 1.7));
      return [[mid - half, 0.14 + k * 0.01], [mid + half, 0.14 + k * 0.01]];
    }, wmat, 14);
  }
  // the runway: asphalt, 20 m wide, on the level ground to the right of the road
  const [a0, a1] = mu.air, P = { x: 0, y: 0, z: 0, h: 0 };
  trackPos(a0 * SEG, 0, P); const A = { ...P };
  trackPos(a1 * SEG, 0, P); const B = { ...P };
  const c = Math.cos(A.h), s = Math.sin(A.h), rw = 62;
  const ax = A.x + c * rw, az = A.z + s * rw, bx = B.x + c * rw, bz = B.z + s * rw;
  const len = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az);
  // the runway and its centre line follow the ground's gentle grade
  const strip = (w0, w1, dy, mat) => {
    const p = [], u = [], ix = [];
    for (let i = a0, k = 0; i <= a1; i++, k++) {
      const h = api.hd[i], hc = Math.cos(h), hs = Math.sin(h);
      for (const w of [w0, w1]) p.push(cx[i] + hc * w, api.cy[i] + dy, cz[i] + hs * w), u.push(w / 20, i * 1.2 / 20);
      if (i < a1) ix.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
    }
    const m = new THREE.Mesh(ribbon(p, u, ix), mat); m.receiveShadow = true; g.add(m);
  };
  strip(rw - 10, rw + 10, 0.08, lam('#5d5d5a'));
  strip(rw - 0.3, rw + 0.3, 0.11, lam('#e8e6dc'));
  for (const e of [-1, 1]) strip(rw + e * 9.6 - (e > 0 ? 0.4 : 0), rw + e * 9.6 + (e < 0 ? 0.4 : 0), 0.11, lam('#e8e6dc'));
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(24, 70).rotateX(-Math.PI / 2), lam('#77746c'));
  trackPos((a0 + 75) * SEG, 0, P);
  apron.position.set(P.x + Math.cos(P.h) * 40, P.y + 0.05, P.z + Math.sin(P.h) * 40); apron.rotation.y = -P.h; apron.receiveShadow = true;
  g.add(apron);
  mu.runway = { ax, az, bx, bz, len, y0: api.cy[a0] + 0.08, y1: api.cy[a1] + 0.08, ux: (bx - ax) / len, uz: (bz - az) / len };
  return { g, flow: wt };
}

// The Twin Otters of Jomsom: high wings, fixed wheels, white with a red tail.
// One takes off up the runway as the race starts, beside the riders; the
// next lands from the far end a little later.
export function makeMustangLife(mu, api) {
  const { lam } = api;
  const g = new THREE.Group();
  const otter = () => {
    const p = new THREE.Group(), white = lam('#f2f2ee'), red = lam('#c8322d'), dark = lam('#2b2b2b');
    const fus = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.8, 13), white); fus.position.y = 1.6; p.add(fus);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.3, 1.6), white); nose.position.set(0, 1.5, -7.2); p.add(nose);
    const cock = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 1.4), dark); cock.position.set(0, 2.3, -5.9); p.add(cock);
    const line = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.3, 12.6), red); line.position.set(0, 1.5, 0); p.add(line);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(19.8, 0.32, 2.0), white); wing.position.set(0, 2.62, -2.6); p.add(wing);
    for (const sd of [-1, 1]) {
      const eng = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 3.4), white); eng.position.set(sd * 3.1, 2.35, -3.6); p.add(eng);
      const prop = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.08), dark); prop.position.set(sd * 3.1, 2.35, -5.35); p.add(prop);
      p.userData[sd < 0 ? 'pl' : 'pr'] = prop;
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.6, 0.25), white); strut.position.set(sd * 2.2, 1.6, -2.3); strut.rotation.z = sd * 0.75; p.add(strut);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, 0.2), white); leg.position.set(sd * 1.3, 0.55, -1.8); leg.rotation.z = sd * 0.5; p.add(leg);
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 10).rotateZ(Math.PI / 2), dark); wh.position.set(sd * 1.6, 0.42, -1.8); p.add(wh);
    }
    const nw = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.24, 10).rotateZ(Math.PI / 2), dark); nw.position.set(0, 0.3, -6.4); p.add(nw);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 3.2), white); tail.position.set(0, 2.0, 7.8); p.add(tail);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.2, 2.6), red); fin.position.set(0, 3.6, 8.6); fin.rotation.x = -0.3; p.add(fin);
    const stab = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.2, 1.6), white); stab.position.set(0, 2.5, 8.9); p.add(stab);
    for (let k = 0; k < 6; k++) { const w = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.42, 0.5), dark); w.position.set(0, 2.05, -3.8 + k * 1.3); p.add(w); }
    p.traverse(o => { o.castShadow = false; });
    return p;
  };
  const planes = [otter(), otter()];
  for (const p of planes) g.add(p);
  let t = 0;
  return {
    g,
    step(dt) {
      const rw = mu.runway;
      if (!rw) return;
      t += dt;
      const yaw = Math.atan2(-rw.ux, -rw.uz);
      // the take-off: a short wait, then the roll up the runway, rotating at 60% and climbing away over the river
      {
        const p = planes[0], k = (t - 2.5) % 70, tt = Math.max(0, k);
        const along = Math.min(tt * tt * 1.6, 380) + Math.max(0, tt - 15.4) * 45;
        const alt = along > rw.len * 0.55 ? (along - rw.len * 0.55) * 0.16 : 0;
        p.position.set(rw.ax + rw.ux * along, rw.y0 + (rw.y1 - rw.y0) * Math.min(1, Math.max(0, along / rw.len)) + alt, rw.az + rw.uz * along);
        p.rotation.set(alt > 0 ? 0.1 : 0, yaw, 0, 'YXZ');
        p.visible = k < 40;
      }
      // the landing, from the far end, back down the runway
      {
        const p = planes[1], k = ((t + 30) % 70) / 40;
        const along = rw.len + 1600 - Math.min(k, 1) * (1600 + rw.len * 0.75);
        const alt = Math.max(0, (along - rw.len) * 0.09);
        p.position.set(rw.ax + rw.ux * along, rw.y0 + (rw.y1 - rw.y0) * Math.min(1, Math.max(0, along / rw.len)) + alt, rw.az + rw.uz * along);
        p.rotation.set(alt > 0 ? -0.05 : 0, yaw + Math.PI, 0, 'YXZ');
        p.visible = k < 1;
      }
      for (const p of planes) { if (p.userData.pl) { p.userData.pl.rotation.z += dt * 40; p.userData.pr.rotation.z -= dt * 40; } }
    },
  };
}

// The mountains round the valley, as a ring of terrain: the Thorong peaks
// ahead over Muktinath, the bare ochre ranges of upper Mustang ahead left,
// Nilgiri's snow wall behind right and Dhaulagiri and Tukuche Peak behind left.
// Angles are world angles: the road runs roughly toward -z (a = -pi/2).
const PK = [
  // [angle from ahead, + is right (radians), distance, height, radius, sharpness]
  [0.24, 2900, 880, 800, 1.5],      // Thorong Peak, ahead over Muktinath
  [0.45, 2350, 960, 820, 1.5],      // Yakawa Kang
  [0.7, 2700, 1000, 850, 1.6],      // Khatung Kang
  [-0.45, 3050, 760, 900, 1.4],     // the Damodar peaks, far ahead left over upper Mustang
  [2.36, 1850, 980, 900, 1.5],      // Nilgiri North, behind right over Jomsom
  [2.62, 2350, 1060, 900, 1.6],     // Nilgiri Central
  [2.81, 2850, 1000, 850, 1.6],     // Nilgiri South
  [-2.78, 3100, 1250, 1100, 1.7],   // Dhaulagiri I, behind left
  [-2.52, 2700, 980, 800, 1.5],     // Dhaulagiri's east ridge
  [-2.09, 2250, 900, 750, 1.5],     // Tukuche Peak
];
const adiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
// The ring is fixed in the world, centred on the middle of the route and
// starting beyond the valley walls, so it shows true parallax as the rider
// moves instead of sliding along with the camera.
export function makeMustangRange(haze, fogC) {
  const NA = 540, NR = 76, RH0 = 3300, RH1 = 6500, HS = 1.8;
  const P = PK.map(([da, r, h, rad, k]) => { const a = -Math.PI / 2 + da, rr = 3700 + (r - 1850) * 1.5; return { x: Math.cos(a) * rr, z: Math.sin(a) * rr, h: h * HS, rad: rad * 1.8, k }; });
  const H = (x, z, a, rho) => {
    let h = 0;
    // the near ranges all round: bare, rounded, fluted with scree
    // starting low just beyond the valley floor, so no bare floor shows between the land and the ranges
    const fb = Math.sin(Math.PI * Math.min(1, Math.max(0, (rho - RH0) / 2200)));
    h = fb * HS * (240 + 90 * Math.sin(a * 7 + 1) + 50 * Math.sin(a * 19) + 30 * Math.abs(Math.sin(a * 61)));
    // the snow wall linking the Nilgiris, behind right
    const da = a + Math.PI / 2;
    const wall = Math.max(0, 1 - Math.abs(rho - 4500) / 800) * Math.max(0, 1 - Math.abs(adiff(da, 2.59)) / 0.42);
    h = Math.max(h, wall * HS * (700 + 60 * Math.abs(Math.sin(a * 53)) + 40 * Math.sin(a * 17)));
    for (const p of P) {
      const dx = x - p.x, dz = z - p.z, c = Math.cos(p.k * 3), s = Math.sin(p.k * 3);
      const u = Math.abs(dx * c + dz * s), v = Math.abs(-dx * s + dz * c);
      const d = Math.pow(Math.pow(u, 1.3) + Math.pow(v, 1.3), 1 / 1.3) / p.rad;
      if (d < 1) h = Math.max(h, p.h * Math.pow(1 - d, p.k));
    }
    h += h * 0.04 * Math.sin(x / 41 + z / 57) * Math.sin(x / 29 - z / 21);
    return h;
  };
  const rowRho = j => RH0 + (RH1 - RH0) * Math.pow(j / NR, 1.2);
  const pos = [], hs = [];
  for (let j = 0; j <= NR; j++) for (let i = 0; i <= NA; i++) {
    const a = -Math.PI + 2 * Math.PI * i / NA, rho = rowRho(j);
    const x = Math.cos(a) * rho, z = Math.sin(a) * rho;
    const h = j === 0 || j === NR ? -80 : H(x, z, a, rho);
    pos.push(x, h - 40, z); hs.push(h);
  }
  const idx = [];
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) {
    const a = j * (NA + 1) + i, b = a + NA + 1;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  let geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo = geo.toNonIndexed();
  geo.computeVertexNormals();
  const p = geo.attributes.position, nrm = geo.attributes.normal, cols = [];
  const snow = new THREE.Color('#f4f6f8'), ochre = new THREE.Color('#b39a78'), grey = new THREE.Color('#9a8e7e'), pine = new THREE.Color('#3b4a33');
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k), y = (p.getY(k) + 40) / HS, z = p.getZ(k), rho = Math.hypot(x, z), a = Math.atan2(z, x) + Math.PI / 2;
    const steep = 1 - nrm.getY(k), n = 0.5 + 0.5 * Math.sin(x / 90 + z / 70);
    let c;
    if (y > 430 + 110 * n && (steep < 0.985 || y > 650)) c = snow.clone();
    else if (y > 360 + 100 * n) c = grey.clone().lerp(snow, 0.45);
    else c = ochre.clone().lerp(grey, n);
    // dark pine slopes under the Nilgiris
    if (y < 420 && Math.abs(adiff(a, 2.59)) < 0.5 && rho > 3800) c.lerp(pine, 0.55);
    // the foot of the ranges fades into the haze over the valley floor
    if (fogC) c.lerp(fogC, Math.max(0, 1 - y / 160) * 0.7);
    const isSnow = c.r > 0.9;
    if (!isSnow) c.multiplyScalar(0.85 + 0.25 * (1 - steep));
    c.lerp(haze, (isSnow ? 0.08 : 0.2) + (rho - RH0) / 9000);
    cols.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false, emissive: new THREE.Color('#40444c') }));
}

// One Mustang piece. Returns false for types it does not know.
export function mustangPiece(s, d, P, ry, api) {
  const { b, M, G, col, tint, lam } = api;
  const { r, Q, gy, box, boxC, cyl, geo, sign, plinth, sunk, F, faceRy } = makeKit(s, d, P, ry, api);
  const sph = (lx, y, lz, sx, sy, sz, c) => b('mu-sph', G.sph, tint).add(M(Q, ry, lx, y, lz, sx, sy, sz), col(c));
  const cone = (lx, y, lz, sx, sy, sz, c) => b('mu-cone', ILAM_GEO.cone8, tint).add(M(Q, ry, lx, y, lz, sx, sy, sz), col(c));
  const away = -F;
  // a vertical strip of prayer flags on a tall pole
  const darchor = (lx, y, lz, h, k) => {
    cyl(lx, y, lz, 0.16, h, 0.16, '#efe9dc');
    cone(lx, y + h, lz, 0.4, 0.6, 0.4, GOLD);
    for (let j = 0; j < 7; j++) box(lx, y + h - 0.6 - j * 0.62, lz + 0.5, 0.03, 0.56, 0.9, FLAG[(j + k) % 5]);
  };
  // a Mustang chorten: whitewashed, the body painted in vertical bands of red ochre, white and slate
  const chorten = (lx, lz, k) => {
    const y = plinth(lx, lz, 3.4 * k, 3.4 * k, 0.15, '#9a8e7c');
    box(lx, y, lz, 3.0 * k, 0.9 * k, 3.0 * k, '#f2f0ea');
    box(lx, y + 0.9 * k, lz - 0.83 * k, 2.5 * k, 1.5 * k, 0.83 * k, OCHRE);
    box(lx, y + 0.9 * k, lz, 2.5 * k, 1.5 * k, 0.84 * k, '#f2f0ea');
    box(lx, y + 0.9 * k, lz + 0.83 * k, 2.5 * k, 1.5 * k, 0.83 * k, SLATE);
    box(lx, y + 2.4 * k, lz, 1.9 * k, 0.28 * k, 1.9 * k, OCHRE);
    sph(lx, y + 3.0 * k, lz, 1.8 * k, 1.4 * k, 1.8 * k, '#f2f0ea');
    box(lx, y + 3.6 * k, lz, 0.7 * k, 0.4 * k, 0.7 * k, OCHRE);
    cone(lx, y + 3.95 * k, lz, 0.55 * k, 1.5 * k, 0.55 * k, GOLD);
  };
  const appleTree = (lx, y, lz, k) => {
    cyl(lx, y, lz, 0.28 * k, 1.5 * k, 0.28 * k, '#5a4434');
    sph(lx, y + 2.4 * k, lz, 3.0 * k, 2.3 * k, 3.0 * k, '#4f7f34');
    for (const [ax, ay, az] of [[0.9, 2.2, 0.6], [-0.7, 2.6, -0.8], [0.2, 3.1, -1.0], [-1.0, 2.0, 0.9]]) sph(lx + ax * k, y + ay * k, lz + az * k, 0.3, 0.3, 0.3, '#c0392b');
  };

  switch (s.type) {
    case 'thakali': {
      // a Thakali house: stone and mud under thick whitewash, a flat earth roof
      // with firewood stacked along its edges, small windows in dark red-brown
      // frames (blue on the new Jomsom lodges), a prayer flag pole on the roof
      const W = s.back ? 9 : 8.4, Lg = 9, fh = 2.9;
      const floors = (s.name ? 3 : 2) + (r > 0.8 ? 1 : 0) - (s.stone && r < 0.5 ? 1 : 0);
      const wall = s.red ? '#a8322a' : s.mud ? ['#a89880', '#b3a28a', '#9c8c76'][(r * 7 | 0) % 3] : s.stone ? ['#b1a28c', '#a89880', '#bba98f'][(r * 7 | 0) % 3] : WASH[(r * 11 | 0) % WASH.length];
      const frame = s.blue ? (r > 0.4 ? '#2a5fa8' : RED) : s.mud ? '#3a2a1e' : RED;
      const base = plinth(0, 0, W + 0.6, Lg + 0.6, 0.2, '#8d8272');
      const H = floors * fh, fx = F * (W / 2);
      box(0, base, 0, W, H, Lg, wall);
      box(0, base, 0, W + 0.06, 0.8, Lg + 0.06, '#9a8e7c');
      for (let k = 0; k < floors; k++) {
        const y = base + k * fh;
        for (const z of [-Lg / 2 + 1.6, 0, Lg / 2 - 1.6]) {
          if (k === 0 && z === 0) {
            box(fx + F * 0.04, y, z, 0.1, 2.1, 1.2, frame);
            box(fx + F * 0.08, y, z, 0.06, 1.95, 0.95, s.blue ? '#7a5a3a' : '#4a2a1e');
            continue;
          }
          box(fx + F * 0.04, y + 0.95, z, 0.08, 1.25, 1.1, frame);
          box(fx + F * 0.08, y + 1.05, z, 0.06, 1.05, 0.85, '#1f2226');
          box(fx + F * 0.15, y + 2.25, z, 0.3, 0.12, 1.4, frame);
        }
      }
      const top = base + H;
      box(0, top, 0, W + 0.4, 0.22, Lg + 0.4, '#5f4c3a');                 // the twig and earth eave
      // firewood along the road side and both ends, about a metre high
      box(fx - F * 0.35, top + 0.22, 0, 0.7, 0.55, Lg, '#6e6255');
      box(fx - F * 0.35, top + 0.77, 0, 0.66, 0.45, Lg - 0.3, '#7d6a54');
      for (const sd of [-1, 1]) {
        box(0, top + 0.22, sd * (Lg / 2 - 0.35), W - 1.4, 0.55, 0.7, '#6e6255');
        box(0, top + 0.77, sd * (Lg / 2 - 0.35), W - 1.8, 0.4, 0.66, '#5e5244');
      }
      for (let z = -Lg / 2 + 0.6; z < Lg / 2; z += 0.9) box(fx + F * 0.02, top + 0.3 + ((z * 7) & 1) * 0.35, z, 0.08, 0.2, 0.2, '#a08a6a');
      darchor(-F * (W / 2 - 0.7), top + 0.22, Lg / 2 - 0.8, 3.2, (r * 5) | 0);
      if (s.tower) { box(-F * 1.5, top + 0.2, -Lg / 4, 4, 4.5, 4, '#8e7e68'); box(-F * 1.5, top + 4.7, -Lg / 4, 4.4, 0.25, 4.4, '#5f4c3a'); }
      if (s.name) sign('mun' + s.name, s.name, { w: 1024, h: 160, bg: '#fbf6ea', fg: frame, size: 92, border: frame }, fx + F * 0.08, base + fh + 0.35, 0, Lg - 1.4, 0.75, faceRy);
      return true;
    }
    case 'jterm': {
      // Jomsom Airport: a long low building under bright blue corrugated roofs,
      // a covered gate onto the apron, and the name board on the road side
      const W = 11, Lg = 26;
      const base = plinth(0, 0, W + 1, Lg + 1, 0.3, '#8d8272');
      box(0, base, 0, W, 4.2, Lg, '#ece6d6');
      box(0, base + 4.2, 0, W, 2.8, Lg * 0.5, '#ece6d6');
      geo('prism', ILAM_GEO.prism, 0, base + 4.2, Lg * 0.3, W + 0.8, 1.4, Lg * 0.42, '#2a5fa8');
      geo('prism', ILAM_GEO.prism, 0, base + 4.2, -Lg * 0.3, W + 0.8, 1.4, Lg * 0.42, '#2a5fa8');
      geo('prism', ILAM_GEO.prism, 0, base + 7.0, 0, W + 0.8, 1.6, Lg * 0.54, '#2a5fa8');
      for (let z = -Lg / 2 + 1.5; z < Lg / 2 - 1; z += 2.6) {
        box(F * (W / 2 + 0.03), base + 1.1, z, 0.08, 1.6, 1.6, '#2a5fa8');
        box(F * (W / 2 + 0.06), base + 1.2, z, 0.06, 1.4, 1.4, '#2a3640');
        box(away * (W / 2 + 0.03), base + 1.1, z, 0.08, 1.6, 1.6, '#2a5fa8');
      }
      box(F * (W / 2 + 0.05), base, 0, 0.12, 2.6, 2.6, '#3a2a1e');
      sign('mu-jom', 'JOMSOM AIRPORT', { w: 1024, h: 160, bg: '#f4f1e6', fg: '#1f4f8f', size: 96, border: '#1f4f8f' }, F * (W / 2 + 0.08), base + 5.4, 0, 9, 1.3, faceRy);
      return true;
    }
    case 'jtower': {
      const y = plinth(0, 0, 4.4, 4.4, 0.2, '#8d8272');
      box(0, y, 0, 3.6, 8, 3.6, '#ece6d6');
      box(0, y + 8, 0, 4.4, 2.2, 4.4, '#2a3640');
      box(0, y + 10.2, 0, 4.8, 0.3, 4.8, '#2a5fa8');
      cyl(0, y + 10.5, 0, 0.08, 3, 0.08, '#d0d0d0');
      return true;
    }
    case 'jfence': {
      const y = gy(0, 0);
      for (const z of [-5.4, 0]) cyl(0, y, z, 0.1, 2.2, 0.1, '#7a7a76');
      for (const h of [0.6, 1.3, 2.0]) box(0, y + h, -2.7, 0.04, 0.04, 10.8, '#9a9a96');
      return true;
    }
    case 'wsock': {
      const y = gy(0, 0);
      cyl(0, y, 0, 0.12, 6, 0.12, '#d8d8d4');
      boxC(away * 1.0, y + 5.8, 0, 2.0, 0.6, 0.6, '#e8662a');
      boxC(away * 2.2, y + 5.75, 0, 1.4, 0.45, 0.45, '#f2f2ee');
      return true;
    }
    case 'kani': {
      // Marpha's gate chorten: a whitewashed block over the village lane with a
      // low arched passage in a carved maroon frame, a flat slab roof with a
      // dark eave, and a small chorten with a gold finial on top
      const y = plinth(0, 0, 6, 5, 0.2, '#9a8e7c');
      for (const z of [-1.9, 1.9]) box(0, y, z, 5, 3.2, 1.6, '#f2f0ea');
      box(0, y + 3.2, 0, 5, 1.8, 5.4, '#f2f0ea');
      box(0, y + 2.4, 0, 5.04, 0.6, 2.4, RED);
      for (const z of [-1.15, 1.15]) box(0, y, z, 5.04, 2.5, 0.12, RED);
      box(0, y + 5.0, 0, 5.6, 0.25, 6.0, '#4a3a2c');
      box(0, y + 5.25, 0, 2.4, 0.9, 2.4, '#f2f0ea');
      sph(0, y + 6.4, 0, 1.6, 1.3, 1.6, '#f2f0ea');
      cone(0, y + 6.9, 0, 0.45, 1.3, 0.45, GOLD);
      darchor(F * 0.5, y, 3.6, 7.5, 2);
      return true;
    }
    case 'mchorten':
      chorten(0, 0, 0.9 + r * 0.25);
      return true;
    case 'mani': {
      // a mani wall: dry stone, capped with carved slates, chortens at the ends
      const y = sunk(0, 0, 2);
      box(0, y, 0, 1.6, 1.4, 11, '#9b8f7f');
      box(0, y + 1.4, 0, 1.9, 0.22, 11.4, '#5e6a78');
      for (let z = -4.8; z <= 4.8; z += 0.8) box(F * 0.82, y + 0.5, z, 0.04, 0.55, 0.6, (z * 5 & 1) ? '#c9c2b2' : '#7d7466');
      chorten(0, -6.6, 0.55); chorten(0, 6.6, 0.55);
      return true;
    }
    case 'darchor': {
      const y = sunk(0, 0, 0.5);
      box(0, y - 0.3, 0, 1.4, 0.8, 1.4, '#9b8f7f');
      darchor(0, y + 0.5, 0, 8 + r * 3, (r * 5) | 0);
      return true;
    }
    case 'gompa': {
      // a Mustang monastery: a white hall with a maroon band under the roof,
      // maroon pillars and window frames, gold roof ornaments, reached by a
      // long white stair from the road
      const k = s.small ? 0.7 : 1, W = 12 * k, Lg = 15 * k;
      const y = plinth(0, 0, W + 2, Lg + 2, 0.4, '#8d8272');
      box(0, y, 0, W, 6.5 * k, Lg, '#f2f0ea');
      box(0, y + 5.4 * k, 0, W + 0.1, 1.1 * k, Lg + 0.1, '#7a2618');
      box(0, y + 6.5 * k, 0, W + 0.5, 0.3, Lg + 0.5, '#4a3a2c');
      box(away * 1.5 * k, y + 6.8 * k, 0, W * 0.5, 2.8 * k, Lg * 0.5, '#f2f0ea');
      box(away * 1.5 * k, y + 8.6 * k, 0, W * 0.5 + 0.1, 1.0 * k, Lg * 0.5 + 0.1, '#7a2618');
      box(away * 1.5 * k, y + 9.6 * k, 0, W * 0.5 + 0.5, 0.25, Lg * 0.5 + 0.5, '#4a3a2c');
      const fx = F * (W / 2);
      box(fx + F * 0.6, y, 0, 1.2, 3.2 * k, 5 * k, '#7a2618');                    // the porch
      for (const z of [-2.2 * k, 2.2 * k]) box(fx + F * 1.1, y, z, 0.4, 3.2 * k, 0.4, '#7a2618');
      box(fx + F * 0.65, y + 3.2 * k, 0, 1.4, 0.3, 5.4 * k, '#3f6e4a');
      for (const z of [-Lg / 2 + 2, -Lg / 4, Lg / 4, Lg / 2 - 2]) {
        box(fx + F * 0.04, y + 3.4 * k, z, 0.08, 1.3, 1.1, '#2a1a14');
        box(fx + F * 0.06, y + 3.2 * k, z, 0.06, 0.2, 1.5, '#7a2618');
      }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(sx * (W / 2 - 0.4), y + 6.8 * k, sz * (Lg / 2 - 0.4), 0.5, 1.4 * k, 0.5, GOLD);
      cyl(away * 1.5 * k, y + 9.85 * k, 0, 0.9, 0.5, 0.9, GOLD);
      cone(away * 1.5 * k, y + 10.3 * k, 0, 0.7, 1.6 * k, 0.7, GOLD);
      // the stair down towards the road, with prayer wheel niches under red roofs along one side
      const n = 28, x0 = fx + F * 1.4, x1 = F * (Math.abs(s.off) * 7 - MU_RW - 3);
      const len = Math.abs(x1 - x0);
      for (let j = 0; j < n; j++) {
        const t = j / n, lx = x0 + F * len * t, yy = Math.min(y, Math.max(gy(lx, 0), y - (y - gy(x0 + F * len, 0)) * t));
        box(lx, yy - 2, 0, len / n + 0.05, 2.25, 3, '#f2f0ea');
        if (j % 3 === 0) { box(lx, yy + 0.2, 2.1, len / n * 2.6, 1.3, 0.9, '#d8d2c4'); box(lx, yy + 1.5, 2.1, len / n * 2.8, 0.2, 1.1, '#9c2a1c'); }
      }
      return true;
    }
    case 'sbridge': {
      // a steel suspension bridge across the gravel bed: lattice towers at each
      // end, sagging cables and deck, prayer flags strung along the cables
      const y0 = gy(0, 0), span = 150, sag = 2.4;
      for (const e of [0, 1]) {
        const lx = away * span * e, yb = e ? y0 : y0;
        for (const z of [-1.2, 1.2]) cyl(lx, yb, z, 0.25, 5.5, 0.25, '#56606a');
        box(lx, yb + 5.3, 0, 0.3, 0.3, 2.8, '#56606a');
        box(lx - away * 1.2, yb - 0.5, 0, 3, 1.2, 3.6, '#9b8f7f');
      }
      const n = 30;
      for (let j = 0; j < n; j++) {
        const t0 = j / n, t1 = (j + 1) / n, tm = (t0 + t1) / 2;
        const dy = -sag * 4 * tm * (1 - tm), cdy = -(sag + 3) * 4 * tm * (1 - tm) + 5.3, lx = away * span * tm, seg = span / n;
        box(lx, y0 + dy - 0.1, 0, seg + 0.05, 0.12, 1.6, '#6b6b66');
        for (const z of [-1.2, 1.2]) {
          box(lx, y0 + cdy, z, seg + 0.05, 0.06, 0.06, '#3a3a38');
          box(lx, y0 + dy, z, 0.04, cdy - dy, 0.04, '#5a5a56');
          if (j % 2) box(lx, y0 + cdy - 0.45, z, 0.6, 0.5, 0.02, FLAG[j % 5]);
        }
      }
      return true;
    }
    case 'orchard': {
      // a walled apple orchard: dry-stone wall, rows of small apple trees
      const y = sunk(0, 0, 6), Lg = 22, W = 14;
      for (const sd of [-1, 1]) box(0, y, sd * Lg / 2, W, 1.1, 0.5, '#a3968a');
      for (const sd of [-1, 1]) box(sd * W / 2, y, 0, 0.5, 1.1, Lg, '#a3968a');
      for (let ix = 0; ix < 3; ix++) for (let iz = 0; iz < 5; iz++) appleTree(-W / 2 + 2.4 + ix * 4.6, y, -Lg / 2 + 2.4 + iz * 4.3, 0.85 + ((ix * 7 + iz * 3 + r * 10) % 3) * 0.1);
      return true;
    }
    case 'field': {
      // a terraced field of barley, green, or buckwheat in flower, pink, behind a stone wall
      const y = sunk(0, 0, 6), Lg = 22, W = 16;
      box(0, y, 0, W, 0.5, Lg, r < 0.6 ? '#6f9a34' : '#c98f9a');
      for (const sd of [-1, 1]) box(0, y, sd * Lg / 2, W, 0.9, 0.5, '#a3968a');
      box(F * W / 2, y, 0, 0.5, 0.9, Lg, '#a3968a');
      return true;
    }
    case 'poplar': {
      // tall slim poplars and willows of the villages, some turned yellow
      const y = sunk(0, 0, 0.8), k = 0.85 + r * 0.4, c = r < 0.35 ? '#d6b23a' : r < 0.8 ? '#6f8f3a' : '#8f9a3a';
      cyl(0, y, 0, 0.32 * k, 3 * k, 0.32 * k, '#6e6656');
      sph(0, y + 7.5 * k, 0, 2.4 * k, 10 * k, 2.4 * k, c);
      return true;
    }
    case 'shrub': {
      const y = sunk(0, 0, 1);
      for (const [x, z, k] of [[0, 0, 1], [0.9, 0.6, 0.7], [-0.7, -0.5, 0.6]]) sph(x, y + 0.4 * k, z, 1.8 * k, 1.1 * k, 1.8 * k, r < 0.5 ? '#55623c' : '#6b7442');
      return true;
    }
    case 'pines': {
      for (let j = 0; j < 6; j++) {
        const lx = away * (j % 3) * 6, lz = (j - 2.5) * 5, y = sunk(lx, lz, 1), k = 0.9 + ((j * 7 + r * 10) % 4) * 0.12;
        cyl(lx, y, lz, 0.35 * k, 2 * k, 0.35 * k, '#4a3a2c');
        cone(lx, y + 1.5 * k, lz, 3.4 * k, 8 * k, 3.4 * k, '#2f4a2a');
      }
      return true;
    }
    case 'mules': {
      // a mule train: brown and grey mules nose to tail with loads and red head plumes, and the muleteer
      const y = gy(0, 0);
      for (let j = 0; j < 5; j++) {
        const z = -6 + j * 2.6, c = ['#5a4434', '#7a6a5a', '#3e342c', '#8a7058', '#5e5248'][j];
        box(0, y + 0.8, z, 0.55, 0.65, 1.5, c);
        for (const [lx, lz] of [[-0.18, -0.6], [0.18, -0.6], [-0.18, 0.6], [0.18, 0.6]]) box(lx, y, z + lz, 0.12, 0.85, 0.12, c);
        boxC(0, y + 1.55, z - 0.95, 0.3, 0.7, 0.35, c, -0.6);
        box(0, y + 1.65, z - 1.35, 0.28, 0.3, 0.55, c);
        sph(0, y + 2.05, z - 1.15, 0.32, 0.4, 0.32, '#c8322d');
        for (const sd of [-1, 1]) box(sd * 0.42, y + 0.85, z + 0.1, 0.3, 0.55, 0.9, j % 2 ? '#8a6a3a' : '#3f5f8f');
      }
      box(0, y, 8, 0.4, 1.0, 0.3, '#3a3a44');
      box(0, y + 1.0, 8, 0.5, 0.65, 0.3, '#8a2a2a');
      sph(0, y + 1.85, 8, 0.28, 0.32, 0.28, '#7a5236');
      return true;
    }
    case 'rbridge': {
      // The Kali Gandaki bridge at Jomsom (opened 2017): a grey reinforced
      // concrete girder bridge, two long spans on one round pier, low over the
      // water, railings on yellow posts, plain abutments with wing walls and
      // gabion baskets of river stones along the banks.
      // Upstream stands the old suspension footbridge it replaced, still in use.
      const y = gy(0, 0), bedY = gy(MU_RW + 24, 0) + 3, L = 104, Wd = 2 * MU_RW + 1.2;
      const grey = '#a8a49b', dark = '#8d897f';
      // The deck follows the road's grade in 4 m pieces, its top just under the
      // road surface so the bike rides on the road and never sinks into the slab.
      const SL = 4, NS = Math.round((L + 4) / SL);
      for (let k = 0; k < NS; k++) {
        const z = -L / 2 - 2 + (k + 0.5) * SL, yz = gy(0, z);
        box(0, yz - 0.76, z, Wd, 0.7, SL + 0.05, grey);                        // deck slab
        if (Math.abs(z) < L / 2) for (const gx of [-0.75, -0.25, 0.25, 0.75]) box(gx * (Wd - 2), yz - 3.1, z, 1.0, 2.45, SL + 0.05, dark);   // girders
      }
      for (const z of [-L / 2, 0, L / 2]) box(0, gy(0, z) - 3.4, z, Wd - 0.6, 2.7, 1.2, dark);              // cross beams
      // the pier: a squat round column under a cap beam
      box(0, y - 4.6, 0, Wd - 2, 1.3, 3.2, grey);
      for (const px of [-4.2, 4.2]) cyl(px, bedY - 1.5, 0, 3.4, y - 4.6 - bedY + 1.5, 3.4, grey);
      cyl(0, bedY - 1.5, 0, 6.5, 1.8, 6.5, dark);                                // its footing in the gravel
      // abutments, wing walls and gabions at both ends
      for (const ez of [-1, 1]) {
        const z = ez * (L / 2 + 1.5);
        const ya = gy(0, z);
        box(0, bedY - 1, z, Wd + 1, ya - bedY - 0.1, 4, grey);
        for (const sd of [-1, 1]) {
          box(sd * (Wd / 2 + 0.4), bedY - 1, z + ez * 7, 0.8, gy(0, z + ez * 7) - bedY + 0.6, 14, grey);
          for (let k = 0; k < 4; k++) for (let h = 0; h < 2; h++) box(sd * (Wd / 2 + 2.3 + k * 2.05), bedY - 0.6 + h, z + ez * (3 + h), 2, 1, 6 + k * 2.5, h ? '#9a9387' : '#8c8578');
        }
      }
      // concrete pipe culverts stacked by the east abutment
      for (let k = 0; k < 3; k++) cyl(-(Wd / 2 + 6), bedY + 0.4 + (k === 2 ? 1.3 : 0), L / 2 - 3 - (k === 2 ? 1 : k * 2), 1.3, 1.6, 1.3, '#b3afa6', Math.PI / 2);
      // kerbs and the railing: yellow posts, a light top rail and two lower rails
      for (const sd of [-1, 1]) {
        const x = sd * (Wd / 2 - 0.25);
        for (let k = 0; k < NS; k++) {
          const z = -L / 2 - 2 + (k + 0.5) * SL, yz = gy(0, z);
          box(x, yz - 0.05, z, 0.5, 0.35, SL + 0.05, '#c9c5bb');
          box(x, yz + 1.05, z, 0.16, 0.14, SL + 0.05, '#e2e0d8');
          for (const ry0 of [0.5, 0.8]) box(x, yz + ry0, z, 0.08, 0.08, SL + 0.05, '#d7d4cc');
        }
        for (let z = -L / 2 - 2; z <= L / 2 + 2; z += 2.2) box(x, gy(0, z) + 0.25, z, 0.2, 0.9, 0.2, '#e8b81e');
      }
      // the old suspension footbridge, 50 m upstream on the left
      const fx = -50, half = 62, dY = bedY + 5.5, tH = 9;
      for (const ez of [-1, 1]) {
        const z = ez * half, g0 = Math.min(gy(fx, z), bedY + 1);
        box(fx, g0 - 1, z, 4.5, 2.4, 4, '#9c988f');
        for (const sd of [-1, 1]) {
          box(fx + sd * 1.1, g0 + 1.4, z, 0.4, dY + tH - g0 - 1.4, 0.4, '#6e7680');
          box(fx + sd * 1.1, dY + tH - 0.3, z, 0.2, 0.6, 0.2, '#6e7680');
        }
        box(fx, dY + tH - 0.8, z, 2.6, 0.4, 0.4, '#6e7680');
        box(fx, g0 + 1.4, z + ez * 3, 1.6, dY - g0 - 1.2, 4, '#9c988f');           // the ramp up to the deck
      }
      for (let z = -half + 1; z < half; z += 2) {
        const t = z / half, yd = dY - 1.4 * (1 - t * t);
        box(fx, yd, z, 1.5, 0.12, 2.02, '#7c838a');                                  // grated deck panels
        for (const sd of [-1, 1]) {
          box(fx + sd * 0.78, yd + 0.12, z, 0.04, 1.1, 2.02, '#9aa3ab');              // wire mesh sides
          const ycab = dY + 1.3 + (tH - 1.8) * t * t;
          boxC(fx + sd * 0.8, ycab, z, 0.12, 0.12, 2.1, '#4f565e');                  // main cables
          if (((z + half) | 0) % 4 === 1) box(fx + sd * 0.8, yd + 1.1, z, 0.04, Math.max(0.1, ycab - yd - 1.1), 0.04, '#4f565e');
          if (((z + half) | 0) % 6 === 1) box(fx + sd * 0.82, ycab - 0.55, z, 0.02, 0.5, 0.6, FLAG[(((z + half) / 6) | 0) % 5]);
        }
      }
      return true;
    }
    case 'terrace': {
      // green barley terraces stepping up from the road, stone risers between
      const y = gy(0, 0), Lg = 21;
      for (let k = 0; k < 3; k++) {
        const lx = away * (4 + k * 9), top = y + 0.35 + k * 0.7;
        box(lx, y - 1, 0, 9, top - y + 1, Lg, (k + ((r * 10) | 0)) % 3 === 0 ? '#b5a45e' : k === 1 ? '#8f9d52' : '#7f9147');
        box(lx - away * 4.6, y - 1, 0, 0.5, top - y + 1.15, Lg, '#a3968a');
      }
      return true;
    }
    case 'kagchode': {
      // Kag Chode: a tall block over the river painted strong orange-red, a
      // dark band under the roof, small black windows, gold on the roof
      const W = 13, Lg = 18;
      const y = plinth(0, 0, W + 1.5, Lg + 1.5, 0.4, '#8d8272');
      box(0, y, 0, W, 10, Lg, '#c8502a');
      box(0, y + 8.9, 0, W + 0.1, 1.1, Lg + 0.1, '#3a2620');
      box(0, y + 10, 0, W + 0.5, 0.3, Lg + 0.5, '#4a3a2c');
      box(away * 2, y + 10.3, 0, W * 0.45, 3, Lg * 0.45, '#c8502a');
      box(away * 2, y + 12.4, 0, W * 0.45 + 0.1, 0.9, Lg * 0.45 + 0.1, '#3a2620');
      box(away * 2, y + 13.3, 0, W * 0.45 + 0.5, 0.25, Lg * 0.45 + 0.5, '#4a3a2c');
      const fx = F * (W / 2);
      for (const yy of [3, 6]) for (const z of [-6, -2, 2, 6]) box(fx + F * 0.04, y + yy, z, 0.08, 1.2, 0.9, '#1b1b1b');
      box(fx + F * 0.05, y, 0, 0.1, 3, 2, '#3a2620');
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(sx * (W / 2 - 0.5), y + 10.3, sz * (Lg / 2 - 0.5), 0.5, 1.5, 0.5, GOLD);
      cone(away * 2, y + 13.55, 0, 0.8, 1.8, 0.8, GOLD);
      darchor(fx + F * 2, y, Lg / 2 + 1.5, 9, 1);
      return true;
    }
    case 'pwall': {
      // a prayer wheel wall: a row of red and gold wheels in a whitewashed niche under a red roof
      const y = gy(0, 0);
      box(0, y, 0, 1.6, 0.6, 12, '#f2f0ea');
      box(away * 0.5, y, 0, 0.6, 2.4, 12, '#f2f0ea');
      for (let z = -5.4; z <= 5.4; z += 0.9) { cyl(F * 0.1, y + 0.75, z, 0.55, 0.9, 0.55, '#9c2a1c'); cyl(F * 0.1, y + 1.0, z, 0.58, 0.12, 0.58, GOLD); }
      box(0, y + 2.4, 0, 1.9, 0.25, 12.4, '#9c2a1c');
      return true;
    }
    case 'kagvillage': {
      // Kagbeni from the road: the road passes on its terrace above, and the
      // old village lies below on the left, on the flat fan where the Jhong
      // Khola meets the Kali Gandaki. A dense jumble of one and two storey
      // houses of stone and mud, whitewashed or earth coloured, firewood
      // stacked on every roof edge; the Kag Khar palace ruin standing four
      // storeys tall in the middle; the red Kag Chode monastery at the far
      // corner by the confluence; a kani chorten with a tunnel at the south
      // entrance; an orange wall of prayer wheels; green terraced fields
      // stepping down to the south, a few apple trees.
      const y = gy(0, 0), fan = gy(-80, 0) + 3.8;                          // the fan, just above the riverbed
      const EARTH = ['#a8967c', '#9c8a70', '#b3a184'], WASH2 = ['#e9e3d5', '#ded6c4', '#f0ebdf'];
      box(-118, fan - 6, -20, 170, 6, 260, '#a4927a');                    // the fan itself
      // the houses
      let n = 0;
      for (let gx = 0; gx < 11; gx++) for (let gz = 0; gz < 13; gz++) {
        const h0 = hash(gx * 31 + gz * 17 + (r * 100 | 0));
        if (h0 < 0.12) continue;                                        // lanes and yards
        const lx = -54 - gx * 11 - (gz % 2) * 3 + h0 * 2, lz = -100 + gz * 11 + (gx % 3) * 2;
        if (Math.abs(lx + 112) < 11 && Math.abs(lz + 22) < 11) continue;  // the palace
        if (lx < -150 && lz < -70) continue;                            // the monastery
        const W = 7.5 + h0 * 3, L = 7.5 + hash(n * 7.1) * 3, H = (hash(n * 3.3) < 0.55 ? 2.9 : 5.8) + (h0 > 0.85 ? 2.9 : 0);
        const c = hash(n * 5.7) < 0.55 ? WASH2[n % 3] : EARTH[n % 3];
        box(lx, fan, lz, W, H, L, c);
        box(lx, fan, lz, W + 0.05, 0.7, L + 0.05, '#8d8272');
        box(lx, fan + H, lz, W + 0.3, 0.18, L + 0.3, '#5f4c3a');
        box(lx + W / 2 - 0.4, fan + H + 0.18, lz, 0.7, 0.75, L - 0.4, '#6e6255');      // firewood on the roof edges
        box(lx, fan + H + 0.18, lz + L / 2 - 0.4, W - 1, 0.65, 0.7, '#5e5244');
        for (let k = 0; k < (H > 4 ? 2 : 1); k++) box(lx + W / 2 + 0.03, fan + 1 + k * 2.9, lz - L / 4 + (k & 1) * L / 2, 0.08, 1.0, 0.9, '#1f2226');
        if (hash(n * 9.1) < 0.18) darchor(lx - W / 4, fan + H + 0.18, lz, 3.4, n % 5);
        n++;
      }
      // Kag Khar, the old palace: a tall adobe block, its top broken
      box(-112, fan, -22, 15, 12.5, 17, '#a58c6c');
      box(-112, fan + 12.5, -26, 15, 1.6, 9, '#9a8264');
      box(-117, fan + 12.5, -16, 5, 2.4, 5, '#a58c6c');
      for (let k = 0; k < 3; k++) for (const z of [-28, -22, -16]) box(-104.46, fan + 3 + k * 3.2, z, 0.08, 1.0, 0.8, '#1f2226');
      // Kag Chode: the red monastery by the confluence, the newer white hall before it
      const mx = -165, mz = -92;
      box(mx, fan, mz, 18, 11, 16, '#b8452a');
      box(mx, fan + 9.8, mz, 18.1, 1.2, 16.1, '#3a2620');
      box(mx, fan + 11, mz, 18.6, 0.35, 16.6, '#4a3a2c');
      box(mx + 2, fan + 11.35, mz, 7, 3, 7, '#b8452a'); box(mx + 2, fan + 13.6, mz, 7.1, 0.8, 7.1, '#3a2620');
      for (const z of [-5, 5]) cone(mx + 8.4, fan + 11.35, mz + z, 0.5, 1.6, 0.5, GOLD);
      for (let k = 0; k < 3; k++) for (const z of [-5, 0, 5]) box(mx + 9.04, fan + 2 + k * 3.1, mz + z, 0.08, 1.1, 0.9, '#1f2226');
      box(mx + 15, fan, mz + 4, 10, 6, 12, '#ede7da'); box(mx + 15, fan + 5, mz + 4, 10.1, 1, 12.1, '#8a2a1c');
      // the kani at the south entrance: a gate with a passage through, a chorten on top
      const kx = -62, kz = 44;
      for (const sd of [-1, 1]) box(kx, fan, kz + sd * 3.2, 7, 3.6, 2.2, '#ece6d8');
      box(kx, fan + 3.6, kz, 7.4, 1.2, 8.6, '#ece6d8'); box(kx, fan + 4.8, kz, 7.6, 0.3, 8.8, '#8a2a1c');
      box(kx, fan + 5.1, kz, 3.6, 1.1, 3.6, '#f2f0ea'); sph(kx, fan + 7.0, kz, 3.0, 2.6, 3.0, '#f2f0ea'); box(kx, fan + 8.2, kz, 1.0, 0.5, 1.0, OCHRE); cone(kx, fan + 8.7, kz, 0.7, 2.0, 0.7, GOLD);
      box(kx + 0.05, fan + 3.7, kz, 7.3, 0.9, 4.2, '#c8502a');
      // a lane of prayer wheels along an orange wall, by the village's road side
      box(-48, fan, -40, 1.6, 2.6, 46, '#c8782a'); box(-48, fan + 2.6, -40, 2.4, 0.25, 46.6, '#6e6a62');
      for (let z = -61; z < -19; z += 1.5) cyl(-46.7, fan + 0.6, z, 0.65, 1.0, 0.65, ['#c8322d', '#e0b020', '#2f8f4e'][((z + 61) / 1.5 | 0) % 3]);
      // the terraced fields stepping down toward the south end, stone risers between
      for (let row = 0; row < 6; row++) for (let col = 0; col < 7; col++) {
        const lx = -48 - col * 18, lz = 60 + row * 15, top = fan + 0.3 + (6 - row) * 0.45 + col * 0.05;
        const c = (row * 3 + col * 5 + (r * 10 | 0)) % 4 === 0 ? '#b5a45e' : (row + col) % 3 ? '#7f9147' : '#8f9d52';
        box(lx, fan - 1, lz, 17.5, top - fan + 1, 14.5, c);
        box(lx, fan - 1, lz + 7.4, 17.9, top - fan + 1.15, 0.6, '#a3968a');
      }
      for (let k = 0; k < 7; k++) {
        const lx = -50 - k * 19, lz = 52 + (k % 2) * 3;
        cyl(lx, fan, lz, 0.28, 1.5, 0.28, '#5a4434'); sph(lx, fan + 2.4, lz, 3.0, 2.3, 3.0, '#5f8a3a');
      }
      return true;
    }
    case 'muktinath': {
      // Muktinath (3,762 m), on the scree slope above Ranipauwa, dead ahead
      // where the road ends so it is in view all the way up the climb:
      // - a small Newari pagoda of three dark tiers with gilt trim and a gold
      //   bell finial, white walls, a dark carved porch, on a flagstone court
      // - behind it the half ring of 108 bronze bull-head spouts (Muktidhara)
      // - in front the two tanks, Laxmi and Saraswati Kunda
      // - white compound walls, a grove of tall poplars, the low white Jwala Mai
      //   gompa with a red chorten, a prayer wheel house, flags strung everywhere
      // - the main gate at the low side, white pillars under a red-orange
      //   lintel of framed deities and a red roof, steps down toward the road
      // - the big seated grey Buddha on its knoll outside the gate
      const y0 = gy(0, 0);
      Q.x -= 85 * Math.sin(ry); Q.z -= 85 * Math.cos(ry);
      geo('muhill', MU_HILL, 0, y0 - 11, 0, 80, 45, 50, '#9c8a72');
      const y = y0 + 34;
      const WHITE = '#efeae0', STONE = '#9b958a', DARK = '#3b2a22', BRONZE = '#6b4a2a';
      box(0, y - 15, 0, 52, 15.2, 66, '#a39684');                            // the level terrace
      box(0, y + 0.18, 4, 26, 0.1, 30, '#b7b2a6');                          // flagstone court
      // compound walls, with the gate gap on the low (road) side
      for (const sd of [-1, 1]) {
        box(sd * 25.5, y, 0, 0.8, 2.4, 64, WHITE);
        box(sd * 14.5, y, 32, 21, 2.4, 0.8, WHITE);
        box(sd * 25.5, y + 2.4, 0, 1.1, 0.3, 64.4, '#c9c2b4');
      }
      box(0, y, -32, 51, 2.4, 0.8, WHITE);
      // the main gate
      for (const sd of [-1, 1]) box(sd * 3.1, y, 32, 1.4, 4.4, 1.4, WHITE);
      box(0, y + 4.4, 32, 8, 1.5, 1.8, '#c2502a');
      for (let k = -2; k <= 2; k++) { box(k * 1.25, y + 4.6, 32.95, 0.95, 1.05, 0.08, '#d4a72c'); box(k * 1.25, y + 4.7, 33.0, 0.75, 0.85, 0.06, ['#7a3a6a', '#2f5fb8', '#c8322d', '#2f8f4e', '#e0a030'][k + 2]); }
      geo('prism', ILAM_GEO.prism, 0, y + 5.9, 32, 9.6, 1.6, 3.2, '#a3341f');
      for (const k of [-3, 0, 3]) cone(k, y + 7.4, 32, 0.35, 0.9, 0.35, DARK);
      for (const sd of [-1, 1]) box(sd * 1.15, y, 32.1, 2.2, 3.6, 0.2, '#6a1f22');
      for (const sd of [-1, 1]) cyl(sd * 1.15, y + 1.6, 32.25, 0.7, 0.05, 0.7, '#d4a72c', Math.PI / 2);
      // The pilgrim stairway: from the lower gate at Ranipauwa's end of the
      // road a long straight stair of grey stone climbs the hill to the main
      // gate, in flights with landings between, low stone parapets and steel
      // railings either side, prayer flags strung along it and lamp posts on
      // the landings.
      const FL = 7, ST = 16, RISE = 0.3, TREAD = 0.3, LAND = 1.6, SW = 4.6;
      const yAt = [], zAt = [];
      let sz = 33.4, sy = y;
      for (let f = 0; f < FL; f++) {
        for (let k = 0; k < ST; k++) {
          sy -= RISE; const g = Math.min(gy(0, sz + TREAD / 2), y0) - 1;
          box(0, g, sz + TREAD / 2, SW, sy - g, TREAD + 0.02, k % 2 ? STONE : '#a29c91');
          sz += TREAD;
        }
        yAt.push(sy); zAt.push(sz);
        if (f < FL - 1) {                                                  // the landing
          const g = Math.min(gy(0, sz + LAND / 2), y0) - 1;
          box(0, g, sz + LAND / 2, SW, sy - g, LAND + 0.02, '#8f897e');
          for (const sd of [-1, 1]) { cyl(sd * (SW / 2 + 0.35), sy + 0.6, sz + LAND / 2, 0.12, 3.2, 0.12, '#3a3d42'); sph(sd * (SW / 2 + 0.35), sy + 3.9, sz + LAND / 2, 0.35, 0.35, 0.35, '#f2ecd0'); }
          sz += LAND;
        }
      }
      const zEnd = sz, topZ = 33.4, slope = (y - sy) / (zEnd - topZ);
      // the earth spur the stair climbs, falling away either side of it
      const B0 = y0 - 1.5;
      for (const [w, dt, c] of [[9.5, 1.4, '#a08e76'], [20, 4.5, '#9c8a72'], [34, 10, '#968470']]) {
        const H = y - dt - B0, len = H / slope;
        geo('muwedge', MU_WEDGE, 0, B0, topZ - 1 + len / 2, w, H, len, c);
      }
      // the parapets and railings, in pieces that follow the stair
      for (let z = topZ; z < zEnd; z += 1.2) {
        const t = y - (z + 0.6 - topZ) * slope, g = Math.min(gy(0, z + 0.6), y0) - 1;
        for (const sd of [-1, 1]) {
          box(sd * (SW / 2 + 0.35), g, z + 0.6, 0.7, t + 0.55 - g, 1.22, '#8a8478');
          box(sd * (SW / 2 + 0.1), t + 1.45, z + 0.6, 0.08, 0.08, 1.22, '#c9ccd1');
          box(sd * (SW / 2 + 0.1), t + 0.55, z + 0.6, 0.12, 0.9, 0.12, '#9aa0a8');
        }
      }
      // prayer flags strung down the stair from pole to pole
      for (let f = 0; f < FL; f++) {
        const z0 = f ? zAt[f - 1] : topZ, z1 = zAt[f], t0 = f ? yAt[f - 1] : y, t1 = yAt[f];
        for (let j = 0; j < 14; j++) {
          const u = (j + 0.5) / 14, fz = z0 + (z1 - z0) * u, fy = t0 + (t1 - t0) * u + 4.2 - Math.sin(u * Math.PI) * 0.8;
          box(0, fy - 0.45, fz, SW + 0.6, 0.02, 0.02, '#e9e2d0');
          for (const fx of [-1.6, -0.5, 0.6, 1.7]) box(fx, fy - 0.5, fz, 0.45, 0.42, 0.03, FLAG[(j + f + Math.round(fx * 2)) % 5]);
        }
      }
      // the lower gate at the foot of the stair, like the main gate above
      const lz = zEnd + 1.2, ly = Math.min(gy(0, lz), y0);
      box(0, ly - 1, lz + 1.6, SW + 2, 1 + (sy - ly), 4, '#8f897e');           // the forecourt step
      for (const sd of [-1, 1]) { box(sd * 3.4, ly - 0.5, lz, 1.5, 5.2 + sy - ly, 1.5, WHITE); cone(sd * 3.4, sy + 4.7, lz, 0.45, 1.0, 0.45, GOLD); }
      box(0, sy + 4.2, lz, 8.4, 1.4, 1.8, '#c2502a');
      box(0, sy + 4.45, lz + 0.95, 6.4, 0.9, 0.06, '#d4a72c');
      box(0, sy + 4.55, lz + 1.0, 6.0, 0.7, 0.06, '#7a2a1c');
      geo('prism', ILAM_GEO.prism, 0, sy + 5.6, lz, 10, 1.5, 3.2, '#a3341f');
      cone(0, sy + 7.0, lz, 0.4, 1.0, 0.4, GOLD);
      // the temple: plinth, white body and dark window band, porch, three tiers.
      // Drawn at 1.6x around its centre so it reads from the road.
      const TS = 1.6, X = v => v * TS, Yt = v => y + v * TS, Z = v => -6 + (v + 6) * TS;
      box(0, Yt(0.2), -6, X(8), X(0.7), X(8), STONE);
      box(0, Yt(0.9), -6, X(5.2), X(3.2), X(5.2), WHITE);
      box(0, Yt(2.3), -6, X(5.3), X(0.55), X(5.3), DARK);
      box(0, Yt(0.9), Z(-2.9), X(2.6), X(2.5), X(1.2), DARK);                           // porch and carved door
      geo('prism', ILAM_GEO.prism, 0, Yt(3.4), Z(-2.6), X(3.2), X(1.2), X(1.8), DARK);
      box(0, Yt(3.45), Z(-2.05), X(1.6), X(0.6), 0.06, '#8a5a2a');                 // the carved tympanum
      for (const sd of [-1, 1]) { box(sd * X(3.6), Yt(0.9), -6, X(2), X(2.2), X(4.6), '#8e9296'); box(sd * X(3.6), Yt(3.1), -6, X(2.4), 0.15, X(5), '#a2a6aa'); }   // tin lean-tos
      const tier = (yy, w, h) => {
        geo('roof', G.roof, 0, yy, -6, w, h, w, '#3a2a20');
        box(0, yy - 0.18, -6, w * 0.72, 0.24, w * 0.72, '#d4a72c');
        for (const [bx, bz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) cyl(bx * w * 0.34, yy - 0.8, -6 + bz * w * 0.34, 0.25, 0.65, 0.25, '#c9a227');
      };
      tier(Yt(4.1), X(9.2), X(1.7));
      box(0, Yt(5.0), -6, X(3.8), X(1.5), X(3.8), WHITE); box(0, Yt(5.6), -6, X(3.85), X(0.4), X(3.85), DARK);
      tier(Yt(6.4), X(6.6), X(1.5));
      box(0, Yt(7.1), -6, X(2.6), X(1.2), X(2.6), WHITE);
      tier(Yt(8.2), X(4.6), X(1.5));
      sph(0, Yt(9.75), -6, X(0.9), X(0.9), X(0.9), '#d4a72c');
      cone(0, Yt(10.1), -6, X(0.5), X(1.4), X(0.5), '#e0b63a');
      // the 108 spouts: a stone wall in a half ring behind the temple, bronze bull heads two metres up
      const RR = 11;
      for (let k = 0; k <= 24; k++) {
        const t = Math.PI * k / 24, x = Math.cos(t) * RR, z = -6 - Math.sin(t) * RR;
        box(x, y, z, 3.0, 2.8, 0.9, '#857a6c', 0, 0, -t + Math.PI / 2);
        box(x, y + 2.8, z, 3.1, 0.25, 1.0, '#cfc9bd', 0, 0, -t + Math.PI / 2);
      }
      for (let k = 0; k < 54; k++) {
        const t = Math.PI * (k + 0.5) / 54, x = Math.cos(t) * (RR - 0.6), z = -6 - Math.sin(t) * (RR - 0.6);
        box(x, y + 1.85, z, 0.3, 0.32, 0.5, BRONZE, 0, 0, -t + Math.PI / 2);
        if (k % 5 === 2) box(x, y + 2.05, z, 0.34, 0.1, 0.3, '#c8322d', 0, 0, -t + Math.PI / 2);
      }
      // the two kunds in front of the temple
      for (const sd of [-1, 1]) {
        box(sd * 5, y + 0.15, 7, 8.6, 0.5, 5.6, '#a9a399');
        box(sd * 5, y + 0.3, 7, 7.8, 0.4, 4.8, '#6f8a7c');
      }
      // Jwala Mai gompa and its red chorten in the east corner
      box(17, y, 18, 8, 3.6, 7, WHITE); box(17, y + 3.6, 18, 8.3, 0.4, 7.3, '#3a2a22'); box(13, y, 18, 0.1, 2.2, 1.3, '#6a1f22');
      box(20, y, 25, 2.6, 1.6, 2.6, '#a8452a'); sph(20, y + 2.4, 25, 2.2, 1.8, 2.2, '#a8452a'); cone(20, y + 3.1, 25, 0.5, 1.8, 0.5, GOLD);
      // a prayer wheel house along the west wall
      box(-21, y, 10, 3, 2.4, 14, '#e5dfd3'); box(-21, y + 2.4, 10, 3.6, 0.25, 14.6, '#6e6a62');
      for (let k = 0; k < 9; k++) cyl(-19.4, y + 0.5, 4.2 + k * 1.45, 0.7, 1.1, 0.7, ['#c8322d', '#e0b020', '#2f8f4e'][k % 3]);
      // the poplar grove round the sides and back
      for (let k = 0; k < 26; k++) {
        const lx = k % 2 ? 9 + (k * 37 % 13) : -(9 + (k * 29 % 12)), lz = -28 + (k * 23 % 52);
        if (Math.abs(lx) < 13 && lz > -20 && lz < 12) continue;
        cyl(lx, y, lz, 0.35, 4, 0.35, '#7a6a58');
        sph(lx, y + 9, lz, 2.0, 12, 2.0, k % 3 ? '#b8a23a' : '#8a9a3a');
      }
      // prayer flags strung from the temple finial out to the walls
      for (let k = 0; k < 8; k++) {
        const t = (k / 8) * Math.PI * 2 + 0.3, ex = Math.cos(t) * 24, ez = -6 + Math.sin(t) * 25;
        for (let j = 2; j < 40; j++) {
          const f = j / 40, fx = ex * f, fz = -6 + (ez + 6) * f, fy = y + 16 - (16 - 2.6) * f - Math.sin(f * Math.PI) * 1.2;
          box(fx, fy - 0.42, fz, 0.06, 0.42, 0.5, FLAG[(j + k) % 5], 0, 0, Math.PI / 2 - t);
        }
      }
      for (const z of [-24, 24]) darchor(-23, y, z, 9, (z / 8 + 9) | 0);
      // the seated Buddha on its knoll outside, beside the steps
      const bxp = 22, bzp = 70, bg = Math.min(gy(bxp, bzp), y0), by = bg + 2.2;
      box(bxp, bg - 1, bzp, 11, 3.9, 11, '#8d8676');                          // its stepped stone plinth
      box(bxp, by + 0.7, bzp, 9, 0.3, 9, '#a29c91');
      box(bxp, by + 0.8, bzp, 7, 1.4, 5, '#7f7a70');
      box(bxp, by + 2.2, bzp, 6.2, 1.6, 4.2, '#5f6166');                    // crossed legs
      box(bxp, by + 3.6, bzp, 3.6, 3.8, 2.4, '#5f6166');                    // body and robe
      box(bxp, by + 3.9, bzp + 1.1, 4.4, 1.0, 0.6, '#5f6166');              // hands in the lap
      sph(bxp, by + 8.3, bzp, 2.2, 2.4, 2.2, '#5f6166');                    // head
      sph(bxp, by + 9.6, bzp, 0.9, 0.9, 0.9, '#4a4c50');                    // ushnisha
      return true;
    }
    case 'msign': {
      // a blue road sign
      const y = gy(0, 0);
      for (const z of [-1.7, 1.7]) cyl(0, y, z, 0.1, 2.6, 0.1, '#5a5a5a');
      sign('mu-s' + s.txt, s.txt, { w: 1024, h: 160, bg: '#1f4f8f', fg: '#ffffff', size: 74, border: '#f0f0f0' }, F * 0.06, y + 2.2, 0, 4.0, 0.62, faceRy);
      return true;
    }
  }
  return false;
}
