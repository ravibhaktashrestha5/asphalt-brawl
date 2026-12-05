// Kathmandu Ring Road, run anticlockwise from Kalanki the way the research
// and the photos describe it. The first third is the widened southern arc
// (Kalanki, Balkhu, Sanepa, Ekantakuna, Satdobato, Gwarko, Koteshwor): eight
// lanes, a raised grey median with tall pale double-arm lamps, yellow edge
// lines, steel railings and long tree-lined stretches. From Koteshwor on, the
// eastern and northern arcs are still the old road: four lanes, two-way,
// shops at the kerb, poles and tangled wires, parked trucks on the verge.
// Landmarks on the way: the Bagmati at Balkhu, the airport fence at
// Sinamangal, Pashupatinath at Gaushala, the Chabahil stupa and Boudhanath,
// the Teaching Hospital, the New Bus Park at Gongabu, the Bishnumati at
// Balaju and Swayambhu on its hill above the west arc. Dharahara stands over
// the city in the middle, and the green valley rim with Shivapuri, Nagarjun,
// Chandragiri and Phulchowki closes the view, with the Langtang snows behind.
import * as THREE from './vendor/three.module.min.js';
import { makeKit, ILAM_GEO } from './ilam.js';
import { POKHARA_GEO } from './pokhara.js';

export const RING_SPR = {
  kbld: { col: 0.6 }, kpole: { col: 0.05 }, klamp: { col: 0.06 }, ktree: { col: 0.1 }, kmed: { col: 0 },
  kfoot: { col: 0 }, kgantry: { col: 0 }, kchowk: { col: 0 }, kbridge: { col: 0 }, kpark: { col: 0.22 },
  kstop: { col: 0.2 }, kstupa: { col: 0.9 }, swayambhu: { col: 0 }, boudha: { col: 0 }, pashupati: { col: 0 },
  dharahara: { col: 0 }, airport: { col: 0 }, buspark: { col: 0 }, hospital: { col: 0 }, kfence: { col: 0.12 },
};
export const RING_HIT = { kpark: 8, kstop: 5, kfence: 6 };
export const RING_BOARDS = ['STUDY ABROAD', 'MOMO KING', 'BIKE EXPO 2026', 'CEMENT THAT LASTS', 'DASHAIN OFFER', 'SAVINGS COOPERATIVE',
  'VISIT NEPAL', 'CHIYA CONNECT', 'TRAFFIC RULE MANAU', 'HELMET LAGAUN', 'FIBRE INTERNET', 'SMART PHONE SALE'];

// metres from the centre line: the playable carriageway is +-RW. Left of it
// (Nepal keeps left) the footpath and the shops; right of it, on the widened
// arc, the median, the other carriageway and its footpath.
const RW = 1.12 * 7, FOOT = 3.4, MED = 2.6, INNER = 11.2;
const MED1 = RW + MED, IN1 = MED1 + INNER, FP2 = IN1 + 3.2;
export const RING_GEOM = { RW, FOOT, MED1, IN1, FP2 };
// stretches the road runs dead straight and level: the two bridges and the airport fence
const BRIDGES = [[0.105, 'BAGMATI'], [0.585, 'BAGMATI'], [0.928, 'BISHNUMATI'], [0.342, 'BALKUMARI']], BR_HALF = 26;
const AIRPORT = [0.372, 0.543];                  // the airport fence beside the road from Koteshwor past Sinamangal up to the Tilganga bend
// the river's wander either side of a bridge: metres along the road at w metres across
export const riverMid = (bi, w) => {
  const k = Math.min(1, Math.max(0, (Math.abs(w) - 60) / 200));
  return k * k * (3 - 2 * k) * (45 * Math.sin(w / 170 + bi) + 15 * Math.sin(w / 61));
};

// Grade separations, from the reports on the two built so far.
// Kalanki: Nepal's first underpass (2018), 800 m from Bafal to Khasi Bazaar,
// four lanes of Ring Road through traffic in a cutting under the junction,
// local traffic on the lanes beside it at street level.
// Gwarko: the first overpass on the Ring Road (2025), four lanes over the
// junction on a single 35 m span with 6 m clearance, a short ramp on the
// Satdobato side and a longer one on the Balkumari side.
// Both are shortened here in proportion to the rest of the lap.
export const RING_KALANKI = 150;
const SVC = 7.6;                                  // the Gwarko service road: wall clearance and two lanes
export function ringGrades(N) {
  const g = new Float32Array(N + 1), gw = Math.floor(N * 0.29);
  const ease = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  const spans = [
    { type: 'under', c: RING_KALANKI, a: 24, a1: 104, b1: 228, b: 322, h: -7.4, open: 12 },
    { type: 'over', c: gw, a: gw - 118, a1: gw - 24, b1: gw + 24, b: gw + 106, h: 7.6, open: 15 },
  ];
  for (const sp of spans) for (let i = sp.a; i <= sp.b; i++) {
    const v = i < sp.a1 ? ease((i - sp.a) / (sp.a1 - sp.a)) : i > sp.b1 ? ease((sp.b - i) / (sp.b - sp.b1)) : 1;
    g[i] = sp.h * v;
  }
  // Gwarko: a two-lane service road at street level down each side of the
  // flyover, splitting off where the ramp starts to climb and joining the
  // main road again at the foot of the far ramp. svc[i]: its width in metres
  // (the road widens into it over 36 m at the start, 29 m at the end).
  const svc = new Float32Array(N + 1);
  for (const sp of spans) if (sp.type === 'over') {
    let i0 = sp.a; while (g[i0] < 0.3) i0++;
    let i1 = sp.b; while (g[i1] < 0.3) i1--;
    for (let i = i0 - 30; i <= i1 + 24; i++) svc[i] = SVC * (i < i0 ? ease((i - i0 + 30) / 30) : i > i1 ? ease((i1 + 24 - i) / 24) : 1);
  }
  return { g, spans, svc };
}
// The lie of the land round the lap, in metres: up from the Balkhu bridge
// to Ekantakuna, easing down to Satdobato, up again from Satdobato to Gwarko
// (where the flyover takes over), down off it to the river at Balkumari, down
// from Sinamangal to the Bagmati, up from the river to Gaushala, down from
// Chabahil, and down to the Bishnumati. Kept within a few metres of the start,
// so the city never stands on a raised plateau.
export function ringSlopes(N) {
  const at = f => Math.floor(N * f), y = new Float32Array(N + 1);
  const ease = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  const gw = at(0.29);
  const runs = [
    [at(BRIDGES[0][0]) + BR_HALF + 26, at(0.17), 10],
    [at(0.18), at(0.225), -6],
    [at(0.235) - 10, gw - 122, 8],
    [gw + 30, at(BRIDGES[3][0]) - BR_HALF - 26, -10],
    [at(AIRPORT[1]) + 12, at(BRIDGES[1][0]) - BR_HALF - 26, -4],
    [at(BRIDGES[1][0]) + BR_HALF + 26, at(0.622), 8],
    [at(0.66), at(0.70), -8],
    [at(0.902), at(BRIDGES[2][0]) - BR_HALF - 26, -4],
  ];
  for (let i = 0; i <= N; i++) {
    let v = 0;
    for (const [a, b, h] of runs) v += h * ease((i - a) / (b - a));
    y[i] = v;
  }
  return y;
}
// The road bends left after Sinamangal and comes off the bend onto the
// Bagmati bridge: [first segment, last segment, curve at the middle].
// Before the Balkumari bridge it bends right, so the Ek Ra Sunya office and
// the Balkumari temple on the outside of the bend stand square ahead.
export function ringCurves(N) {
  const b = Math.floor(N * BRIDGES[1][0]) - BR_HALF - 24;
  const ek = Math.floor(N * BRIDGES[3][0]) - BR_HALF - 34;
  // a long straight run aimed at the office front, then a hard right round it
  // after the airport a straight run at Pashupati across the river, then a hard left onto the bridge right in front of it
  return [[b - 96, b - 56, 0], [b - 56, b - 4, -4.6], [ek - 190, ek - 40, 0], [ek - 40, ek + 8, 7.0]];
}
export function ringStraights(N) {
  const out = BRIDGES.map(([f]) => [Math.floor(N * f) - BR_HALF - 24, Math.floor(N * f) + BR_HALF + 24]);
  out.push([Math.floor(N * AIRPORT[0]) - 10, Math.floor(N * AIRPORT[1]) + 10]);
  return out;
}

const SHOPS = ['KHAJA GHAR', 'MOMO CENTRE', 'MOBILE SHOP', 'HARDWARE', 'MEDICAL HALL', 'SWEETS AND BAKERY', 'FANCY STORE', 'BIKE SHOWROOM',
  'TAILORS', 'STATIONERY', 'COLD STORE', 'FURNITURE', 'ELECTRONICS', 'SEKUWA CORNER', 'GENERAL STORE', 'DENTAL CLINIC', 'REMIT SERVICE', 'HOTEL AND LODGE'];
const SIGN_BG = ['#c8322d', '#1f5fd1', '#1f8a4c', '#e8a317', '#7a2a8a', '#d35400', '#0f6b6b', '#2b2b2b'];
// plastered fronts in the pastels and whites of Kathmandu, and a few in bare brick or concrete
const WALL = ['#ece3cf', '#f3ead6', '#e9b9a8', '#f2c98e', '#cfe2cf', '#bfd5e8', '#f6f3ec', '#dca37f', '#c9c4bb', '#e6d2b0', '#d8c3dd', '#f0dfa0'];
const SIDE = ['#a5553a', '#b8b3aa', '#9c4c34'];
// tin roofs seen from above the whole valley over: blue, red, green and grey
const ROOF = ['#2f6fb3', '#2f6fb3', '#b04a35', '#3f7f55', '#8a8e93'];

// Where everything goes, start to finish (anticlockwise from Kalanki).
export function placeRingLandmarks(segs, N, finishI, R, tp) {
  const at = f => Math.floor(N * f);
  const put = (i, s) => { if (i > 18 && i < N - 2) segs[i].sprites.push(s); };
  const divEnd = at(0.37);                         // the widening stops at Koteshwor
  const divided = i => i < divEnd;
  const chowks = [
    [RING_KALANKI, 'KALANKI', 'BALKHU  SATDOBATO', 'LR'], [at(0.17), 'EKANTAKUNA', 'JAWALAKHEL', 'LR'], [at(0.235), 'SATDOBATO', 'LAGANKHEL  GODAWARI', 'LR'],
    [at(0.29), 'GWARKO', 'PATAN  BALKUMARI', 'LR'], [at(0.36), 'KOTESHWOR', 'BHAKTAPUR  DHULIKHEL', 'LR'], [at(0.41), 'TINKUNE', 'NEW BANESHWOR', 'L'],
    [at(0.52), 'SINAMANGAL', 'AIRPORT', 'L'], [at(0.605), 'GAUSHALA', 'PASHUPATINATH', 'LR'], [at(0.655), 'CHABAHIL', 'BOUDHA  JORPATI', 'LR'],
    [at(0.74), 'NARAYAN GOPAL CHOWK', 'BUDHANILKANTHA', 'LR'], [at(0.79), 'BASUNDHARA', 'MAHARAJGUNJ', 'LR'], [at(0.835), 'SAMAKHUSI', 'TOKHA', 'LR'],
    [at(0.9), 'BALAJU', 'TRISHULI  NAGARJUN', 'LR'],
  ].map(([i, name, sub, sides]) => ({ i, name, sub, sides, div: divided(i) }));
  const grades = ringGrades(N), svc = grades.svc;
  for (const sp of grades.spans) { const c = chowks.find(ch => ch.i === sp.c); if (c) c.grade = sp.type; }
  // no roadside chevrons or milestones down in the cutting or up on the flyover
  for (const sp of grades.spans) for (let i = sp.a - 4; i <= sp.b + 4; i++) segs[i].sprites = segs[i].sprites.filter(t => t.type !== 'chev' && t.type !== 'milestone');
  // bend warnings only where a bend still follows, now the airport, the bridges and the Balkumari run are straight
  for (let i = 0; i < N; i++) if (segs[i].sprites.some(t => t.type === 'chev')) {
    let m = 0;
    for (let j = i; j < Math.min(N, i + 60); j++) m = Math.max(m, Math.abs(segs[j].curve));
    if (m < 0.6) segs[i].sprites = segs[i].sprites.filter(t => t.type !== 'chev');
  }
  const bridges = BRIDGES.map(([f, name]) => ({ i: at(f), b0: at(f) - BR_HALF, b1: at(f) + BR_HALF, name }));
  const air = [at(AIRPORT[0]), at(AIRPORT[1])];
  // the bus park yard runs 80 m back from the road, so it needs a straight
  // stretch: on a bend its side wall would swing out across the lanes
  const straightest = (c, span, half) => {
    let best = c, bs = Infinity;
    for (let i = c - span; i <= c + span; i++) {
      let sc = 0;
      for (let k = i - half; k <= i + half; k++) sc += Math.abs((segs[k] && segs[k].curve) || 0);
      if (sc < bs) { bs = sc; best = i; }
    }
    return best;
  };
  const park = straightest(at(0.865), 70, 46), hosp = at(0.765), stupa = at(0.66);
  // the Ek Ra Sunya office, with the Balkumari temple beside it, just short of the Balkumari bridge
  const ek = at(BRIDGES[3][0]) - BR_HALF - 34;
  // where the footpaths and median break: side roads and the bridges' own decks
  const gaps = chowks.map(c => [c.i - 6, c.i + 6]);
  const near = (i, list, r) => list.some(([a, b]) => i >= a - r && i <= b + r);
  const busy = [...gaps, ...bridges.map(b => [b.b0 - 4, b.b1 + 4])];
  // the Pashupati forest (Mrigasthali, Gaurighat) from the end of the airport down to the
  // Bagmati, and the open river banks either side of the bridge so the river shows
  const forest = [air[1] - 6, bridges[1].b0 - 24];
  const bank = [[bridges[1].b0 - 24, bridges[1].b0], [bridges[1].b1, bridges[1].b1 + 24]];
  const clearL = [...busy, forest, ...bank, [park - 3, park + 3], [stupa - 10, stupa + 10], [chowks[4].i + 6, chowks[4].i + 22], [ek - 46, ek + 30], [bridges[0].b1, bridges[0].b1 + 60]];   // and the open Balkhu riverbank, where Dharahara shows   // and Koteshwor Mahadev's court
  const clearR = [...busy, forest, ...bank, [chowks[6].i, chowks[6].i + 44], [air[0] - 8, air[1] + 8], [park - 42, park + 42], [hosp - 32, hosp + 32]];

  // The big landmarks stand where the road points at them, so they rise
  // ahead over the rooftops rather than hiding behind the shop rows: a spot
  // `ahead` metres down the line of the road from segment i, `lat` to the
  // side, moved further out if the road itself bends toward it.
  const P = { x: 0, y: 0, z: 0, h: 0 }, road = [];
  for (let i = 0; i <= N; i += 6) { tp(i * 200, 0, P); road.push([P.x, P.z]); }
  const vista = (i0, lat, rad, span = 80, aheads = [170, 220, 270, 330, 400], maxD = 560) => {
    let best = null, bs = -1;
    const far = { gap: -1 };
    for (let i = i0 - span; i <= i0 + span; i += 20)
    for (const ahead of aheads) for (const k of [0, 0.3, 0.6, 1, 1.5, -0.3, -0.6, -1]) {
      tp(i * 200, 0, P);
      const x = P.x + Math.sin(P.h) * ahead + Math.cos(P.h) * lat * k, z = P.z - Math.cos(P.h) * ahead + Math.sin(P.h) * lat * k;
      const gap = Math.sqrt(Math.min(...road.map(([rx, rz]) => (rx - x) ** 2 + (rz - z) ** 2)));
      if (gap > far.gap) Object.assign(far, { i, wx: x, wz: z, gap, score: 0 });
      if (gap < rad + 30) continue;
      // how long a rider coming up to i sees it straight down the road, in
      // the gap between the shop rows, and the nearer the better
      let score = 0;
      for (let j = Math.max(20, i - 260); j <= i; j += 4) {
        tp(j * 200, 0, P);
        const dx = x - P.x, dz = z - P.z, dist = Math.hypot(dx, dz);
        if (dist > maxD) continue;   // beyond this the haze swallows it
        const want = Math.atan2(dx, -dz), dh = Math.atan2(Math.sin(want - P.h), Math.cos(want - P.h));
        if (Math.abs(dh) > 0.12) continue;
        // the first stretch of the sight line has to stay over the road, or
        // the shop row on the outside of a bend stands in the way
        const r0 = Math.floor(j / 6);
        let clear = true;
        for (let t = 15; t <= Math.min(dist, 140) && clear; t += 15) {
          const qx = P.x + dx * t / dist, qz = P.z + dz * t / dist;
          let near = false;
          for (let r = r0; r < Math.min(road.length, r0 + 28) && !near; r++) near = (road[r][0] - qx) ** 2 + (road[r][1] - qz) ** 2 < 100;
          clear = near;
        }
        if (clear) score += (1 + (0.12 - Math.abs(dh)) * 8) * (1.4 - dist / 560);
      }
      if (score > bs) { bs = score; best = { i, wx: x, wz: z, score }; }
    }
    return best || far;
  };
  const vS = vista(finishI - 90, -60, 150), vB = vista(at(0.665), 130, 95, 110);
  // Where no stretch of road points at a landmark (Boudha, off the winding
  // northern arc), the shop row on that side opens up where the rider's line
  // of sight crosses it, the way the Boudha road leaves the Ring Road at
  // Chabahil, so it shows over the plots as the rider goes by.
  // Pashupatinath: straight down the line of the run from the airport, just
  // across the Bagmati from the bend, its ghats on the river facing the rider
  const vP = (() => {
    const bi = at(BRIDGES[1][0]), j = bi - BR_HALF - 24 - 56;
    tp(bi * 200, 0, P);
    const ox = P.x, oz = P.z, c = Math.cos(P.h), sn = Math.sin(P.h), fx = Math.sin(P.h), fz = -Math.cos(P.h);
    tp(j * 200, 0, P);
    const sx = P.x, sz = P.z, ux = Math.sin(P.h), uz = -Math.cos(P.h);
    const past = D => { const x = sx + ux * D, z = sz + uz * D, w = (x - ox) * c + (z - oz) * sn, a = (x - ox) * fx + (z - oz) * fz; return a - riverMid(bi, w); };
    let D = 40; while (D < 400 && past(D) < 0) D += 4;    // where the line crosses the river
    D += 58;
    return { i: j, wx: sx + ux * D, wz: sz + uz * D, score: 0, D };
  })();
  // Dharahara stands off in the old city, seen only from the Balkhu bridge,
  // beyond the rooftops a little left of the road ahead
  const vD = (() => {
    const bi = at(BRIDGES[0][0]);
    tp(bi * 200, 0, P);
    const c = Math.cos(P.h), sn = Math.sin(P.h), fx = Math.sin(P.h), fz = -Math.cos(P.h), w = -180, a = 550;   // found by sweeping for a spot in view from the whole bridge
    return { i: bi - 10, wx: P.x + c * w + fx * a, wz: P.z + sn * w + fz * a, score: 0 };
  })();
  const lookL = [], lookR = [], looks = [], looksP = [];
  for (const v of [vS, vD, vB, vP]) {
    if (v.score > 5) continue;
    for (let j = v.i - 220; j <= v.i + 80; j += 8) {
      tp(j * 200, 0, P);
      const dx = v.wx - P.x, dz = v.wz - P.z, dist = Math.hypot(dx, dz);
      const want = Math.atan2(dx, -dz), dh = Math.atan2(Math.sin(want - P.h), Math.cos(want - P.h));
      if (Math.abs(dh) > 0.8 || dist > 520) continue;   // anywhere on the screen ahead
      const qx = P.x + dx * 20 / dist, qz = P.z + dz * 20 / dist;
      let r = 0, rd = 1e9;
      for (let k = Math.max(0, Math.floor(j / 6) - 6); k < Math.min(road.length, Math.floor(j / 6) + 14); k++) {
        const e = (road[k][0] - qx) ** 2 + (road[k][1] - qz) ** 2;
        if (e < rd) { rd = e; r = k; }
      }
      (dh > 0 ? lookR : lookL).push([r * 6 - 5, r * 6 + 5]);
      (v === vP ? looksP : looks).push(j);
    }
  }
  // the shop rows, shoulder to shoulder, with the odd gap of a lane between them
  const row = (side, from, to, offOf, block) => {
    let i = from;
    while (i < to) {
      const w = 5.5 + R() * 5, n = Math.max(4, Math.round(w / 1.2));
      const mid = i + (n >> 1);
      if (!near(mid, block, n >> 1)) {
        const dep = 9 + R() * 4, dv = divided(mid);
        let fl = dv ? 3 + ((R() * 5) | 0) : 2 + ((R() * 4.6) | 0);
        if (svc[mid] > 0) fl = Math.min(fl, 3);
        put(mid, {
          type: 'kbld', off: side * (offOf(mid) + dep / 2) / 7, r: R(), w, dep, fl,
          wall: WALL[(R() * WALL.length) | 0], side: R() < 0.45 ? SIDE[(R() * SIDE.length) | 0] : null,
          shop: (R() * SHOPS.length) | 0,
          board: R() < 0.09 ? RING_BOARDS[(R() * RING_BOARDS.length) | 0] : null, rebar: R() < 0.35, solar: R() < 0.3,
        });
      }
      i += n + (R() < 0.12 ? 2 + ((R() * 4) | 0) : 0);
    }
  };
  const leftFront = i => RW + FOOT + 0.4 + svc[i];
  const rightFront = i => (divided(i) ? FP2 + 0.6 : RW + FOOT + 0.4) + svc[i];
  row(-1, 22, N - 4, leftFront, [...clearL, ...lookL]);
  row(1, 22, N - 4, rightFront, [...clearR, ...lookR]);

  // the green stretches of the widened road (Sanepa to Balkhu and on): trees both sides
  const green = i => divided(i) && ((i > at(0.04) && i < at(0.16)) || (i > at(0.2) && i < at(0.26)) || R() < 0.25);
  for (let i = 30; i < N - 6; i += 6) {
    if (near(i, busy, 2)) continue;
    const dv = divided(i);
    if (dv) {
      // the median: shrubs, flower beds and small trees, and the tall double-arm lamps every 30 m
      if (i % 24 === 0) put(i, { type: 'klamp', off: (RW + MED / 2) / 7 });
      else put(i, { type: 'kmed', off: (RW + MED / 2) / 7, r: R() });
      if (green(i) && i % 12 === 0 && !svc[i + 3]) {
        put(i + 3, { type: 'ktree', off: -(RW + 1.9) / 7, r: R() });
        put(i + 3, { type: 'ktree', off: (IN1 + 1.8) / 7, r: R() });
      }
    } else if (i % 18 === 0 && R() < 0.35 && !svc[i + 2]) put(i + 2, { type: 'ktree', off: -(RW + 2.2) / 7, r: R() });
  }
  // concrete poles and their wires: both sides on the old road, the left on the new
  const poles = [];
  for (const side of [-1, 1]) {
    for (let i = 26 + (side > 0 ? 9 : 0); i < N - 6; i += 21) {
      if (near(i, busy, 3) || svc[i] || (side < 0 && i > ek - 70 && i < ek + 30) || (side > 0 && (divided(i) || (i > air[0] - 10 && i < air[1] + 10)))) continue;
      const off = side * (RW + 0.55) / 7;
      put(i, { type: 'kpole', off, r: R() });
      poles.push({ i, off });
    }
  }
  // the old road: trucks, tempos and microbuses parked on the verge, the odd stretch of construction hoarding
  for (let i = divEnd + 30; i < N - 30; i += 40 + ((R() * 50) | 0)) {
    if (near(i, busy, 8)) continue;
    const side = R() < 0.65 ? -1 : 1;
    if (side > 0 && i > air[0] - 10 && i < air[1] + 10) continue;
    if (R() < 0.22) put(i, { type: 'kfence', off: side * 1.5, r: R() });
    else put(i, { type: 'kpark', off: side * 1.36, r: R() });
  }
  // the forest edge along the road from the airport to the Bagmati
  for (let i = forest[0]; i < forest[1]; i += 3) for (const side of [-1, 1]) if (R() < 0.8 && !(side > 0 && i > vP.i - 60)) {
    put(i, { type: 'ktree', off: side * (RW + FOOT + 1.2 + R() * 3) / 7, r: R() });
    if (R() < 0.6) put(i + 1, { type: 'ktree', off: side * (RW + FOOT + 6 + R() * 6) / 7, r: R() });
  }
  // bus stops
  for (let i = 160; i < N - 60; i += 300 + ((R() * 120) | 0)) if (!near(i, busy, 10) && !svc[i]) put(i, { type: 'kstop', off: -(RW + 1.9) / 7, r: R() });
  // overhead footbridges: Koteshwor and Gwarko on the new road, and a few more
  const feet = [at(0.12), at(0.205), chowks[3].i - 150, chowks[4].i + 34, at(0.47), at(0.69), at(0.85)];
  for (const i of feet) put(i, { type: 'kfoot', off: 0, div: divided(i), txt: RING_BOARDS[(R() * RING_BOARDS.length) | 0] });
  // junctions: the green signs ahead, the side roads, the police booth and the lights
  for (const c of chowks) {
    put(c.i - 26, { type: 'kgantry', off: 0, div: c.div, txt: c.name, sub: c.sub, svc: svc[c.i - 26] });
    put(c.i, { type: 'kchowk', off: 0, div: c.div, sides: c.sides, r: R(), svc: svc[c.i] });
  }
  put(chowks[4].i + 14, { type: 'pagoda', off: -2.6, r: 0.5 });
  put(chowks[6].i + 24, { type: 'airgate', off: 0 });                     // Tribhuvan International's gate, just past Sinamangal
  for (const b of bridges) put(b.i, { type: 'kbridge', off: 0, len: (b.b1 - b.b0) * 1.2, div: divided(b.i), name: b.name });
  // the fence opens where the airport road leaves past the Sinamangal gate
  put((air[0] + air[1]) >> 1, { type: 'airport', off: 0, len: (air[1] - air[0]) * 1.2, gapZ: (((air[0] + air[1]) >> 1) - (chowks[6].i + 24)) * 1.2 });
  put(park, { type: 'buspark', off: 0 });
  put(hosp, { type: 'hospital', off: 0 });
  put(ek, { type: 'ekoffice', off: 0 });
  put(stupa, { type: 'kstupa', off: -3.0 });                              // the Chabahil (Charumati) stupa on its little square, inside the ring
  for (const [v, type] of [[vS, 'swayambhu'], [vD, 'dharahara'], [vB, 'boudha']]) put(v.i, { type, off: 0, wx: v.wx, wz: v.wz });
  put(vP.i, { type: 'pashupati', off: 0, wx: vP.wx, wz: vP.wz });
  // landmarks that need the city carpet cleared round them: [i, off, radius m] or [world x, world z, radius m, true]
  const holes = [[vB.wx, vB.wz, 110, true], [vP.wx, vP.wz, 62, true], [vS.wx, vS.wz, 165, true], [vD.wx, vD.wz, 70, true], [park, 7.5, 50], [hosp, 3.8, 40]];
  // a low lane cut through the city along the line of sight, so the blocks
  // behind the shop rows do not hide the landmark from the road
  for (const [v, js] of [[vS, [vS.i - 160, vS.i - 80, vS.i]], [vD, [vD.i - 40, vD.i - 16, vD.i + 8, vD.i + 24, vD.i + 40]], [vB, [vB.i - 160, vB.i - 80, vB.i, ...looks.filter((_, k) => k % 2 === 0)]], [vP, looksP.filter((_, k) => k % 2 === 0)]]) for (const j of js) {
    tp(j * 200, 0, P);
    const dx = v.wx - P.x, dz = v.wz - P.z, len = Math.hypot(dx, dz);
    for (let t = 45; t < len - 40; t += 22) holes.push([P.x + dx * t / len, P.z + dz * t / len, 16, true]);
  }
  return { vistas: [vS, vD, vB, vP], grade: grades.g, grades: grades.spans, svc, forest: [forest[0], bridges[1].b1 + 70], N, divEnd, chowks, bridges, air, poles, gaps, holes, park, hosp };
}

// ---------- the street itself: footpaths, median, the other carriageway, railings, wires, side roads ----------
export function buildRingStreet(info, api) {
  const { trackPos, SEG, lam, canvasTex, N, groundUnder, streetY } = api;
  const g = new THREE.Group();
  const P = { x: 0, y: 0, z: 0, h: 0 };
  const inGap = i => info.gaps.some(([a, b]) => i >= a && i < b);
  // the junctions the Ring Road now passes under or over: its median runs straight through them
  const graded = i => info.grades.some(sp => Math.abs(i - sp.c) < 7);
  const div = i => i < info.divEnd;
  // one ribbon: profile [[w metres from centre, dy, u]], on the given side, over segments that pass keep(i);
  // street: at the level of the street beside the road rather than the road itself (they part at Kalanki and Gwarko)
  const ribbon = (profile, side, keep, mat, vlen, street = false) => {
    const pos = [], uv = [], idx = [], K = (typeof profile === 'function' ? profile(0) : profile).length;
    let n = 0;
    for (let i = 0; i < N; i++) {
      if (!keep(i)) continue;
      const base = n;
      for (const ii of [i, i + 1]) {
        for (const [w, dy, u] of (typeof profile === 'function' ? profile(ii) : profile)) {
          trackPos(ii * SEG, side * w / 7, P);
          pos.push(P.x, (street ? streetY(ii) : P.y) + dy, P.z); uv.push(u, ii * 1.2 / vlen);
        }
        n += K;
      }
      for (let k = 0; k < K - 1; k++) {
        const a = base + k, b = base + K + k;
        if (side > 0) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  // grey interlocking pavers with the concrete kerb on the road side (u 0 to 0.1)
  const paver = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#a9a69f'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#bdbab3'; c.fillRect(0, 0, 26, h);
    c.fillStyle = '#8f8c86'; c.fillRect(24, 0, 2, h);
    for (let y = 0; y < h; y += 16) for (let x = 26 + ((y / 16) % 2) * 12; x < w; x += 24) {
      c.fillStyle = ['#a29f98', '#aeaba4', '#9c9992', '#b3b0a8'][((x * 7 + y * 3) / 8 | 0) % 4];
      c.fillRect(x + 1, y + 1, 22, 14);
    }
  });
  // the median top: concrete kerbs with a planted bed between
  const medTex = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#b9b6ae'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#5b4a36'; c.fillRect(30, 0, w - 60, h);
    for (let k = 0; k < 900; k++) { c.fillStyle = ['#4f7a3a', '#5f8a44', '#3e6630', '#6b9a4c'][k % 4]; c.fillRect(30 + Math.random() * (w - 66), Math.random() * h, 6, 5); }
    c.fillStyle = '#8f8c86'; c.fillRect(28, 0, 2, h); c.fillRect(w - 30, 0, 2, h);
  });
  // the other carriageway: three lanes, yellow edge lines, white dashes
  const asphalt = canvasTex(256, 512, (c, w, h) => {
    c.fillStyle = '#56585d'; c.fillRect(0, 0, w, h);
    for (let k = 0; k < 5000; k++) { c.fillStyle = ['#4a4c50', '#62646a', '#3e4044', '#6e7076'][k % 4]; c.globalAlpha = 0.5; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    c.globalAlpha = 1; c.fillStyle = '#e2b62a'; c.fillRect(6, 0, 5, h); c.fillRect(w - 11, 0, 5, h);
    c.fillStyle = '#eeeeee'; for (const u of [1 / 3, 2 / 3]) c.fillRect(u * w - 2, 0, 4, h * 0.35);
  });
  const mPaver = lam('#ffffff', { map: paver }), mMed = lam('#ffffff', { map: medTex }), mAsph = lam('#ffffff', { map: asphalt });
  const kerb = (w0, w1) => [[w0, 0, 0], [w0, 0.2, 0.06], [w0 + 0.25, 0.2, 0.1], [w1, 0.2, 1]];
  // Gwarko: the service roads at street level beside the flyover, two lanes each
  const sv = i => info.svc[Math.max(0, Math.min(N, i))], hasSv = i => sv(i) > 0 || sv(i + 1) > 0;
  const svTex = canvasTex(256, 512, (c, w, h) => {
    c.fillStyle = '#56585d'; c.fillRect(0, 0, w, h);
    for (let k = 0; k < 5000; k++) { c.fillStyle = ['#4a4c50', '#62646a', '#3e4044', '#6e7076'][k % 4]; c.globalAlpha = 0.5; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    c.globalAlpha = 1; c.fillStyle = '#e2b62a'; c.fillRect(w - 12, 0, 6, h);
    c.fillStyle = '#eeeeee'; c.fillRect(w * 0.54 - 2, 0, 4, h * 0.35);
  });
  const mSv = lam('#ffffff', { map: svTex });
  ribbon(ii => [[RW - 0.2, 0.025, 0], [RW + sv(ii), 0.025, 1]], -1, hasSv, mSv, 12, true);
  ribbon(ii => [[IN1 - 0.2, 0.025, 0], [IN1 + sv(ii), 0.025, 1]], 1, i => div(i) && hasSv(i), mSv, 12, true);
  const kerbS = (w0, w1) => ii => kerb(w0 + sv(ii), w1 + sv(ii));
  // left footpath, all the way round
  ribbon(kerbS(RW, RW + FOOT), -1, i => !inGap(i), mPaver, 2, true);
  // right: a footpath on the old road; the median, the other carriageway and its footpath on the new
  ribbon(kerbS(RW, RW + FOOT), 1, i => !div(i) && !inGap(i), mPaver, 2, true);
  ribbon([[RW, 0, 0], [RW, 0.25, 0.06], [RW + 0.3, 0.25, 0.115], [MED1 - 0.3, 0.25, 0.885], [MED1, 0.25, 0.94], [MED1, 0, 1]], 1, i => div(i) && (!inGap(i) || graded(i)), mMed, 2);
  ribbon([[MED1, 0.02, 0], [IN1, 0.02, 1]], 1, i => div(i), mAsph, 12);
  ribbon(kerbS(IN1, FP2), 1, i => div(i) && !inGap(i), mPaver, 2, true);
  // the junction box itself, across the median gap; at Kalanki it is the deck over the
  // cutting, at Gwarko the crossroads down under the flyover
  for (const c of info.chowks) {
    const sp = info.grades.find(q => q.c === c.i);
    if (sp) {
      const w0 = -(RW + FOOT + sv(c.i)), w1 = (c.div ? FP2 : RW + FOOT) + sv(c.i);
      ribbon([[w0, 0.03, 0.02], [w1, 0.03, 0.98]], 1, i => i >= c.i - sp.open && i < c.i + sp.open, mAsph, 12, true);
    } else if (c.div) ribbon([[RW - 0.5, 0.015, 0.05], [IN1, 0.015, 0.95]], 1, i => i >= c.i - 6 && i < c.i + 6, mAsph, 12);
  }
  // grey steel railings along the new road, with openings at the bus stops and every so often
  const railMat = lam('#9ea3a8', { side: THREE.DoubleSide });
  const railKeep = (i, side) => div(i) && !inGap(i) && (i % 70) > 4 && !hasSv(i);
  for (const [side, w] of [[-1, RW + 0.32], [1, IN1 + 0.32]]) {
    for (const y of [0.62, 1.02]) ribbon([[w, y, 0], [w, y + 0.08, 1]], side, i => railKeep(i, side), railMat, 4, true);
  }
  const posts = [];
  for (const [side, w] of [[-1, RW + 0.32], [1, IN1 + 0.32]]) for (let i = 0; i < N; i += 2) if (railKeep(i, side)) { trackPos(i * SEG, side * w / 7, P); posts.push([P.x, streetY(i) + 0.2, P.z, P.h]); }
  const postMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.9, 0.07).translate(0, 0.45, 0), railMat, posts.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  posts.forEach(([x, y, z, h], k) => { m4.compose(v.set(x, y, z), q.setFromAxisAngle(up, -h), sc.set(1, 1, 1)); postMesh.setMatrixAt(k, m4); });
  g.add(postMesh);

  // side roads at the junctions, running out into the city and down to the valley floor
  const pos = [], uv = [], idx = [];
  for (const c of info.chowks) for (const sd of c.sides) {
    const side = sd === 'L' ? -1 : 1, w0 = (side < 0 ? RW + FOOT : c.div ? FP2 : RW + FOOT) + sv(c.i), o = pos.length / 3;
    trackPos(c.i * SEG, 0, P);
    const h = P.h, ax = Math.sin(h), az = -Math.cos(h);             // along the ring road
    for (let k = 0, w = w0 - 0.5; w <= 130; w += 6, k++) {
      const y = groundUnder(c.i * SEG, side * w / 7) + 0.03;
      trackPos(c.i * SEG, side * w / 7, P);
      for (const e of [-6, 6]) { pos.push(P.x + ax * e, y, P.z + az * e); uv.push(e < 0 ? 0 : 1, w / 12); }
      if (k) { const a = o + (k - 1) * 2; if (side > 0) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
  }
  {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    const sr = new THREE.Mesh(geo, lam('#ffffff', { map: asphalt, side: THREE.DoubleSide }));
    sr.receiveShadow = true;
    g.add(sr);
  }

  // the wires: four sagging strands from each pole to the next one along the same side
  const wires = [];
  const bySide = [-1, 1].map(sd => info.poles.filter(p => Math.sign(p.off) === sd).sort((a, b) => a.i - b.i));
  const top = p => { trackPos(p.i * SEG, p.off, P); return [P.x, groundUnder(p.i * SEG, p.off) + 8.2, P.z]; };
  for (const list of bySide) for (let k = 1; k < list.length; k++) {
    if (list[k].i - list[k - 1].i > 30) continue;
    const A = top(list[k - 1]), B = top(list[k]);
    for (let s = 0; s < 4; s++) {
      const dy = -s * 0.42, dx = (s % 2 ? 0.35 : -0.35);
      let prev = null;
      for (let t = 0; t <= 4; t++) {
        const f = t / 4, sag = 0.9 * 4 * f * (1 - f) * (1 + s * 0.15);
        const pt = [A[0] + (B[0] - A[0]) * f + dx * Math.cos(-0), A[1] + (B[1] - A[1]) * f + dy - sag, A[2] + (B[2] - A[2]) * f];
        if (prev) wires.push([prev, pt]);
        prev = pt;
      }
    }
  }
  const wireMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.045, 1, 0.045).translate(0, 0.5, 0), lam('#1e1e1e'), Math.max(1, wires.length));
  const a = new THREE.Vector3(), b2 = new THREE.Vector3(), dir = new THREE.Vector3();
  wires.forEach(([p0, p1], k) => {
    a.set(...p0); b2.set(...p1); dir.subVectors(b2, a);
    const len = dir.length(); dir.normalize();
    q.setFromUnitVectors(up, dir);
    m4.compose(a, q, sc.set(1, len, 1));
    wireMesh.setMatrixAt(k, m4);
  });
  wireMesh.count = wires.length;
  wireMesh.castShadow = false;
  g.add(wireMesh);
  return g;
}

// ---------- Kalanki underpass and Gwarko flyover: retaining walls, parapets, decks ----------
export function buildRingGrade(info, api) {
  const { trackPos, SEG, lam, canvasTex, streetY } = api;
  const g = new THREE.Group();
  const P = { x: 0, y: 0, z: 0, h: 0 };
  // the walls of both are precast panels, about a metre and a half square,
  // laid in staggered courses with dark joints (6 m of wall to the texture)
  const conc = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#9b978e'; c.fillRect(0, 0, w, h);
    for (let row = 0; row < 4; row++) for (let col = -1; col < 4; col++) {
      const x = col * 64 + (row % 2) * 32, y = row * 64;
      c.fillStyle = ['#c4c0b6', '#bcb8ae', '#cbc7bd', '#b6b2a8'][(row * 5 + col + 8) % 4];
      c.fillRect(x + 3, y + 3, 58, 58);
      c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(x + 3, y + 3, 58, 4);
      c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(x + 3, y + 57, 58, 4);
    }
    for (let k = 0; k < 1800; k++) { c.fillStyle = ['#aaa59a', '#d0ccc2', '#a19c91'][k % 3]; c.globalAlpha = 0.35; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    c.globalAlpha = 1;
  });
  conc.wrapS = conc.wrapT = THREE.RepeatWrapping;
  // Kalanki's walls are plain cast concrete, poured in bays with a joint every 6 m
  const plain = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#c9c6bf'; c.fillRect(0, 0, w, h);
    for (let k = 0; k < 2200; k++) { c.fillStyle = ['#bdb9b1', '#d3d0c9', '#b4b0a8'][k % 3]; c.globalAlpha = 0.35; c.fillRect(Math.random() * w, Math.random() * h, 2, 3); }
    c.globalAlpha = 1; c.fillStyle = '#9d9a93'; c.fillRect(0, 0, 3, h);
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(60,55,45,0.18)');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
  });
  plain.wrapS = plain.wrapT = THREE.RepeatWrapping;
  // Gwarko's parapets: concrete barriers painted in black and white diagonal bands
  const stripe = canvasTex(128, 64, (c, w, h) => {
    c.fillStyle = '#f2f2ee'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#1d1d1d';
    for (const x0 of [-64, 0, 64, 128]) { c.beginPath(); c.moveTo(x0, h); c.lineTo(x0 + 32, h); c.lineTo(x0 + 64, 0); c.lineTo(x0 + 32, 0); c.fill(); }
  });
  stripe.wrapS = stripe.wrapT = THREE.RepeatWrapping;
  const mWall = lam('#ffffff', { map: conc, side: THREE.DoubleSide }), mCope = lam('#d6d1c6', { side: THREE.DoubleSide }), mDark = lam('#7f7b73', { side: THREE.DoubleSide });
  const mSteel = lam('#8e979e', { side: THREE.DoubleSide });
  const mPlain = lam('#ffffff', { map: plain, side: THREE.DoubleSide }), mStripe = lam('#ffffff', { map: stripe, side: THREE.DoubleSide });
  mStripe.userData.vs = 1.1; mStripe.userData.us = 2.4;
  const frames = [];
  const quads = new Map();
  // u runs on along the road so the panel courses do not restart at every segment
  const quad = (mat, a, b, c, d, u0 = 0, u1 = null) => { if (!quads.has(mat)) quads.set(mat, []); quads.get(mat).push([a, b, c, d, u0, u1]); };
  // steel: the railing along the top of every parapet, and the street lights on it
  const posts = [], lamps = [];
  const at = (i, w, y) => { trackPos(i * SEG, w / 7, P); return [P.x, y, P.z]; };
  const yr = j => { trackPos(j * SEG, 0, P); return P.y; };
  for (const sp of info.grades) {
    const div = sp.c < info.divEnd, wl = -(RW + 0.12), wr = (div ? IN1 : RW) + 0.12;
    for (let i = sp.a; i < sp.b; i++) {
      const r0 = yr(i), r1 = yr(i + 1), s0 = streetY(i), s1 = streetY(i + 1);
      const lim = sp.type === 'over' ? 0.3 : 0.05;
      if (Math.abs(r0 - s0) < lim && Math.abs(r1 - s1) < lim) continue;
      const open = sp.type === 'over' && Math.abs(i + 0.5 - sp.c) < sp.open;
      const bot = (r, st) => (open ? r - 1.5 : Math.min(r, st) - 0.3), top = (r, st) => Math.max(r, st) + 1.05;
      const mW = sp.type === 'under' ? mPlain : mWall;
      for (const w of [wl, wr]) {
        // the wall face, from the low side up to the parapet, its coping and its back
        const u0 = i * SEG * 0.006 / 6, u1 = (i + 1) * SEG * 0.006 / 6;
        quad(mW, at(i, w, bot(r0, s0)), at(i + 1, w, bot(r1, s1)), at(i + 1, w, top(r1, s1)), at(i, w, top(r0, s0)), u0, u1);
        // up on the flyover, the barrier facing the traffic is painted in bands
        if (sp.type === 'over' && r0 > s0 + 0.3) {
          const wi = w - Math.sign(w) * 0.03;
          quad(mStripe, at(i, wi, r0), at(i + 1, wi, r1), at(i + 1, wi, r1 + 1.05), at(i, wi, r0 + 1.05), i * SEG * 0.006 / 2.4, (i + 1) * SEG * 0.006 / 2.4);
        }
        const o = Math.sign(w) * 0.45;
        quad(mCope, at(i, w, top(r0, s0)), at(i + 1, w, top(r1, s1)), at(i + 1, w + o, top(r1, s1)), at(i, w + o, top(r0, s0)));
        quad(mW, at(i, w + o, top(r0, s0)), at(i + 1, w + o, top(r1, s1)), at(i + 1, w + o, bot(r1, s1)), at(i, w + o, bot(r0, s0)), u0, u1);
        // two steel rails on posts along the coping
        const wm = w + o / 2;
        for (const hy of [0.55, 1.0]) quad(mSteel, at(i, wm, top(r0, s0) + hy), at(i + 1, wm, top(r1, s1) + hy), at(i + 1, wm, top(r1, s1) + hy + 0.07), at(i, wm, top(r0, s0) + hy + 0.07));
        if (i % 2 === 0) { const q = at(i, wm, top(r0, s0)); posts.push(q); }
        if (i % 26 === 0) { const q = at(i, wm, top(r0, s0)); trackPos(i * SEG, 0, P); lamps.push([q, P.h, Math.sign(w)]); }
      }
      // Kalanki: either side of the tunnel the cutting is roofed with a row of
      // concrete frames, each a little lower than the last, closing down like
      // a funnel to the tunnel mouth
      if (sp.type === 'under') {
        const k = Math.abs(i - sp.c) - sp.open, K = 22;
        if (k >= 0 && k < K) frames.push([i, s0 - 1.2 + 1.75 * k / K, r0, wl, wr]);
      }
      // Gwarko: the deck soffit over the crossroads
      if (open) quad(mDark, at(i, wl, r0 - 1.5), at(i + 1, wl, r1 - 1.5), at(i + 1, wr, r1 - 1.5), at(i, wr, r0 - 1.5));
      // Kalanki: the soffit of the deck carrying the crossroads over the cutting
      if (sp.type === 'under' && Math.abs(i + 0.5 - sp.c) < sp.open)
        quad(mDark, at(i, wl, s0 - 1.2), at(i + 1, wl, s1 - 1.2), at(i + 1, wr, s1 - 1.2), at(i, wr, s0 - 1.2));
    }
    // the abutment faces at either end of the Gwarko span, the deck edges at Kalanki
    for (const e of [-1, 1]) {
      const i = sp.c + e * sp.open, r = yr(i), st = streetY(i);
      if (sp.type === 'over') quad(mWall, at(i, wl, st - 0.2), at(i, wr, st - 0.2), at(i, wr, r - 1.5), at(i, wl, r - 1.5));
      else quad(mWall, at(i, wl, st - 1.2), at(i, wr, st - 1.2), at(i, wr, st + 0.05), at(i, wl, st + 0.05));
    }
  }
  for (const [mat, list] of quads) {
    const pos = [], uv = [], idx = [];
    for (const [a, b, c, d, u0, u1] of list) {
      const o = pos.length / 3;
      pos.push(...a, ...b, ...c, ...d);
      const vs = mat.userData.vs || 6, ue = u1 === null ? u0 + Math.hypot(b[0] - a[0], b[2] - a[2]) / 6 : u1;
      const v0 = mat === mStripe ? 0 : a[1] / vs;
      if (mat === mStripe) uv.push(u0, 0, ue, 0, ue, 1, u0, 1);
      else uv.push(u0, v0, ue, b[1] / vs, ue, c[1] / vs, u0, d[1] / vs);
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    g.add(m);
  }
  // railing posts, and the tall street lights with their arm out over the carriageway
  const M4 = new THREE.Matrix4(), Qn = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), Sc = new THREE.Vector3(), Ps = new THREE.Vector3();
  // the Kalanki frames: a beam across the cutting and a rib down each wall
  const fb = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mPlain, frames.length * 3);
  let nf = 0;
  for (const [i, yb, yr0, wl, wr] of frames) {
    trackPos(i * SEG, 0, P); const rot = Qn.setFromAxisAngle(Y, -P.h).clone();
    const q = at(i, (wl + wr) / 2, yb);
    fb.setMatrixAt(nf++, M4.compose(Ps.set(q[0], yb + 0.25, q[2]), rot, Sc.set(wr - wl, 0.5, 0.55)));
    for (const w of [wl + 0.18, wr - 0.18]) {
      const p2 = at(i, w, 0);
      fb.setMatrixAt(nf++, M4.compose(Ps.set(p2[0], (yr0 + yb) / 2, p2[2]), rot, Sc.set(0.36, yb - yr0, 0.55)));
    }
  }
  fb.count = nf;
  g.add(fb);
  const pm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), mSteel, posts.length);
  posts.forEach((q, k) => pm.setMatrixAt(k, M4.compose(Ps.set(q[0], q[1], q[2]), Qn.identity(), Sc.set(0.07, 1.07, 0.07))));
  g.add(pm);
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.13, 1, 6).translate(0, 0.5, 0), mSteel, lamps.length);
  const arm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mSteel, lamps.length);
  const head = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lam('#f4f1dc', { emissive: '#8a856a' }), lamps.length);
  lamps.forEach(([q, h, sd], k) => {
    // the arm reaches in over the road, away from the wall
    const ix = -Math.cos(h) * sd, iz = -Math.sin(h) * sd, rot = Qn.setFromAxisAngle(Y, -h);
    pole.setMatrixAt(k, M4.compose(Ps.set(q[0], q[1], q[2]), Qn.identity(), Sc.set(1, 9, 1)));
    arm.setMatrixAt(k, M4.compose(Ps.set(q[0] + ix * 1.1, q[1] + 8.9, q[2] + iz * 1.1), rot, Sc.set(2.2, 0.12, 0.12)));
    head.setMatrixAt(k, M4.compose(Ps.set(q[0] + ix * 2.1, q[1] + 8.78, q[2] + iz * 2.1), rot, Sc.set(0.8, 0.16, 0.35)));
  });
  g.add(pole, arm, head);
  return g;
}

// ---------- the rivers under the two bridges ----------
export function buildRingRivers(info, api) {
  const { trackPos, SEG, lam, canvasTex, groundY, waterY, waterTex } = api;
  const g = new THREE.Group();
  const P = { x: 0, y: 0, z: 0, h: 0 };
  const rivers = [];
  for (const br of info.bridges) {
    trackPos(br.i * SEG, 0, P);
    const h = P.h, c = Math.cos(h), s = Math.sin(h), fx = Math.sin(h), fz = -Math.cos(h), ox = P.x, oz = P.z;
    const mid = w => riverMid(br.i, w);
    const wet = () => 14, dry = w => 27 + 5 * Math.sin(w / 90);
    rivers.push({ ox, oz, c, s, fx, fz, mid, dry });
    const band = (half, y, mat, uw) => {
      const pts = [], uv = [], ix = [];
      let k = 0;
      for (let w = -950; w <= 950; w += 15, k++) {
        const m = mid(w), hw = half(w);
        for (const sd of [-1, 1]) { const a = m + sd * hw; pts.push(ox + fx * a + c * w, y, oz + fz * a + s * w); uv.push(sd > 0 ? uw : 0, w / 30); }
        if (k) { const q = (k - 1) * 2; ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(ix); geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      g.add(mesh);
    };
    // grey shingle and rubbish-strewn banks, then the slow grey-green water of a city river
    band(dry, groundY + 0.12, lam('#ffffff', { side: THREE.DoubleSide, map: canvasTex(128, 128, (cx, w, hh) => {
      cx.fillStyle = '#8d8a7e'; cx.fillRect(0, 0, w, hh);
      for (let k = 0; k < 700; k++) { cx.fillStyle = ['#7a776c', '#a29e92', '#6b7a52', '#5f6e48', '#b0ab9c'][k % 5]; cx.fillRect(Math.random() * w, Math.random() * hh, 3, 3); }
    }) }), 4);
    const wt = waterTex().clone(); wt.needsUpdate = true; wt.repeat.set(1, 1);
    band(wet, waterY, new THREE.MeshPhongMaterial({ color: 0x8e9c86, map: wt, shininess: 60, specular: 0x556655, side: THREE.DoubleSide }), 3);
  }
  // a point's distance from the nearest river channel, for keeping the city off the banks
  const riverOff = (x, z) => {
    let best = Infinity;
    for (const r of rivers) {
      const dx = x - r.ox, dz = z - r.oz, w = dx * r.c + dz * r.s, a = dx * r.fx + dz * r.fz;
      if (Math.abs(w) > 950) continue;
      best = Math.min(best, Math.abs(a - r.mid(w)) - r.dry(w));
    }
    return best;
  };
  return { g, riverOff };
}

// ---------- the city: thousands of houses filling the valley floor beyond the road ----------
export function buildRingCity(info, api, R, riverOff) {
  const { trackPos, SEG, lam, canvasTex, groundY, N, lite } = api;
  const P = { x: 0, y: 0, z: 0, h: 0 };
  // the road as points in a coarse spatial hash
  const CELL = 60, hash = new Map(), pts = [];
  for (let i = 0; i <= N; i += 3) {
    trackPos(i * SEG, 0, P);
    const p = { i, x: P.x, z: P.z, y: P.y, h: P.h };
    pts.push(p);
    const k = ((P.x / CELL) | 0) + ',' + ((P.z / CELL) | 0);
    if (!hash.has(k)) hash.set(k, []);
    hash.get(k).push(p);
  }
  const nearest = (x, z) => {
    const cx = (x / CELL) | 0, cz = (z / CELL) | 0;
    let best = null, bd = Infinity;
    for (let r = 1; r <= 3 && !best; r++) {
      for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
        const l = hash.get((cx + a) + ',' + (cz + b));
        if (l) for (const p of l) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = p; } }
      }
    }
    return best ? { p: best, d: Math.sqrt(bd) } : null;
  };
  const holes = info.holes.map(([i, off, rad, world]) => { if (world) return [i, off, rad]; trackPos(i * SEG, off, P); return [P.x, P.z, rad]; });
  // the airport: everything between the road and the far side of the runway
  trackPos(info.air[0] * SEG, 0, P); const a0 = { ...P };
  trackPos(info.air[1] * SEG, 0, P); const a1 = { ...P };
  const inAirport = (x, z) => {
    const ax = a1.x - a0.x, az = a1.z - a0.z, L2 = ax * ax + az * az, t = ((x - a0.x) * ax + (z - a0.z) * az) / L2;
    if (t < -0.05 || t > 1.05) return false;
    const c = Math.cos(a0.h), s = Math.sin(a0.h), w = (x - a0.x) * c + (z - a0.z) * s;
    return w > 0 && w < 300;
  };
  let bx0 = Infinity, bx1 = -Infinity, bz0 = Infinity, bz1 = -Infinity;
  for (const p of pts) { bx0 = Math.min(bx0, p.x); bx1 = Math.max(bx1, p.x); bz0 = Math.min(bz0, p.z); bz1 = Math.max(bz1, p.z); }
  const REACH = lite ? 520 : 820, list = [], trees = [];
  // the Pashupati woods: all round the temple, and both banks short of the bridge
  trackPos(info.bridges[1].i * SEG, 0, P); const wb = { ...P }, vp = info.vistas[3];
  const woods = (x, z) => {
    if ((x - vp.wx) ** 2 + (z - vp.wz) ** 2 < 300 * 300) return true;
    const dx = x - wb.x, dz = z - wb.z;
    return dx * dx + dz * dz < 320 * 320 && dx * Math.sin(wb.h) - dz * Math.cos(wb.h) < 0;
  };
  for (let x = bx0 - REACH; x < bx1 + REACH; x += 17) {
    for (let z = bz0 - REACH; z < bz1 + REACH; z += 17) {
      const far = R();
      const jx = x + (R() - 0.5) * 6, jz = z + (R() - 0.5) * 6;
      const n = nearest(jx, jz);
      if (!n || n.d > REACH) continue;
      // thinner further out, where the haze takes them anyway
      if (n.d > 300 && far < (n.d - 300) / (REACH - 300) * (lite ? 0.75 : 0.55)) continue;
      const { p } = n, c = Math.cos(p.h), s = Math.sin(p.h), across = (jx - p.x) * c + (jz - p.z) * s, side = Math.sign(across);
      const minD = (side > 0 && p.i < info.divEnd ? 43 : 28) + info.svc[p.i];
      if (n.d < minD) continue;
      if (info.chowks.some(ch => Math.abs(ch.i - p.i) * 1.2 < 12)) continue;
      if (riverOff(jx, jz) < 6) continue;
      if (holes.some(([hx, hz, r]) => (hx - jx) ** 2 + (hz - jz) ** 2 < r * r)) continue;
      if (inAirport(jx, jz)) continue;
      if ((p.i >= info.forest[0] && p.i <= info.forest[1] && n.d < 420) || woods(jx, jz)) {
        const k = Math.min(1, Math.max(0, (n.d - RW - 60) / 70));
        for (let t = 0; t < 2; t++) trees.push({ x: jx + (R() - 0.5) * 12, z: jz + (R() - 0.5) * 12, y: p.y + (groundY - p.y) * k, s: 0.8 + R() * 0.6, c: R() });
        continue;
      }
      // ground height: the road's flat shoulder, easing down to the valley floor
      const k = Math.min(1, Math.max(0, (n.d - RW - 60) / 70)), y = p.y + (groundY - p.y) * k;
      const tall = R(), fl = tall < 0.015 ? 9 + ((R() * 6) | 0) : 2 + ((R() * R() * 6) | 0);
      list.push({ x: jx, z: jz, y, h: fl * 3 + 0.8, w: 8 + R() * 6, d: 9 + R() * 6, rot: -p.h + (R() - 0.5) * 0.25, wall: R(), roof: R(), tank: R() });
    }
  }
  // walls carry a window grid; the roof face maps to the plain corner of the texture
  const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const uv = geo.attributes.uv;
  for (let v = 8; v < 12; v++) uv.setXY(v, 0.02, 0.02);              // the +y face
  const winTex = canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) {
      c.fillStyle = '#c9c4ba'; c.fillRect(14 + k * 38, 10 + r * 30, 26, 18);
      c.fillStyle = ['#4d6575', '#5a6f7a', '#3e5260', '#6a7d88'][(r + k) % 4]; c.fillRect(16 + k * 38, 12 + r * 30, 22, 14);
    }
  }, { repeat: false });
  const g = new THREE.Group();
  // the forest round Pashupati: round crowns on short trunks, several greens
  if (trees.length) {
    const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), lam('#ffffff', { flatShading: true }), trees.length);
    const trunk = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 1, 0.5).translate(0, 0.5, 0), lam('#5a4432'), trees.length);
    const tq = new THREE.Quaternion(), tm = new THREE.Matrix4(), tv = new THREE.Vector3(), ts = new THREE.Vector3(), tc = new THREE.Color();
    const greens = ['#2f5a2a', '#3c6b33', '#36652f', '#4a7a3a', '#294f26'];
    trees.forEach((o, k) => {
      tm.compose(tv.set(o.x, o.y - 0.5, o.z), tq.identity(), ts.set(1, 4 * o.s + 0.5, 1)); trunk.setMatrixAt(k, tm);
      tq.setFromAxisAngle(new THREE.Vector3(0, 1, 0), o.c * 6);
      tm.compose(tv.set(o.x, o.y + 6 * o.s, o.z), tq, ts.set(4.2 * o.s, 4.6 * o.s, 4.2 * o.s)); crown.setMatrixAt(k, tm);
      crown.setColorAt(k, tc.set(greens[(o.c * greens.length) | 0]));
    });
    g.add(trunk, crown);
  }
  const walls = new THREE.InstancedMesh(geo, lam('#ffffff', { map: winTex }), list.length);
  const roofs = list.filter(o => o.roof < 0.38), tanks = list.filter(o => o.roof >= 0.38 && o.tank < 0.7);
  const roofM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lam('#ffffff'), Math.max(1, roofs.length));
  const tankM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.55, 0.55, 1.3, 6, 1, true).translate(0, 0.65, 0), lam('#1d1d1d'), Math.max(1, tanks.length));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const walls2 = WALL.concat(['#a5553a', '#b8b3aa', '#ece3cf', '#f3ead6']);
  list.forEach((o, k) => {
    q.setFromAxisAngle(up, o.rot);
    m4.compose(v.set(o.x, o.y - 2, o.z), q, sc.set(o.w, o.h + 2, o.d));
    walls.setMatrixAt(k, m4);
    walls.setColorAt(k, col.set(walls2[(o.wall * walls2.length) | 0]));
  });
  roofs.forEach((o, k) => {
    q.setFromAxisAngle(up, o.rot);
    // a shallow tin roof sheet, a touch wider than the walls, tilted one way
    const e = new THREE.Euler(0.06, o.rot, 0, 'YXZ');
    q.setFromEuler(e);
    m4.compose(v.set(o.x, o.y + o.h + 0.25, o.z), q, sc.set(o.w + 0.6, 0.18, o.d + 0.6));
    roofM.setMatrixAt(k, m4);
    roofM.setColorAt(k, col.set(ROOF[(o.roof / 0.38 * ROOF.length) | 0]));
  });
  tanks.forEach((o, k) => {
    q.setFromAxisAngle(up, o.rot);
    m4.compose(v.set(o.x + o.w * 0.2, o.y + o.h, o.z + o.d * 0.2), q, sc.set(1, 1, 1));
    tankM.setMatrixAt(k, m4);
  });
  roofM.count = roofs.length; tankM.count = tanks.length;
  for (const m of [walls, roofM, tankM]) { m.castShadow = false; m.receiveShadow = true; m.computeBoundingSphere(); g.add(m); }
  return g;
}

// ---------- what moves: planes in and out of Tribhuvan, along the runway beside the road ----------
export function makeRingLife(info, api) {
  const { trackPos, SEG, lam } = api;
  const g = new THREE.Group();
  const P = { x: 0, y: 0, z: 0, h: 0 };
  // a twin turboprop, the kind the domestic airlines fly: white, coloured tail and cheat line
  const plane = (tail, stripe) => {
    const p = new THREE.Group(), white = lam('#f2f2f0');
    const fus = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 22, 12).rotateX(Math.PI / 2), white); p.add(fus);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 8), white); nose.scale.set(1, 1, 1.8); nose.position.z = -11; p.add(nose);
    const tailc = new THREE.Mesh(new THREE.ConeGeometry(1.3, 5, 12).rotateX(Math.PI / 2), white); tailc.position.z = 13.5; p.add(tailc);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 22, 12, 1, true, Math.PI * 0.35, Math.PI * 0.3).rotateX(Math.PI / 2), lam(stripe)); band.rotation.z = Math.PI / 2; p.add(band);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(27, 0.35, 2.6), white); wing.position.set(0, 1.25, -1); p.add(wing);
    for (const sd of [-1, 1]) {
      const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 3.6, 8).rotateX(Math.PI / 2), white); eng.position.set(sd * 4.2, 0.95, -2); p.add(eng);
      const prop = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.2, 0.1), lam('#333333')); prop.position.set(sd * 4.2, 0.95, -3.9); p.add(prop);
      p.userData[sd < 0 ? 'pl' : 'pr'] = prop;
    }
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5, 3.6), lam(tail)); fin.position.set(0, 3.2, 13); fin.rotation.x = -0.35; p.add(fin);
    const stab = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.25, 2), white); stab.position.set(0, 5.4, 14.2); p.add(stab);
    p.traverse(o => { o.castShadow = false; });
    return p;
  };
  trackPos(info.air[0] * SEG, 0, P); const A = { ...P };
  trackPos(info.air[1] * SEG, 0, P); const B = { ...P };
  const c = Math.cos(A.h), s = Math.sin(A.h), rw = 125;                 // runway centre line, metres from the road
  const ax = A.x + c * rw, az = A.z + s * rw, bx = B.x + c * rw, bz = B.z + s * rw, len = Math.hypot(bx - ax, bz - az);
  const ux = (bx - ax) / len, uz = (bz - az) / len, yaw = Math.atan2(-ux, -uz);
  const gy = A.y - 0.1;                                                  // the runway surface, level with the road beside it
  const planes = [plane('#1f5fd1', '#1f5fd1'), plane('#c8322d', '#1f5fd1')];
  for (const p of planes) g.add(p);
  let t = 0;
  return {
    g,
    step(dt, cam) {
      t += dt;
      // one landing from the far end of the approach, rolling out along the runway; one taking off the other way
      const L1 = (t % 34) / 34, L2 = ((t + 17) % 34) / 34;
      // while a rider is going past the airport, the landing is timed to them:
      // the plane comes in over their shoulder a little ahead, touches down
      // a third of the way along and rolls out beside them
      const pa = cam ? (cam.x - ax) * ux + (cam.z - az) * uz : -1e9, lat = cam ? (cam.x - ax) * uz - (cam.z - az) * ux : 1e9;
      if (pa > -650 && pa < len * 0.9 && Math.abs(lat) < rw + 80) {
        const p = planes[0], T0 = len * 0.45, lead = Math.max(60, 200 - Math.max(0, pa - (T0 - 200)) * 0.6);
        const along = pa + lead, alt = Math.max(0, (T0 - along) * 0.09);
        p.position.set(ax + ux * along, gy + 2.6 + alt, az + uz * along);
        p.rotation.set(alt > 0 ? 0.06 : 0, yaw, 0, 'YXZ');
        p.visible = true;
      } else {
        const p = planes[0];
        const along = L1 < 0.6 ? -700 + L1 / 0.6 * 750 : 50 + (1 - Math.pow(1 - (L1 - 0.6) / 0.4, 2)) * len * 0.6;
        const alt = along < 50 ? Math.max(0, (50 - along) * 0.11) : 0;
        p.position.set(ax + ux * along, gy + 2.6 + alt, az + uz * along);
        p.rotation.set(along < 50 ? 0.05 : 0, yaw, 0, 'YXZ');
        p.visible = L1 < 0.98;
      }
      {
        const p = planes[1];
        const k = L2, along = len - Math.pow(k, 1.6) * (len + 700), alt = k > 0.55 ? (k - 0.55) * 240 : 0;
        p.position.set(ax + ux * along, gy + 2.6 + alt, az + uz * along);
        p.rotation.set(k > 0.55 ? -0.14 : 0, yaw + Math.PI, 0, 'YXZ');
        p.visible = k < 0.97;
      }
      for (const p of planes) { p.userData.pl.rotation.z += dt * 40; p.userData.pr.rotation.z -= dt * 40; }
    },
  };
}

// ---------- the valley rim and the snows behind it, following the camera like the other skylines ----------
export function makeValleyRim(haze) {
  const NA = 300, NR = 46, R0 = 1500, R1 = 3700;
  const named = [
    [-Math.PI / 2, 330, 0.42],                 // Shivapuri, north
    [-Math.PI * 0.78, 260, 0.26],              // Nagarjun, north-west
    [Math.PI * 0.78, 300, 0.36],               // Chandragiri, south-west, with the cable car top
    [Math.PI * 0.27, 370, 0.3],                // Phulchowki, south-east, the highest
    [Math.PI * 0.55, 230, 0.3],                // the southern hills toward Pharping
    [0.05, 220, 0.35],                         // Nagarkot, east
  ];
  const rimH = a => {
    let h = 150 + 25 * Math.sin(a * 7 + 1) + 14 * Math.sin(a * 19);
    for (const [c, H, w] of named) { let d = a - c; d = Math.atan2(Math.sin(d), Math.cos(d)); h = Math.max(h, 150 + (H - 150) * Math.exp(-(d * d) / (w * w))); }
    return h;
  };
  const pos = [], idx = [];
  for (let j = 0; j <= NR; j++) {
    const rho = R0 + (R1 - R0) * j / NR;
    for (let i = 0; i <= NA; i++) {
      const a = -Math.PI + 2 * Math.PI * i / NA, x = Math.cos(a) * rho, z = Math.sin(a) * rho;
      // the rim: rising from the valley floor to the ridge line at about 2.5 km, then a lower ridge behind
      const k = Math.min(1, Math.max(0, (rho - R0) / 1000));
      let h = rimH(a) * Math.sin(Math.PI / 2 * k) * (1 + 0.06 * Math.sin(x / 140) * Math.sin(z / 170));
      h -= Math.max(0, rho - 2700) * 0.18;
      // the Langtang and Ganesh Himal snows, far behind Shivapuri
      let d = a + Math.PI / 2 + 0.35; d = Math.atan2(Math.sin(d), Math.cos(d));
      const snowK = Math.max(0, 1 - Math.abs(rho - 3180) / 250) * Math.max(0, 1 - Math.abs(d) / 1.05);
      if (snowK > 0) h = Math.max(h, snowK * (600 + 90 * Math.abs(Math.sin(a * 37)) + 60 * Math.sin(a * 13) + 40 * Math.abs(Math.sin(a * 91 + 1))));
      pos.push(x, Math.max(-40, h) - 40, z);
      if (i < NA && j < NR) { const p0 = j * (NA + 1) + i, p1 = p0 + NA + 1; idx.push(p0, p1, p0 + 1, p0 + 1, p1, p1 + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const pp = g.attributes.position, nn = g.attributes.normal, cols = new Float32Array(pp.count * 3);
  const L = new THREE.Vector3(0.55, 0.6, 0.55).normalize();
  const forestLit = new THREE.Color('#4f7a45'), forestDk = new THREE.Color('#203722');
  const terrLit = new THREE.Color('#9aa865'), terrDk = new THREE.Color('#5a6640');
  const snowLit = new THREE.Color('#ffffff'), snowDk = new THREE.Color('#a8b8cf');
  const c = new THREE.Color(), lit = new THREE.Color(), dark = new THREE.Color(), n = new THREE.Vector3();
  for (let v = 0; v < pp.count; v++) {
    const x = pp.getX(v), y = pp.getY(v) + 40, z = pp.getZ(v), rho = Math.hypot(x, z);
    n.set(nn.getX(v), nn.getY(v), nn.getZ(v)); if (n.y < 0) n.negate();
    const k = Math.min(1, Math.max(0, 0.2 + n.dot(L)));
    if (rho > 2900 && y > 300) { lit.copy(snowLit); dark.copy(snowDk); }
    else if (y < 95 + 20 * Math.sin(x / 80)) { lit.copy(terrLit); dark.copy(terrDk); }         // terraced fields on the lower slopes
    else { lit.copy(forestLit); dark.copy(forestDk); }
    c.copy(dark).lerp(lit, k);
    c.lerp(haze, rho > 2900 && y > 300 ? 0.2 : 0.38 + Math.min(1, (rho - R0) / 2000) * 0.22);
    cols[v * 3] = c.r; cols[v * 3 + 1] = c.g; cols[v * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
}

// ---------- the pieces ----------
// Buddha's eyes for the harmika of a stupa: brows, half-closed eyes, the curl of a nose, the third eye
const eyesTex = canvasTex => canvasTex(256, 192, (g, w, h) => {
  g.fillStyle = '#d6a84a'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#1a1410'; g.lineWidth = 7; g.lineCap = 'round';
  for (const sd of [-1, 1]) {
    const cx = w / 2 + sd * 62;
    g.beginPath(); g.moveTo(cx - 44, 62); g.quadraticCurveTo(cx, 30, cx + 44, 62); g.stroke();
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(cx - 40, 98); g.quadraticCurveTo(cx, 70, cx + 40, 98); g.quadraticCurveTo(cx, 112, cx - 40, 98); g.fill();
    g.stroke();
    g.fillStyle = '#1f2a4a'; g.beginPath(); g.arc(cx, 94, 11, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = '#a8241c'; g.lineWidth = 8;
  g.beginPath(); g.moveTo(w / 2 + 8, 112); g.quadraticCurveTo(w / 2 - 18, 132, w / 2, 150); g.quadraticCurveTo(w / 2 + 14, 166, w / 2 - 6, 178); g.stroke();
  g.fillStyle = '#a8241c'; g.beginPath(); g.arc(w / 2, 60, 7, 0, Math.PI * 2); g.fill();
}, { repeat: false });
// Swayambhu's dome: whitewash with the ring of saffron lotus petals thrown
// down from the harmika
const domeTex = canvasTex => canvasTex(512, 256, (g, w, h) => {
  g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#e9a43a'; g.fillRect(0, 0, w, 10);
  g.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const x0 = i * w / 16, x1 = x0 + w / 16, xc = (x0 + x1) / 2;
    g.strokeStyle = i % 2 ? '#e9a43a' : '#e28a2c'; g.lineWidth = 9;
    g.beginPath(); g.moveTo(x0 + 2, 6); g.quadraticCurveTo(xc, h * 0.62, x1 - 2, 6); g.stroke();
    g.strokeStyle = 'rgba(233,164,58,0.55)'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(xc, 8); g.lineTo(xc + (i % 3 - 1) * 3, h * 0.2 + (i % 4) * 6); g.stroke();
  }
}, { repeat: false });
// height of the Lathe hill profile at fraction q of its radius
const HL = [[1, 0], [0.86, 0.1], [0.68, 0.3], [0.5, 0.55], [0.36, 0.8], [0.24, 0.95], [0.18, 1]];
const hillAt = q => { for (let i = 1; i < HL.length; i++) if (q >= HL[i][0]) { const [r0, h0] = HL[i - 1], [r1, h1] = HL[i]; return h0 + (h1 - h0) * (r0 - q) / (r0 - r1); } return 1; };

export function ringPiece(s, d, P, ry, api) {
  const { b, M, G, col, tint, texMat, canvasTex, groundY, setChunk, chunkOf } = api;
  const { r, Q, gy, box, boxC, cyl, geo, sign, plinth, F, faceRy } = makeKit(s, d, P, ry, api);
  if (s.wx !== undefined) { Q.x = s.wx; Q.z = s.wz; }          // a landmark standing out in the city at its own spot
  const sph = (lx, y, lz, sx, sy, sz, c) => b('kr-sph', G.sph, tint).add(M(Q, ry, lx, y, lz, sx, sy, sz), col(c));
  const cone = (lx, y, lz, sx, sy, sz, c, rx = 0, rz = 0) => b('kr-cone', ILAM_GEO.cone8, tint).add(M(Q, ry, lx, y, lz, sx, sy, sz, rx, rz), col(c));
  const pyr = (lx, y, lz, sx, sy, sz, c) => b('kr-roof', G.roof, tint).add(M(Q, ry, lx, y, lz, sx, sy, sz), col(c));
  const c24 = (lx, y, lz, sx, sy, sz, c) => b('kr-c24', POKHARA_GEO.cyl24, tint).add(M(Q, ry, lx, y, lz, sx, sy, sz), col(c));
  const dome = (lx, y, lz, sx, sy, sz, c) => b('kr-dome', POKHARA_GEO.dome, tint).add(M(Q, ry, lx, y, lz, sx, sy, sz), col(c));
  const txt = (key, text, opts, lx, y, lz, w, h, ry2 = 0) => sign('kr' + key, text, opts, lx, y, lz, w, h, ry2);
  const eyes = () => texMat('kr-eyes', () => eyesTex(canvasTex));
  // a stupa: white dome on a base, the gilt harmika with the eyes on four sides, the spire of thirteen rings and the parasol
  // big: the Swayambhu details (saffron petals on the dome, the shrines of
  // the five Buddhas round its foot, the ring of prayer wheels, a gilt torana
  // over each face of the harmika, the parasol and finial, flags out to posts
  // at the edge of the terrace); ya turns the eyes toward the viewer
  const stupa = (lx, y0, lz, R, flags, ya = 0, big = false) => {
    const hb = R * 0.12;
    c24(lx, y0, lz, R * 2.5, hb, R * 2.5, '#efece4');
    if (big) {
      b('kr-sdome', POKHARA_GEO.dome, texMat('kr-sdome', () => domeTex(canvasTex)), false).add(M(Q, ry, lx, y0 + hb, lz, R * 2, R * 1.05, R * 2, 0, 0, ya));
      c24(lx, y0 + hb, lz, R * 2.12, R * 0.08, R * 2.12, '#8a2a1c');                 // prayer wheels in their red gallery
      c24(lx, y0 + hb + R * 0.08, lz, R * 2.14, R * 0.012, R * 2.14, '#c9a040');
      for (let k = 0; k < 5; k++) {
        // a gilt shrine against the dome, under its own little roof
        const a = ya + (k < 4 ? k * Math.PI / 2 : Math.PI / 4), ex = Math.sin(a) * R, ez = Math.cos(a) * R, sy = y0 + hb;
        boxC(lx + ex, sy + R * 0.16, lz + ez, R * 0.24, R * 0.3, R * 0.1, '#7a1e16', 0, 0, a);
        boxC(lx + ex * 1.01, sy + R * 0.15, lz + ez * 1.01, R * 0.17, R * 0.24, R * 0.1, '#d9a83e', 0, 0, a);
        b('kr-roof', G.roof, tint).add(M(Q, ry, lx + ex * 1.01, sy + R * 0.31, lz + ez * 1.01, R * 0.3, R * 0.08, R * 0.16, 0, 0, a), col('#c99a2e'));
      }
    } else dome(lx, y0 + hb, lz, R * 2, R * 1.05, R * 2, '#f6f4ee');
    const hy = y0 + hb + R * 0.48, hw = R * 0.42, hh = R * 0.34;
    box(lx, hy, lz, hw, hh, hw, '#d6a84a', 0, 0, ya);
    for (let k = 0; k < 4; k++) {
      const a = ya + k * Math.PI / 2, ex = Math.sin(a) * (hw / 2 + 0.03), ez = Math.cos(a) * (hw / 2 + 0.03);
      b('kr-eyes', G.plane, eyes(), false).add(M(Q, ry, lx + ex, hy + hh / 2, lz + ez, hw * 0.98, hh * 0.98, 1, 0, 0, a));
    }
    box(lx, hy + hh, lz, hw * 1.25, hh * 0.15, hw * 1.25, '#b8862e', 0, 0, ya);
    let y = hy + hh * 1.15;
    if (big) for (let k = 0; k < 4; k++) {
      // the pentagonal torana: a gilt panel with a pointed top, leaning on the tiers
      const a = ya + k * Math.PI / 2, ex = Math.sin(a) * hw * 0.5, ez = Math.cos(a) * hw * 0.5, ty = y + R * 0.14;
      boxC(lx + ex, ty, lz + ez, hw * 0.62, R * 0.26, R * 0.03, '#e3b23c', 0, 0, a);
      boxC(lx + ex, ty + R * 0.13, lz + ez, hw * 0.44, hw * 0.44, R * 0.03, '#e3b23c', 0, Math.PI / 4, a);
      boxC(lx + ex * 1.04, ty, lz + ez * 1.04, hw * 0.3, R * 0.14, R * 0.02, '#8a2a1c', 0, 0, a);
    }
    const tiers = big ? 0.075 : 0.062;
    for (let k = 0; k < 13; k++) { const f = 1 - k / 15; c24(lx, y, lz, hw * 0.95 * f, R * tiers * 0.95, hw * 0.95 * f, k % 2 ? '#e3b23c' : '#c99a2e'); y += R * tiers; }
    if (big) {
      // the parasol with its fringe, then the gajur finial
      cyl(lx, y, lz, R * 0.05, R * 0.1, R * 0.05, '#e3b23c');
      cone(lx, y + R * 0.09, lz, hw * 1.5, R * 0.1, hw * 1.5, '#e3b23c');
      c24(lx, y + R * 0.06, lz, hw * 1.5, R * 0.035, hw * 1.5, '#c99a2e');
      sph(lx, y + R * 0.22, lz, R * 0.09, R * 0.09, R * 0.09, '#e3b23c');
      cone(lx, y + R * 0.25, lz, R * 0.07, R * 0.2, R * 0.07, '#e3b23c');
      y += R * 0.1;
    } else {
      cone(lx, y, lz, hw * 0.9, R * 0.12, hw * 0.9, '#e3b23c');
      cyl(lx, y + R * 0.1, lz, R * 0.03, R * 0.22, R * 0.03, '#e3b23c');
    }
    if (flags) {
      // prayer flags strung from the spire down to the base (out to posts on the terrace for the big one)
      const ty = y - R * 0.1, cols = ['#1f5fd1', '#f4f4f4', '#d6262b', '#1f9d4c', '#f6c623'], far = big ? 2.05 : 1.25;
      if (big) for (let k = 0; k < flags; k++) {
        const a = k * Math.PI * 2 / flags + 0.3;
        cyl(lx + Math.sin(a) * R * far, y0, lz + Math.cos(a) * R * far, 0.18, 3.4, 0.18, '#6a5a48');
      }
      for (let k = 0; k < flags; k++) {
        const a = k * Math.PI * 2 / flags + 0.3, ex = lx + Math.sin(a) * R * far, ez = lz + Math.cos(a) * R * far, ey = big ? y0 + 3.3 : y0 + hb + 0.5;
        for (let q = 1; q < 12; q++) {
          const f = q / 12, sag = Math.sin(Math.PI * f) * R * 0.08;
          b('kr-flag', G.boxC, tint, false).add(M(Q, ry, lx + (ex - lx) * f, ty + (ey - ty) * f - sag, lz + (ez - lz) * f, R * 0.05, R * 0.06, R * 0.012, 0, 0, a), col(cols[q % 5]));
        }
      }
    }
    return y;
  };
  // a Nepali bus: painted body, dark window band, a stripe and the roof rack
  const bus = (lx, y, lz, c, c2, yaw = 0) => {
    boxC(lx, y + 1.75, lz, 2.5, 2.7, 10, c, 0, 0, yaw);
    boxC(lx, y + 2.35, lz, 2.54, 0.85, 9.2, '#2a3238', 0, 0, yaw);
    boxC(lx, y + 1.0, lz, 2.56, 0.35, 10.02, c2, 0, 0, yaw);
    boxC(lx, y + 3.2, lz, 2.2, 0.25, 7, '#3a3a3a', 0, 0, yaw);
  };

  switch (s.type) {
    case 'kbld': {
      // a Kathmandu house with shops: plastered concrete frame, rolling shutters
      // and a painted sign on the ground floor, windows above, a solid parapet,
      // black water tanks, the odd solar heater and rebar left for the next floor
      const W = s.w, D = s.dep, fh = 3.0, fl = s.fl;
      const base = plinth(0, 0, D + 0.3, W, 0.18, '#8a867e');
      const H = fl * fh, ff = F * (D / 2 + 0.03);
      box(0, base, 0, D, H, W, s.side || s.wall);
      // bare brick or concrete on the sides, the street front plastered and painted
      if (s.side) b('kr-face', G.plane, tint, false).add(M(Q, ry, ff, base + H / 2, 0, W - 0.02, H, 1, 0, 0, faceRy), col(s.wall));
      const winMat = texMat('kr-win', () => canvasTex(256, 96, (g2) => {
        g2.fillStyle = '#ffffff'; g2.fillRect(0, 0, 256, 96);
        for (const x of [18, 100, 182]) {
          g2.fillStyle = '#d8d8d4'; g2.fillRect(x - 4, 18, 64, 62);
          g2.fillStyle = '#3e5664'; g2.fillRect(x, 22, 56, 54);
          g2.fillStyle = '#6a8392'; g2.fillRect(x + 3, 25, 24, 48);
          g2.fillStyle = '#d8d8d4'; g2.fillRect(x + 27, 22, 3, 54);
          g2.fillStyle = '#bdb9b0'; g2.fillRect(x - 6, 80, 68, 5);
        }
      }, { repeat: false }));
      for (let k = 1; k < fl; k++) {
        const y = base + k * fh;
        b('kr-win', G.plane, winMat, false).add(M(Q, ry, ff + F * 0.02, y + 1.5, 0, W - 0.6, fh * 0.92, 1, 0, 0, faceRy), col(s.wall));
        if ((k + ((r * 10) | 0)) % 3 === 0) {
          box(ff + F * 0.5, y - 0.05, 0, 1.0, 0.16, W - 0.8, '#d9d4ca');
          box(ff + F * 0.96, y + 0.1, 0, 0.1, 0.95, W - 0.8, s.wall);
        }
      }
      // the ground floor: shutters, the shop sign over them, a sunshade
      const shut = texMat('kr-shut', () => canvasTex(256, 128, (g2, w, h) => {
        g2.fillStyle = '#2a2622'; g2.fillRect(0, 0, w, h);
        for (let k = 0; k < 3; k++) {
          const x = 6 + k * 84;
          if (k === 1) {
            g2.fillStyle = '#3a332c'; g2.fillRect(x, 20, 76, 108);
            for (let q = 0; q < 16; q++) { g2.fillStyle = ['#c8322d', '#e8a317', '#1f5fd1', '#2f8f4e', '#e8e4da'][q % 5]; g2.fillRect(x + 4 + (q % 4) * 18, 30 + ((q / 4) | 0) * 22, 14, 16); }
          } else {
            g2.fillStyle = '#8e9297'; g2.fillRect(x, 20, 76, 108);
            g2.fillStyle = '#767a7f'; for (let y = 24; y < h; y += 6) g2.fillRect(x, y, 76, 2);
          }
          g2.fillStyle = '#c9c4ba'; g2.fillRect(x - 6, 0, 6, h);
        }
      }, { repeat: false }));
      b('kr-shut', G.plane, shut, false).add(M(Q, ry, ff + F * 0.03, base + 1.25, 0, W - 0.3, 2.5, 1, 0, 0, faceRy));
      // the shop sign goes into one atlas mesh for the whole road (see ringSigns)
      if (api.signs) api.signs.push({ m: M(Q, ry, ff + F * 0.1, base + 2.95, 0, W - 0.5, 0.85, 1, 0, 0, faceRy).clone(), k: s.shop });
      box(ff + F * 0.55, base + 2.45, 0, 1.1, 0.12, W - 0.2, '#cfc9be');
      // the roof
      const top = base + H;
      box(0, top, 0, D + 0.1, 0.95, W + 0.1, s.wall);
      cyl(-F * D * 0.2, top + 0.95, W * 0.22, 1.25, 1.5, 1.25, '#1c1c1c');
      if (r > 0.5) cyl(-F * D * 0.2, top + 0.95, -W * 0.18, 1.1, 1.3, 1.1, r > 0.8 ? '#2f6fb3' : '#1c1c1c');
      box(-F * D * 0.25, top + 0.95, -W * 0.05, 3, 2.6, 3.2, s.wall);
      if (s.rebar) for (const [a, c] of [[0.42, 0.45], [-0.42, 0.45], [0.42, -0.45], [-0.42, -0.45]]) {
        box(a * D, top + 0.95, c * W, 0.4, 0.5, 0.4, '#a9a59d');
        for (const e of [-0.1, 0.1]) cyl(a * D + e, top + 1.45, c * W + e, 0.05, 1.3, 0.05, '#5a3d2a');
      }
      if (s.solar) {
        box(F * D * 0.1, top + 1.3, W * 0.05, 1.6, 0.08, 2.2, '#2a3f6a', 0, F * 0.6);
        cyl(F * D * 0.1 - F * 0.8, top + 2.0, W * 0.05 - 1.1, 0.5, 2.2, 0.5, '#e8e8e8', Math.PI / 2);
      }
      if (s.board) {
        // angled toward the riders coming up the road, not square across it
        const bry = faceRy - F * 0.65, tx = Math.cos(bry), tz = -Math.sin(bry);
        // high on its frame, so it shows over the neighbours' roofs down the street;
        // the posts and the brace stand behind the board, clear of the lettering
        const bx = F * 0.15 - Math.sin(bry) * 0.35, bz = -Math.cos(bry) * 0.35;
        for (const e of [-3.4, 3.4]) cyl(bx + e * tx, top + 0.95, bz + e * tz, 0.14, 7.2, 0.14, '#555555');
        box(bx, top + 4.2, bz, 6.8, 0.1, 0.1, '#555555', 0, 0, bry);
        box(bx, top + 7.4, bz, 6.8, 0.1, 0.1, '#555555', 0, 0, bry);
        txt('bb' + s.board, s.board, { w: 512, h: 192, bg: '#f4f1e8', border: '#2b2b2b', fg: '#b3261e', size: 70 }, F * 0.15, top + 8.1, 0, 9.5, 3.5, bry);
      }
      break;
    }
    case 'kpole': {
      // a concrete pole with its cross arms, now and then a transformer or a street light
      const y = gy(0, 0) + 0.2;
      cyl(0, y, 0, 0.3, 9, 0.3, '#9a978f');
      box(0, y + 8.1, 0, 1.6, 0.12, 0.12, '#6b6b6b', 0, 0, Math.PI / 2);
      box(0, y + 7.2, 0, 1.2, 0.12, 0.12, '#6b6b6b', 0, 0, Math.PI / 2);
      if (r > 0.75) { box(-F * 0.45, y + 5.4, 0, 0.9, 1.3, 1.1, '#6d7377'); cyl(-F * 0.45, y + 6.7, 0, 0.15, 0.4, 0.15, '#8a5a2a'); }
      if (r < 0.3) { box(F * 0.6, y + 6.4, 0, 1.4, 0.08, 0.08, '#8a8a8a'); box(F * 1.3, y + 6.3, 0, 0.6, 0.12, 0.3, '#e8e8e8'); }
      break;
    }
    case 'klamp': {
      // the tall pale double-arm lamps down the middle of the widened road
      const y = gy(0, 0) + 0.25;
      cyl(0, y, 0, 0.32, 1.0, 0.32, '#c9ccd0');
      cyl(0, y + 1, 0, 0.22, 11.4, 0.22, '#d9dcdf');
      for (const sd of [-1, 1]) {
        box(sd * 1.25, y + 12.0, 0, 2.6, 0.12, 0.12, '#d9dcdf', 0, sd * 0.22);
        box(sd * 2.5, y + 12.25, 0, 0.9, 0.14, 0.38, '#cfd2d5');
      }
      break;
    }
    case 'kmed': {
      // shrubs, flower beds and young trees in the median
      const y = gy(0, 0) + 0.3;
      if (r < 0.45) sph(0, y + 0.4, 0, 1.6, 1.0, 2.4, ['#3e6b34', '#4f7f3c', '#2f5a2a'][(r * 30 | 0) % 3]);
      else if (r < 0.7) {
        sph(0, y + 0.15, 0, 1.4, 0.4, 3.4, '#4a7a3a');
        for (let k = -1; k <= 1; k++) sph(0, y + 0.3, k * 1.2, 0.7, 0.45, 0.7, ['#d6262b', '#f2b705', '#e0662a', '#c2185b'][(k + 1 + (r * 10 | 0)) % 4]);
      } else { cyl(0, y, 0, 0.14, 1.8, 0.14, '#5a3d2a'); sph(0, y + 2.4, 0, 1.8, 1.7, 1.8, '#3f7a35'); }
      break;
    }
    case 'ktree': {
      // the planted trees of the green stretches: a tall trunk and a broad leafy head
      const y = gy(0, 0) + 0.2, k = 0.8 + r * 0.6;
      cyl(0, y, 0, 0.35 * k, 4.5 * k, 0.35 * k, '#5a4432');
      sph(0, y + 5.6 * k, 0, 4.6 * k, 3.6 * k, 4.6 * k, ['#2f6a2c', '#3c7a33', '#2a5e2a'][(r * 30 | 0) % 3]);
      sph(0.9 * k, y + 6.8 * k, 0.6, 3.2 * k, 2.6 * k, 3.2 * k, '#478a3a');
      break;
    }
    case 'kstop': {
      // a bus stop: steel posts, a blue roof, a bench and a back panel
      const y = gy(0, 0) + 0.2;
      for (const z of [-2.2, 2.2]) for (const x of [-0.6, 0.6]) cyl(x, y, z, 0.08, 2.6, 0.08, '#7a7f85');
      box(0, y + 2.6, 0, 1.9, 0.12, 5.2, '#1f5fd1');
      box(-F * 0.45, y + 0.45, 0, 0.45, 0.08, 4, '#b8b8b8');
      box(-F * 0.8, y + 0.2, 0, 0.06, 2.2, 4.4, '#dfe6ea');
      txt('stop', 'BUS STOP', { w: 256, h: 64, bg: '#1f5fd1', fg: '#ffffff', size: 40 }, F * 0.97, y + 2.95, 0, 1.6, 0.4, faceRy);
      break;
    }
    case 'kpark': {
      // on the old road's verge: a decorated truck, a green-and-white electric tempo or a microbus
      const y = gy(0, 0);
      if (r < 0.45) {
        const c = ['#c8322d', '#e8a317', '#1f8a4c', '#1f5fd1'][(r * 40 | 0) % 4];
        boxC(0, y + 1.75, -2.6, 2.4, 2.3, 2.2, c);
        boxC(0, y + 2.3, -3.72, 2.2, 0.8, 0.05, '#2a3238');
        boxC(0, y + 1.6, 1.4, 2.5, 2.2, 5.8, '#e7d9b0');
        boxC(0, y + 1.6, 1.4, 2.55, 0.5, 5.85, c);
        for (const z of [-2.6, 2.6]) for (const x of [-1.1, 1.1]) cyl(x, y, z, 0.5, 0.35, 0.5, '#151515', 0, Math.PI / 2);
      } else if (r < 0.75) {
        boxC(0, y + 1.1, 0, 1.4, 1.6, 3.0, '#f2f2ee'); boxC(0, y + 0.55, 0, 1.42, 0.5, 3.02, '#2f8f4e');
        boxC(0, y + 1.5, -1.52, 1.2, 0.6, 0.04, '#2a3238');
      } else {
        boxC(0, y + 1.1, 0, 1.9, 1.7, 4.8, ['#f2f2f0', '#d8d8d8', '#c8322d'][(r * 30 | 0) % 3]); boxC(0, y + 1.5, 0, 1.94, 0.6, 4.2, '#2a3238');
      }
      break;
    }
    case 'kfence': {
      // corrugated hoarding round a stalled widening site
      const y = gy(0, 0);
      boxC(0, y + 1.25, 0, 0.08, 2.5, 7, r < 0.5 ? '#2f6fb3' : '#3f7f55');
      boxC(0, y + 2.45, 0, 0.1, 0.12, 7.1, '#e8e4da');
      break;
    }
    case 'kfoot': {
      // an overhead footbridge: steel truss deck across both carriageways, stairs down on each side
      const y = gy(0, 0), L = -(RW + 2.2), Rr = s.div ? FP2 - 1.4 : RW + 2.2, mid = (L + Rr) / 2, span = Rr - L, dk = y + 6.3;
      box(mid, dk, 0, span, 0.45, 2.6, '#7a8086');
      for (const sd of [-1, 1]) {
        box(mid, dk + 0.45, sd * 1.25, span, 1.3, 0.1, '#4a6f8f');
        box(mid, dk + 1.7, sd * 1.25, span, 0.14, 0.16, '#4a6f8f');
      }
      // advert boards on the trusses, facing both ways
      const opts = { w: 1024, h: 128, bg: '#f2b705', fg: '#1a1a1a', size: 80 };
      txt('fb' + s.txt, s.txt, opts, mid, dk + 0.95, 1.33, Math.min(span - 4, 26), 1.1);
      txt('fb' + s.txt, s.txt, opts, mid, dk + 0.95, -1.33, Math.min(span - 4, 26), 1.1, Math.PI);
      const cols = s.div ? [L + 0.4, RW + MED / 2, Rr - 0.4] : [L + 0.4, Rr - 0.4];
      for (const x of cols) for (const z of [-1, 1]) cyl(x, y, z, 0.32, 6.3, 0.32, '#6b7178');
      // at each end a landing off the deck, then a straight flight of steps down
      // along the footpath toward the traffic coming on: treads between two
      // steel stringers, a handrail each side, a post under the middle
      for (const x of [L, Rr]) {
        const z0 = 1.3, yb = gy(x, 9), top = dk + 0.45, rise = top - yb, n = Math.max(10, Math.round(rise / 0.26)), run = 0.5, len = n * run;
        box(x, dk, z0 + 0.8, 1.9, 0.45, 1.6, '#7a8086');
        for (let k = 1; k < n; k++) box(x, top - k * rise / n - 0.07, z0 + 1.6 + (k - 0.5) * run, 1.5, 0.07, run + 0.04, '#9aa0a6');
        const sl = Math.atan2(rise, len), hyp = Math.hypot(rise, len), zm = z0 + 1.6 + len / 2, ym = yb + rise / 2;
        for (const sd of [-1, 1]) {
          boxC(x + sd * 0.8, ym, zm, 0.1, 0.32, hyp, '#4a6f8f', sl);
          boxC(x + sd * 0.82, ym + 1.0, zm, 0.06, 0.06, hyp, '#4a6f8f', sl);
          for (const f of [0.15, 0.5, 0.85]) cyl(x + sd * 0.82, top - f * rise, z0 + 1.6 + f * len, 0.03, 1.0, 0.03, '#4a6f8f');
          box(x + sd * 0.95, dk + 0.45, z0 + 0.8, 0.06, 1.1, 1.6, '#4a6f8f');
        }
        cyl(x, yb, zm, 0.14, rise / 2, 0.14, '#6b7178');
      }
      break;
    }
    case 'kgantry': {
      // the big green direction sign over the road ahead of each junction
      const L = -(RW + 1.0 + (s.svc || 0)), Rr = s.div ? RW + MED / 2 : RW + 1.0, y = Math.max(gy(0, 0), gy(L, 0));
      for (const x of [L, Rr]) { const b0 = gy(x, 0); cyl(x, b0, 0, 0.4, y + 8.2 - b0, 0.4, '#8c9196'); }
      box((L + Rr) / 2, y + 7.6, 0, Rr - L + 0.6, 0.35, 0.35, '#8c9196');
      txt('gn' + s.txt, s.txt, { w: 768, h: 256, bg: '#0f6b3a', border: '#ffffff', fg: '#ffffff', size: 104, ty: 0.38, sub: s.sub, subSize: 40 }, (L + Rr) / 2 - 2, y + 7.4, 0.25, 9.5, 3.2);
      break;
    }
    case 'kchowk': {
      // the junction: lights on the corners, the traffic police booth under its umbrella
      const Lc = -(RW + FOOT - 0.4 + (s.svc || 0)), Rc = (s.div ? FP2 - 0.4 : RW + FOOT - 0.4) + (s.svc || 0);
      for (const [x, z] of [[Lc, 8], [Lc, -8], [Rc, 8], [Rc, -8]]) {
        const y = gy(x, z);
        cyl(x, y, z, 0.16, 4.2, 0.16, '#2b2b2b');
        box(x, y + 4.2, z, 0.42, 1.2, 0.42, '#1a1a1a');
        ['#d6262b', '#f2b705', '#2fbf4c'].forEach((c, k) => sph(x, y + 5.05 - k * 0.36, z + (z > 0 ? 0.22 : -0.22), 0.24, 0.24, 0.1, c));
      }
      // the booth in the median where the junction is level; at Kalanki and Gwarko it stands at the crossroads
      const lev = Math.abs(gy(0, 0) - gy(Lc, 0)) < 0.3, bx = s.div && lev ? RW + MED / 2 : Lc + 1.6, bz = s.div && lev ? -9 : 12, y = gy(bx, bz);
      c24(bx, y + 0.25, bz, 1.4, 1.9, 1.4, '#f2f2ee');
      c24(bx, y + 1.2, bz, 1.44, 0.3, 1.44, '#1f5fd1');
      cyl(bx, y + 2.1, bz, 0.06, 1.4, 0.06, '#5a5a5a');
      cone(bx, y + 3.3, bz, 3.0, 0.9, 3.0, '#e8e4da');
      break;
    }
    case 'kbridge': {
      // a concrete road bridge: the deck under the whole width, piers in the river, parapets with railings
      const y = gy(0, 0), half = s.len / 2, L = -(RW + FOOT), Rr = s.div ? FP2 : RW + FOOT;
      box((L + Rr) / 2, y - 1.4, 0, Rr - L, 1.45, s.len + 1, '#a8a49a');
      for (const z of [-half * 0.33, half * 0.33]) for (let x = L + 3; x < Rr - 2; x += 8) cyl(x, y - 14, z, 1.4, 13, 1.4, '#9c988e');
      for (const x of [L + 0.2, Rr - 0.2]) {
        box(x, y + 0.2, 0, 0.35, 0.55, s.len, '#cfcac0');
        box(x, y + 1.05, 0, 0.18, 0.12, s.len, '#9ea3a8');
        for (let z = -half; z <= half; z += 2) box(x, y + 0.7, z, 0.1, 0.4, 0.1, '#9ea3a8');
      }
      // the name plate on two posts on the footpath, just inside the parapet, facing the traffic coming on
      for (const e of [0.35, 2.45]) cyl(L + e, y, half - 2, 0.06, 1.75, 0.06, '#6b7178');
      txt('br' + s.name, s.name + ' BRIDGE', { w: 512, h: 96, bg: '#1f5fd1', fg: '#ffffff', size: 54 }, L + 1.4, y + 1.9, half - 2, 2.8, 0.55);
      break;
    }
    case 'airport': {
      // Tribhuvan International beside the road: the perimeter wall with its
      // wire on top, the grass and the runway behind, the taxiway, the apron
      // with parked turboprops, the control tower and the brick terminal with
      // its stepped Newari roofs
      // half a kilometre long, so it is drawn whole rather than with the chunk at its middle
      setChunk(-1);
      const y = gy(0, 0), half = s.len / 2, wx = RW + FOOT + 0.4, fy = y - 0.1;
      // a low wall with chain-link above it, so the runway and the planes show through
      const gz = s.gapZ ?? 1e9;
      for (const [z0, z1] of [[-half, gz - 8.5], [gz + 8.5, half]]) {
        if (z1 <= z0) continue;
        const zc = (z0 + z1) / 2, zl = z1 - z0;
        box(wx, y, zc, 0.4, 1.3, zl, '#e3dccb');
        box(wx, y + 1.3, zc, 0.5, 0.15, zl, '#a9a397');
        for (const h of [1.8, 2.3, 2.8, 3.2]) box(wx, y + h, zc, 0.03, 0.03, zl, '#4a4a4a');
        for (let z = z0; z < z1; z += 3) box(wx, y + 1.4, z, 0.06, 1.9, 0.06, '#4a4a4a');
      }
      box(wx + 150, fy - 0.4, 0, 300, 0.5, s.len + 40, '#7d8f52');
      const rwy = texMat('kr-rwy', () => canvasTex(128, 512, (g2, w, h) => {
        g2.fillStyle = '#5d5f63'; g2.fillRect(0, 0, w, h);
        g2.fillStyle = '#efefef'; g2.fillRect(4, 0, 3, h); g2.fillRect(w - 7, 0, 3, h);
        for (let k = 0; k < 8; k++) g2.fillRect(w / 2 - 2, k * 64 + 10, 4, 36);
      }));
      b('kr-rwy', G.box, rwy).add(M(Q, ry, wx + 125, fy, 0, 45, 0.15, s.len + 40));
      box(wx + 75, fy, 0, 20, 0.14, s.len, '#66686c');
      // the apron, the parked planes, the tower and the terminal toward the far end
      box(wx + 45, fy, -half * 0.55, 46, 0.16, s.len * 0.35, '#77797d');
      for (let k = 0; k < 4; k++) {
        const z = -half * 0.72 + k * 24, px = wx + 45;
        boxC(px, fy + 2.4, z, 22, 2.4, 2.4, '#f2f2f0');
        boxC(px, fy + 3.0, z, 2.4, 0.3, 26, '#f2f2f0');
        boxC(px + 10, fy + 5.0, z, 3.4, 4.6, 0.3, ['#1f5fd1', '#c8322d', '#1f8a4c', '#e8a317'][k]);
      }
      c24(wx + 30, fy, -half * 0.15, 4, 26, 4, '#e8e4da');
      box(wx + 30, fy + 26, -half * 0.15, 7, 3.4, 7, '#2e4a5a');
      box(wx + 30, fy + 29.4, -half * 0.15, 7.6, 0.6, 7.6, '#e8e4da');
      box(wx + 210, fy, -half * 0.5, 22, 14, 90, '#9c4a32');
      txt('tiat', 'TRIBHUVAN INTERNATIONAL AIRPORT', { w: 1024, h: 72, bg: '#9c4a32', fg: '#ffffff', size: 54 }, wx + 198.8, fy + 10.2, -half * 0.5, 72, 5, -Math.PI / 2);
      for (let k = -2; k <= 2; k++) {
        pyr(wx + 210, fy + 14, -half * 0.5 + k * 18, 16, 4, 16, '#6b3a26');
        pyr(wx + 210, fy + 18.5, -half * 0.5 + k * 18, 9, 3, 9, '#6b3a26');
      }
      for (let k = 0; k < 3; k++) { box(wx + 185, fy, half * 0.2 + k * 36, 30, 9, 30, '#c9c4bb'); box(wx + 185, fy + 9, half * 0.2 + k * 36, 31, 0.5, 31, '#2f6fb3'); }
      setChunk(chunkOf(d));
      break;
    }
    case 'airgate': {
      // Tribhuvan International off Sinamangal: the name on a long white board
      // between brick pillars under gilt roofs, on the corner and turned to the
      // traffic coming on, and an arch over the airport road itself
      const sa = -0.72, x0 = RW + FOOT + 4.5, z0 = 16, tx = Math.cos(sa), tz = -Math.sin(sa), y = gy(RW + FOOT + 1, z0);
      for (const e of [-8, 8]) {
        box(x0 + e * tx, y, z0 + e * tz, 1.4, 5.6, 1.4, '#9c4a32');
        pyr(x0 + e * tx, y + 5.6, z0 + e * tz, 2.6, 1.1, 2.6, '#d9a92e');
      }
      for (let k = -7; k <= 7; k++) box(x0 + k * tx, y, z0 + k * tz, 1.1, 0.9, 1.3, '#9c4a32');
      txt('tiag', 'TRIBHUVAN INTERNATIONAL AIRPORT', { w: 1024, h: 176, bg: '#ffffff', border: '#1f3f8f', fg: '#1f3f8f', size: 58, ty: 0.42, sub: 'KATHMANDU  NEPAL', subSize: 30 }, x0, y + 3.1, z0, 15, 2.6, sa);
      const gx = RW + FOOT + 10, g0 = gy(RW + FOOT + 1, 0);
      box(RW + FOOT + 30, g0 - 0.28, 0, 60, 0.3, 12, '#4d4f52');
      for (const e of [-6.2, 6.2]) box(RW + FOOT + 30, g0 - 0.1, e, 60, 0.15, 0.2, '#e2b62a');
      for (const e of [-7.4, 7.4]) { box(gx, g0, e, 1.3, 7.2, 1.3, '#9c4a32'); pyr(gx, g0 + 7.2, e, 2.4, 1.0, 2.4, '#d9a92e'); }
      box(gx, g0 + 5.4, 0, 1.0, 1.6, 15.5, '#9c4a32');
      txt('tiaa', 'TRIBHUVAN INTERNATIONAL AIRPORT', { w: 1024, h: 96, bg: '#9c4a32', fg: '#ffffff', size: 54 }, gx - 0.52, g0 + 5.6, 0, 13.5, 1.25, -Math.PI / 2);
      break;
    }
    case 'ekoffice': {
      // The Ek Ra Sunya office on the left before the Balkumari bridge, after
      // the photo: a pale blue two-storey house with blue trim, white
      // balustraded balconies under arched windows, a column of patterned
      // stone up the front, a roof terrace, a carport beside it and a paved
      // forecourt behind a blue compound wall. The Balkumari temple next door.
      const y = gy(-(RW + FOOT + 1), 0), blue = '#a9d0e2', trim = '#3d7fb8', white = '#f4f2ec', fx = -19, hx = -23.5;
      const wx = -(RW + FOOT + 0.5);
      box(-21, y - 0.25, -6, 19, 0.32, 40, '#b98a6a');
      for (const [z0, z1] of [[-8, -1.5], [3.5, 10]]) box(wx, y, (z0 + z1) / 2, 0.3, 1.7, z1 - z0, blue);
      for (const z of [-1.5, 3.5]) { box(wx, y, z, 0.8, 2.3, 0.8, blue); pyr(wx, y + 2.3, z, 1.1, 0.5, 1.1, white); }
      // the house
      box(hx, y, 0, 9, 0.8, 12, trim);
      box(hx, y + 0.8, 0, 9, 5.8, 12, blue);
      box(fx + 0.1, y + 3.2, 0, 0.25, 0.3, 12.2, trim);
      box(hx, y + 6.6, 0, 9.8, 0.35, 12.8, trim);
      for (const z of [-6.3, 6.3]) box(hx, y + 6.95, z, 9.6, 0.8, 0.14, white);
      box(fx + 0.3, y + 6.95, 0, 0.14, 0.8, 12.6, white);
      box(-21.6, y + 6.95, -3.2, 5, 2.5, 5.4, blue);
      box(-21.6, y + 9.45, -3.2, 5.8, 0.3, 6.2, trim);
      box(-19.0, y + 9.75, -3.2, 0.12, 0.7, 6, white);
      box(-21.6, y + 6.95, 1.6, 1.5, 2.6, 1.5, '#c9a48a');
      // the stone column up the middle of the front
      box(fx + 0.15, y, 1.4, 0.5, 7.6, 1.7, '#9a948a');
      for (let k = 0; k < 9; k++) box(fx + 0.42, y + 0.4 + k * 0.8, 1.4 + (k % 2 ? 0.35 : -0.35), 0.06, 0.35, 0.7, '#4b4741');
      // arched windows on both floors, balconies on the first
      const win = (z, yb) => {
        box(fx + 0.06, y + yb, z, 0.1, 1.6, 1.4, white);
        box(fx + 0.1, y + yb + 0.1, z, 0.1, 1.4, 1.1, '#2a3238');
        dome(fx + 0.06, y + yb + 1.6, z, 0.2, 0.7, 1.4, white);
      };
      for (const z of [-3.4, 4.2]) {
        win(z, 1.1); win(z, 4.0);
        box(fx + 0.8, y + 3.4, z, 1.6, 0.25, 2.6, trim);
        box(fx + 1.55, y + 3.65, z, 0.12, 0.85, 2.6, white);
        for (const e of [-1.25, 1.25]) box(fx + 0.8, y + 3.65, z + e, 1.6, 0.85, 0.12, white);
      }
      box(fx + 0.12, y, -0.9, 0.1, 2.3, 1.1, '#5a3a26');
      // the carport on the near side under its tin roof, a car in it
      box(-22, y + 3.0, 9, 9, 0.12, 5, '#6b6f73');
      for (const [x, z] of [[-18, 11.2], [-26, 11.2]]) cyl(x, y, z, 0.08, 3.0, 0.08, '#6b6f73');
      boxC(-21, y + 0.75, 9, 4.2, 0.9, 1.8, '#2a5fb8'); boxC(-21.3, y + 1.4, 9, 2.4, 0.6, 1.6, '#2a3238');
      // the sign: on two posts by the gate facing the traffic coming on, and on the front of the house
      const sx = -(RW + FOOT + 1.6);
      cyl(wx, y + 2.3, 3.5, 0.08, 0.7, 0.08, '#3a3f44');
      // the ONE logo on round boards: the purple to red gradient disc with a
      // white rim, the white O, the 1 that makes the N, and the E
      const logo = texMat('kr-ek-logo', () => canvasTex(512, 512, (c, w, h) => {
        c.clearRect(0, 0, w, h);
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(256, 256, 252, 0, Math.PI * 2); c.fill();
        const gr = c.createLinearGradient(20, 0, 492, 0); gr.addColorStop(0, '#a35a96'); gr.addColorStop(1, '#e0475e');
        c.fillStyle = gr; c.beginPath(); c.arc(256, 256, 236, 0, Math.PI * 2); c.fill();
        const X = x => 256 + (x - 532) * 0.36, Y = v => 256 + (v - 534) * 0.36;
        const poly = pts => { c.beginPath(); pts.forEach(([x, v], k) => (k ? c.lineTo(X(x), Y(v)) : c.moveTo(X(x), Y(v)))); c.closePath(); c.fill(); };
        c.fillStyle = '#ffffff';
        c.beginPath(); c.arc(X(255), Y(685), 129 * 0.36, 0, Math.PI * 2); c.arc(X(255), Y(685), 62 * 0.36, 0, Math.PI * 2, true); c.fill();
        poly([[376, 405], [386, 383], [506, 268], [530, 259], [627, 259], [627, 600], [490, 456], [478, 453], [376, 509]]);
        poly([[481, 594], [622, 737], [631, 760], [631, 809], [481, 809]]);
        poly([[730, 558], [934, 558], [934, 611], [809, 611], [809, 653], [927, 653], [927, 704], [809, 704], [809, 755], [940, 755], [940, 809], [730, 809]]);
      }));
      logo.transparent = true; logo.alphaTest = 0.5;
      if (!logo.emissiveMap) { logo.emissiveMap = logo.map; logo.emissive.set('#ffffff'); logo.emissiveIntensity = 0.75; logo.needsUpdate = true; }   // lit from inside, like a lightbox
      const disc = (lx, yc, lz, dia, a) => {
        for (const [e, f] of [[0.04, 0], [-0.04, Math.PI]]) b('kr-ek-logo', G.plane, logo, false).add(M(Q, ry, lx - Math.sin(a) * e, yc, lz - Math.cos(a) * e, dia, dia, 1, 0, 0, a + f));
      };
      disc(wx, y + 4.1, 3.5, 2.4, 0.85);                                                               // the round logo up on the near gate pillar
      txt('ekrs2', 'EK RA SUNYA', { w: 768, h: 160, bg: trim, fg: '#ffffff', size: 110 }, fx + 0.45, y + 5.0, -3.4, 4.6, 0.9, Math.PI / 2);
      // a big board up on the roof, turned to face the long straight that runs at the house
      const ra = s.ra ?? 0.85, rtx = Math.cos(ra), rtz = -Math.sin(ra);
      for (const e of [-4.5, 4.5]) cyl(hx + 1 + e * rtx - Math.sin(ra) * 0.3, y + 6.95, 3 + e * rtz - Math.cos(ra) * 0.3, 0.14, 2.9, 0.14, '#3a3f44');   // behind the board
      txt('ekrs3', 'EK RA SUNYA', { w: 1024, h: 224, bg: '#ffffff', border: '#c24f78', fg: '#c24f78', size: 150 }, hx + 1, y + 9.6, 3, 10.5, 2.3, ra);
      // Balkumari: a three-roofed pagoda on a stepped brick plinth, gilt roofs, a bell on its frame
      const tz = -20, tx = -24;
      box(tx, y, tz, 13, 1.0, 13, '#9c4a32');
      box(tx, y + 1.0, tz, 10, 1.0, 10, '#a5553a');
      box(tx, y + 2.0, tz, 6.4, 4.2, 6.4, '#8a3a26');
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; box(tx + Math.sin(a) * 3.25, y + 2.0, tz + Math.cos(a) * 3.25, 0.12, 2.6, 1.8, '#5a3a26', 0, 0, a); }
      pyr(tx, y + 6.2, tz, 12, 2.6, 12, '#d9a92e');
      box(tx, y + 8.8, tz, 4.6, 2.2, 4.6, '#8a3a26');
      pyr(tx, y + 11.0, tz, 8.5, 2.2, 8.5, '#d9a92e');
      box(tx, y + 13.2, tz, 3.0, 1.6, 3.0, '#8a3a26');
      pyr(tx, y + 14.8, tz, 5.6, 1.9, 5.6, '#e3b23c');
      cone(tx, y + 16.7, tz, 0.9, 2.4, 0.9, '#e3b23c');
      for (const e of [-1.2, 1.2]) cyl(-15, y, tz + 8 + e, 0.1, 2.8, 0.1, '#3a3a3a');
      box(-15, y + 2.8, tz + 8, 0.14, 0.14, 2.6, '#3a3a3a');
      cone(-15, y + 2.0, tz + 8, 0.7, 0.8, 0.7, '#b08d3c');
      const bxs = -(RW + FOOT + 1.9);
      for (const e of [-2.4, 2.4]) cyl(bxs + e, y, tz + 9, 0.06, 2.6, 0.06, '#6b7178');
      txt('ekbk', 'SHREE BALKUMARI TEMPLE', { w: 768, h: 96, bg: '#8a1f1f', fg: '#f6e7b0', size: 58 }, bxs, y + 2.6, tz + 9, 5, 0.65);
      break;
    }
    case 'buspark': {
      // Gongabu New Bus Park: a big yard of long-distance buses behind a gate, the office block at the back
      const y = gy(0, 0), x0 = RW + FOOT + 0.4;
      box(x0 + 40, y - 0.3, 0, 80, 0.38, 92, '#8c897f');
      for (const z of [-46, 46]) box(x0 + 40, y, z, 80, 2.2, 0.4, '#d8d0bc');
      box(x0 + 79.5, y, 0, 0.4, 2.2, 92, '#d8d0bc');
      for (const z of [-9, 9]) cyl(x0 + 0.4, y, z, 0.6, 6, 0.6, '#c8322d');
      box(x0 + 0.4, y + 6, 0, 1.2, 1.6, 20, '#c8322d');
      txt('bp', 'NEW BUS PARK GONGABU', { w: 1024, h: 128, bg: '#c8322d', fg: '#ffffff', size: 84 }, x0 - 0.25, y + 6.8, 0, 17, 1.4, faceRy);
      const cols = [['#c8322d', '#f2b705'], ['#1f5fd1', '#f2f2f0'], ['#1f8a4c', '#f2b705'], ['#7a2a8a', '#e8e4da'], ['#e8a317', '#c8322d'], ['#f2f2f0', '#1f5fd1']];
      for (let row = 0; row < 4; row++) for (let k = 0; k < 8; k++) {
        if (((row * 7 + k * 3) % 9) === 4) continue;
        const [c, c2] = cols[(row * 3 + k) % cols.length];
        bus(x0 + 14 + row * 13, y, -32 + k * 9, c, c2, Math.PI / 2 + (row % 2 ? 0.05 : -0.05));
      }
      box(x0 + 72, y, 0, 14, 12, 60, '#ece3cf');
      for (let k = 1; k < 4; k++) box(x0 + 64.9, y + k * 3, 0, 0.2, 0.25, 60, '#9c4a32');
      txt('bpt', 'YATAYAT KARYALAYA', { w: 1024, h: 128, bg: '#1f5fd1', fg: '#ffffff', size: 70 }, x0 + 64.8, y + 10.4, 0, 20, 1.6, faceRy);
      break;
    }
    case 'hospital': {
      // the Teaching Hospital at Maharajgunj: a long brick block with white bands, set back behind its gate
      const y = gy(0, 0), x0 = RW + FOOT + 0.4, fx = x0 + 18;
      box(x0 + 9, y - 0.05, 0, 18, 0.2, 70, '#a9a69f');
      for (const z of [-6, 6]) box(x0 + 0.3, y, z, 0.8, 3.2, 0.8, '#9c4a32');
      box(x0 + 0.3, y + 3.2, 0, 0.8, 0.8, 12.8, '#9c4a32');
      box(fx + 8, y, 0, 16, 15, 70, '#9c4a32');
      const wm = texMat('kr-hwin', () => canvasTex(256, 64, (g2, w, h) => { g2.fillStyle = '#9c4a32'; g2.fillRect(0, 0, w, h); for (let x = 6; x < w; x += 32) { g2.fillStyle = '#e8e4da'; g2.fillRect(x, 10, 22, 40); g2.fillStyle = '#3e5664'; g2.fillRect(x + 2, 12, 18, 36); } }));
      for (let k = 0; k < 5; k++) {
        b('kr-hwin', G.plane, wm, false).add(M(Q, ry, fx - 0.02, y + 1.6 + k * 3, 0, 66, 2.2, 1, 0, 0, faceRy));
        box(fx - 0.1, y + k * 3, 0, 0.3, 0.3, 70, '#f0ebe0');
      }
      box(fx + 8, y + 15, 0, 16.4, 0.8, 70.4, '#f0ebe0');
      txt('th', 'TEACHING HOSPITAL', { w: 1024, h: 128, bg: '#f4f1e8', fg: '#1f3f8f', size: 90 }, fx - 0.15, y + 16.3, 0, 20, 2.4, faceRy);
      for (const z of [-28, -14, 14, 28]) { cyl(x0 + 8, y, z, 0.3, 3, 0.3, '#5a4432'); sph(x0 + 8, y + 4, z, 4, 3.4, 4, '#3c7a33'); }
      break;
    }
    case 'kstupa': {
      // the Chabahil (Charumati) stupa on its little brick square
      const y = gy(0, 0);
      box(0, y - 0.3, 0, 16, 0.6, 16, '#a5553a');
      stupa(0, y + 0.3, 0, 5.2, 8);
      break;
    }
    case 'boudha': {
      // Boudhanath: the great white dome on its three stepped terraces, the
      // gilt harmika with the eyes, the stepped spire, flags in every direction,
      // and the ring of houses round its plaza
      // drawn half as big again as life, so it reads over the roofs from the Ring Road
      setChunk(-1);
      const y = groundY, S = 1.6;
      for (let k = 0; k < 3; k++) box(0, y + k * 2.4 * S, 0, (54 - k * 8) * S, 2.4 * S, (54 - k * 8) * S, k % 2 ? '#f2efe8' : '#e9e4da');
      box(0, y + 7.2 * S, 0, 32 * S, 0.6 * S, 32 * S, '#c9a24a');
      stupa(0, y + 7.6 * S, 0, 16 * S, 16);
      c24(0, y - 0.25, 0, 150, 0.3, 150, '#b9b2a4');   // the paved plaza (kora) round it
      // the unbroken ring of four- and five-storey houses, shops and gompas facing it
      for (let k = 0; k < 40; k++) {
        const a = k * Math.PI / 20, rr = 82 + (k % 2) * 2, hh = 11 + ((k * 7) % 5) * 2.6;
        box(Math.cos(a) * rr, y, Math.sin(a) * rr, 9, hh, 13.4, WALL[(k * 3) % WALL.length], 0, 0, -a);
        box(Math.cos(a) * (rr - 0.2), y + hh, Math.sin(a) * (rr - 0.2), 9.6, 0.5, 13.8, '#8c8478', 0, 0, -a);
      }
      setChunk(chunkOf(d));
      break;
    }
    case 'swayambhu': {
      // Swayambhu: the stupa on its wooded hill west of the city, white dome,
      // gilt spire and flags, the two white shikharas beside it, the long stair up
      // After the photographs: the terrace on the hilltop paved in stone,
      // the stupa in the middle with its eyes looking east over the city, the
      // great gilt vajra on its drum at the head of the eastern stairway, the
      // white shikharas of Pratappur and Anantapur either side of it, small
      // chaityas, the Harati temple and the monasteries round the edge, and
      // the long straight stair down the wooded hill to a gate at its foot.
      setChunk(-1);
      const H = 78, rad = 150, y0 = groundY - 0.5;
      // site frame: v points from the stupa toward the road (east, the stair), u across
      const cr = Math.cos(ry), sr = Math.sin(ry), dx = P.x - Q.x, dz = P.z - Q.z;
      const fa = Math.atan2(dx * cr - dz * sr, dx * sr + dz * cr), cf = Math.cos(fa), sf = Math.sin(fa);
      const S = (u, v) => [u * cf + v * sf, -u * sf + v * cf];
      const sb = (u, y, v, sx, sy, sz, c, ry2 = 0) => { const [x, z] = S(u, v); box(x, y, z, sx, sy, sz, c, 0, 0, fa + ry2); };
      const sp = (fn, u, y, v, ...rest) => { const [x, z] = S(u, v); fn(x, y, z, ...rest); };
      const sroof = (u, y, v, sx, sy, sz, c) => { const [x, z] = S(u, v); b('kr-roof', G.roof, tint).add(M(Q, ry, x, y, z, sx, sy, sz, 0, 0, fa), col(c)); };
      geo('hill', POKHARA_GEO.hill, 0, y0, 0, rad, H, rad, '#3b6a33');
      const top = y0 + H, fl = top + 0.4, TR = 37;
      const hillY = r => y0 + hillAt(Math.min(1, r / rad)) * H;
      for (let k = 0; k < 190; k++) {
        const a = k * 2.399, q = 0.27 + ((k * 37) % 70) / 70 * 0.71, sz = 7 + (k % 5) * 2, u = Math.cos(a) * q * rad, v = Math.sin(a) * q * rad;
        if (Math.abs(u) < 9 + sz * 0.5 && v > 0) continue;                       // keep the stairway clear
        sp(sph, u, hillY(q * rad) - 1 + sz * 0.1, v, sz, sz * 0.8, sz, ['#2f5a2a', '#36652f', '#2a4f27', '#3f6e34'][k % 4]);
      }
      // the terrace: a stone retaining drum, the paving and a low parapet broken for the stair
      c24(0, top - 8, 0, TR * 2, 8.2, TR * 2, '#9c9486');
      c24(0, top + 0.2, 0, TR * 2 - 0.4, 0.2, TR * 2 - 0.4, '#c9c2b4');
      for (let k = 0; k < 26; k++) {
        const th = (k + 0.5) * Math.PI * 2 / 26;
        if (Math.abs(Math.sin(th)) < 0.2 && Math.cos(th) > 0) continue;
        sb(TR * Math.sin(th), fl, TR * Math.cos(th), 9.2, 0.9, 0.6, '#b3ab9c', th);
      }
      // the stupa, its eyes to the east
      const R = 15, sv = -5;
      sp(stupa, 0, fl, sv, R, 24, fa, true);
      // the vajra on its drum, and the two shikharas beside it
      sp(c24, 0, fl, 19, 5.4, 1.5, 5.4, '#3a3430');
      sp(c24, 0, fl + 1.5, 19, 5.6, 0.18, 5.6, '#c99a2e');
      {
        const [x, z] = S(0, 19), vy = fl + 2.6;
        sph(x, vy, z, 1.3, 1.3, 1.3, '#e3b23c');
        for (const sd of [-1, 1]) {
          const [bx, bz] = S(0, 19 + sd * 0.7), [tx, tz] = S(0, 19 + sd * 2.5);
          sph(bx, vy, bz, 1.1, 1.1, 1.1, '#d6a84a');
          b('kr-cone', ILAM_GEO.cone8, tint).add(M(Q, ry, bx, vy, bz, 1.7, 2.1, 1.7, sd * Math.PI / 2, 0, fa), col('#e3b23c'));
          sph(tx, vy, tz, 0.5, 0.5, 0.5, '#e3b23c');
        }
      }
      for (const sd of [-1, 1]) {
        const u = sd * 10, v = 19;
        sb(u, fl, v, 5.2, 0.8, 5.2, '#d8d2c4');
        sb(u, fl + 0.8, v, 4.4, 4.2, 4.4, '#f4f1ea');
        sb(u, fl + 2.2, v + 2.25, 1.4, 2.2, 0.15, '#5a2a1a');                    // the door
        let ty = fl + 5, w = 4.0;
        for (let k = 0; k < 7; k++) { sb(u, ty, v, w, 1.15, w, k % 2 ? '#ece8de' : '#f6f3ec'); ty += 1.15; w *= 0.86; }
        sp(sph, u, ty - 0.15, v, w * 1.5, 0.7, w * 1.5, '#e3b23c');            // the amalaka
        sp(cone, u, ty + 0.3, v, 0.7, 1.8, 0.7, '#e3b23c');
      }
      // small chaityas round the stupa
      for (const [u, v] of [[-13, -27], [-2, -29], [9, -28], [-29, 9], [-20, 22], [17, 25], [-17, 26], [30, -10], [-31, -3]]) {
        sp(c24, u, fl, v, 3.6, 0.6, 3.6, '#d8d2c4');
        sp(stupa, u, fl + 0.6, v, 1.4, 0, fa, false);
      }
      // the Harati temple: a small two-roofed pagoda in brick, its roofs gilt copper
      {
        const u = 21, v = -19;
        sb(u, fl, v, 7, 0.6, 7, '#a89f8c');
        sb(u, fl + 0.6, v, 5, 4, 5, '#8a3a22');
        sroof(u, fl + 4.6, v, 8.4, 2.2, 8.4, '#c99a2e');
        sb(u, fl + 6.4, v, 3.4, 2, 3.4, '#8a3a22');
        sroof(u, fl + 8.4, v, 5.6, 1.8, 5.6, '#c99a2e');
        sp(cone, u, fl + 10.1, v, 0.6, 1.5, 0.6, '#e3b23c');
      }
      // the monasteries: white walls, a deep red band under the eaves, gilt roof ornaments
      for (const [u, v, w, dpt] of [[-25, -12, 9, 18], [25, 7, 8, 13]]) {
        sb(u, fl, v, w, 7, dpt, '#f2efe8');
        sb(u, fl + 5.6, v, w + 0.1, 1.2, dpt + 0.1, '#7a1e16');
        sb(u, fl + 7, v, w + 1.2, 0.4, dpt + 1.2, '#5a4a3a');
        for (let k = -1; k <= 1; k++) sp(cone, u, fl + 7.4, v + k * dpt * 0.3, 0.8, 1.4, 0.8, '#e3b23c');
        for (let k = 0; k < 4; k++) sb(u + Math.sign(-u) * (w / 2 + 0.03), fl + 2.4, v - dpt * 0.36 + k * dpt * 0.24, 0.1, 1.6, 1.2, '#3a2a20');
      }
      // monkeys on the parapet
      for (let k = 0; k < 9; k++) {
        const th = 0.5 + k * 0.67, [x, z] = S(TR * Math.sin(th), TR * Math.cos(th));
        boxC(x, fl + 1.2, z, 0.45, 0.5, 0.75, '#5a4a3a', 0, 0, th * 3);
        sph(x, fl + 1.35, z, 0.36, 0.36, 0.36, '#6a5a48');
      }
      // the eastern stairway, built out from the terrace and then laid on the hill, walls each side
      const stairY = v => Math.max(hillY(v) + 0.3, fl - (v - TR) * 0.95);
      for (let v = TR - 0.6; v < rad - 4; v += 1.3) {
        const t = stairY(v - 0.65), lo = hillY(v + 0.65) - 2;
        sb(0, lo, v, 6.4, t - lo, 1.32, '#8f877a');
        for (const sd of [-1, 1]) sb(sd * 3.6, lo, v, 0.8, t - lo + 0.8, 1.32, '#7a7266');
      }
      // the gate at the foot of the stair
      {
        const v = rad - 2, gy0 = hillY(v);
        for (const sd of [-1, 1]) sb(sd * 3.8, gy0, v, 0.9, 6, 0.9, '#8a2a1c');
        sb(0, gy0 + 6, v, 9.2, 1.1, 1.3, '#c99a2e');
        sroof(0, gy0 + 7.1, v, 10, 1.2, 2, '#c99a2e');
      }
      setChunk(chunkOf(d));
      break;
    }
    case 'pashupati': {
      // Pashupatinath after the photographs: the square two-tiered pagoda with
      // both broad roofs gilded and the gold pinnacle, on a red brick and
      // carved timber body with silver doors on all four sides, in a stone
      // court closed in by white two-storey ranges under red tile roofs (one
      // range yellow), small red shrines and the golden Nandi at the west door.
      // Toward the river (lz +): the stone ghats and the row of white shrines.
      // Drawn half as big again as life, so it reads across the Bagmati.
      setChunk(-1);
      const y = groundY, K = 1.45;
      c24(0, y - 0.2, 0, 100, 0.3, 100, '#8f8a7e');
      box(0, y - 0.1, 0, 46 * K, 0.25, 46 * K, '#a89f8c');                      // the flagged court
      // the ranges round the court
      const range = (x, z, sx, sz, c) => { box(x * K, y, z * K, sx * K, 6.2 * K, sz * K, c); pyr(x * K, y + 6.2 * K, z * K, (sx + 2.4) * K, 2.2 * K, (sz + 2.4) * K, '#9a3f2a'); };
      range(0, -24, 50, 6, '#f1ece0'); range(-24, 0, 6, 42, '#f1ece0'); range(24, -6, 6, 30, '#e8c33a');
      range(-14, 24, 22, 6, '#f1ece0'); range(14, 24, 22, 6, '#f1ece0');
      for (let k = -2; k <= 2; k++) box(k * 9 * K, y + 1.2 * K, -21 * K, 2 * K, 3 * K, 0.1, '#5a3324');       // doorways in the north range
      // the temple: plinth, body, first roof, upper storey, upper roof, pinnacle
      box(0, y, 0, 17 * K, 1.4 * K, 17 * K, '#9c4a32');
      box(0, y + 1.4 * K, 0, 15 * K, 0.5 * K, 15 * K, '#c9bfa8');
      box(0, y + 1.9 * K, 0, 11 * K, 6.4 * K, 11 * K, '#8a3a26');
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2;
        b('kr-door', G.plane, tint, false).add(M(Q, ry, Math.sin(a) * 5.52 * K, y + 4.3 * K, Math.cos(a) * 5.52 * K, 3 * K, 4.4 * K, 1, 0, 0, a), col('#dcdde2'));
        for (const e of [-3.6, 3.6]) box(Math.sin(a) * 5.6 * K + Math.cos(a) * e * K, y + 1.9 * K, Math.cos(a) * 5.6 * K - Math.sin(a) * e * K, 0.6 * K, 6.4 * K, 0.6 * K, '#4a2a1c');
      }
      box(0, y + 8.2 * K, 0, 12 * K, 0.6 * K, 12 * K, '#5a3324');                  // the carved cornice under the eaves
      pyr(0, y + 8.6 * K, 0, 24 * K, 4.4 * K, 24 * K, '#d9a92e');                  // the broad lower roof, gilded
      box(0, y + 11.6 * K, 0, 8 * K, 3.6 * K, 8 * K, '#8a3a26');
      box(0, y + 15.0 * K, 0, 8.6 * K, 0.4 * K, 8.6 * K, '#5a3324');
      pyr(0, y + 15.3 * K, 0, 16 * K, 4.0 * K, 16 * K, '#e6b638');                // the upper roof
      c24(0, y + 18.6 * K, 0, 1.8 * K, 0.6 * K, 1.8 * K, '#e6b638');
      cone(0, y + 19.2 * K, 0, 1.6 * K, 1.6 * K, 1.6 * K, '#f0c440');
      cone(0, y + 20.6 * K, 0, 0.8 * K, 2.6 * K, 0.8 * K, '#f0c440');             // the gajur
      // the golden Nandi facing the west door
      box(-13 * K, y, 0, 3 * K, 1.2 * K, 2.2 * K, '#9c4a32');
      boxC(-13 * K, y + 2.1 * K, 0, 3.4 * K, 1.5 * K, 1.4 * K, '#d9a92e');
      boxC(-11.5 * K, y + 2.9 * K, 0, 1.0 * K, 1.0 * K, 0.9 * K, '#d9a92e');
      // little red and white shrines about the court
      for (const [x, z, c] of [[-16, -14, '#b0402c'], [16, -16, '#b0402c'], [-17, 12, '#f1ece0'], [12, 15, '#b0402c'], [-8, -16, '#f1ece0']]) {
        box(x * K, y, z * K, 2.6 * K, 2.4 * K, 2.6 * K, c);
        pyr(x * K, y + 2.4 * K, z * K, 3.4 * K, 1.4 * K, 3.4 * K, c === '#f1ece0' ? '#d9a92e' : '#7a2e20');
      }
      // the ghats: stone steps down toward the river, and the row of white shrines above them
      for (let k = 0; k < 4; k++) box(0, y - 0.6 - k * 0.5, (30 + k * 1.6) * K, 54 * K, 0.5, 1.6 * K, '#a49c8a');
      for (let k = -4; k <= 4; k++) {
        const x = k * 6 * K, z = 28 * K;
        box(x, y, z, 3.4 * K, 2.6 * K, 3.4 * K, '#f4f1ea');
        cone(x, y + 2.6 * K, z, 3.4 * K, 4.6 * K, 3.4 * K, '#f4f1ea');
        cone(x, y + 7.2 * K, z, 0.5 * K, 1.0 * K, 0.5 * K, '#d9a92e');
      }
      for (let k = 0; k < 10; k++) { const a = k * 0.6 + 2.0, rr = 44 + (k % 3) * 3; cyl(Math.cos(a) * rr, y, Math.sin(a) * rr, 0.35, 3, 0.35, '#5a4432'); sph(Math.cos(a) * rr, y + 4.2, Math.sin(a) * rr, 5, 4.2, 5, ['#2f5a2a', '#3c6b33', '#36652f'][k % 3]); }
      setChunk(chunkOf(d));
      break;
    }
    case 'dharahara': {
      // the new Dharahara over the old city: a tall white tapering tower with its viewing gallery and spire
      setChunk(-1);
      // far off over the old city, seen only near the Balkhu bridge: kept smaller than life
      const y = groundY, K = 0.75;
      box(0, y, 0, 18 * K, 3 * K, 18 * K, '#d9d2c2');
      for (let k = 0; k < 10; k++) c24(0, y + (3 + k * 6.2) * K, 0, (9.6 - k * 0.45) * K, 6.2 * K, (9.6 - k * 0.45) * K, k % 2 ? '#f4f2ec' : '#ebe8e0');
      const t = y + 65 * K;
      c24(0, t, 0, 9.5 * K, 1.2 * K, 9.5 * K, '#d9d6ce');
      c24(0, t + 1.2 * K, 0, 6 * K, 5.5 * K, 6 * K, '#c9dbe6');
      dome(0, t + 6.7 * K, 0, 6.4 * K, 6 * K, 6.4 * K, '#f4f2ec');
      cyl(0, t + 9.5 * K, 0, 0.5 * K, 8 * K, 0.5 * K, '#d6a84a');
      setChunk(chunkOf(d));
      break;
    }
    default:
      return false;
  }
  return true;
}

// Every shop sign on the road in one mesh: the names painted one under another
// in a single texture, each sign a quad pointing at its own row.
export function ringSigns(api) {
  const { canvasTex, lam } = api, list = api.signs || [];
  const n = SHOPS.length, RH = 96;
  const atlas = canvasTex(512, RH * n, (g, w) => {
    SHOPS.forEach((name, k) => {
      const y = k * RH;
      g.fillStyle = SIGN_BG[k % SIGN_BG.length]; g.fillRect(0, y, w, RH);
      g.fillStyle = '#ffffff'; g.fillRect(0, y, w, 4); g.fillRect(0, y + RH - 4, w, 4);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      let size = 60; g.font = `900 ${size}px Arial, sans-serif`;
      while (g.measureText(name).width > w * 0.88 && size > 10) { size -= 2; g.font = `900 ${size}px Arial, sans-serif`; }
      g.fillText(name, w / 2, y + RH / 2);
    });
  }, { repeat: false });
  atlas.flipY = false;
  const pos = new Float32Array(list.length * 12), uv = new Float32Array(list.length * 8), idx = [];
  const v = new THREE.Vector3();
  list.forEach(({ m, k }, i) => {
    const v0 = k / n, v1 = (k + 1) / n;
    [[-0.5, -0.5, 0, v1], [0.5, -0.5, 1, v1], [0.5, 0.5, 1, v0], [-0.5, 0.5, 0, v0]].forEach(([x, y, u, vv], j) => {
      v.set(x, y, 0).applyMatrix4(m);
      pos.set([v.x, v.y, v.z], (i * 4 + j) * 3); uv.set([u, vv], (i * 4 + j) * 2);
    });
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  return new THREE.Mesh(geo, lam('#ffffff', { map: atlas }));
}
