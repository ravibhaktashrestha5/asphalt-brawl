// Chitwan (the Terai stretch of the East-West highway): sal forest with
// guardrails, Tharu villages with rice and mustard fields, the Narayani
// bridge, a rhino statue chowk, a Narayangarh-style bazaar, and rhinos that
// wander along the verges. Pieces sit on the ground under their own footprint.
import * as THREE from './vendor/three.module.min.js';
import { makeKit, ILAM_GEO } from './ilam.js';
import { rhinoGeo, deerGeo } from './rhino.js';

// where the Narayani bridge goes: segments before the finish to its middle, and its half length (about 400 m long)
export const TERAI_BRIDGE = { back: 340, half: 165 };

export const TERAI_SPR = {
  tharu: { col: 0.55, min: 2.05, len: 13 }, haystack: { col: 0.15, min: 1.55, len: 4 }, field: { col: 0, min: 2.5, len: 21 },
  dhaba: { col: 0.4, min: 1.75, len: 9 }, guard: { col: 0 }, wildsign: { col: 0.03 }, parkgate: { col: 0.7 },
  rhinochowk: { col: 0.8 }, bdeck: { col: 0 }, bsign: { col: 0.03 }, sandbars: { col: 0 },
  bcity: { col: 0.6 }, egrass: { col: 0 }, airport: { col: 1.8 }, afence: { col: 0.05 }, asign: { col: 0.05 },
};

const SHOPS = ['NARAYANI HOTEL', 'TARKARI PASAL', 'BHARATPUR SWEETS', 'MOBILE CENTER', 'THAKALI KITCHEN', 'KHAJA GHAR', 'HARDWARE STORE', 'CHITWAN TRADERS', 'TEA SHOP', 'FANCY STORE',
  'NABIL BANK', 'PHARMACY', 'GADI SERVICE', 'BHANDAR', 'HOTEL SAURAHA', 'ELECTRONICS'];
// flex boards: [background, text]
const FLEX = [['#d6262b', '#ffffff'], ['#1f5fd1', '#ffffff'], ['#f6c623', '#7c1f17'], ['#ffffff', '#c0392b'], ['#1f9d4c', '#ffffff'], ['#ffffff', '#1f3f8f']];
// street fronts are painted, the party walls left as brick or grey plaster for the next building
const PAINT = ['#f3e3b5', '#f2c7b8', '#cfe5c8', '#bfd8ea', '#f6d38a', '#e9e4da', '#f0b27a', '#d8c8e8'];
const SIDE = ['#a4583f', '#9c9a94', '#b06a4c', '#a9a39a'];
const THATCH = ['#b39b5e', '#a89056', '#bca468'];


// Where the landmarks go. Also returns the bridge span, the stretches of sal
// forest, and where the rhinos roam.
export function placeTeraiLandmarks(segs, N, finishI, R) {
  const keep = s => s.type === 'milestone' || s.type === 'banner';
  const clear = (i0, i1, side, maxOff = Infinity) => {
    for (let i = Math.max(0, i0); i <= Math.min(N - 1, i1); i++)
      segs[i].sprites = segs[i].sprites.filter(s => keep(s) || (side && Math.sign(s.off) !== side) || Math.abs(s.off) > maxOff);
  };
  const put = (i, s) => { if (i > 20 && i < N - 2) segs[i].sprites.push(s); };
  const forest = [];
  const sal = (a, b) => {
    if (b - a < 40) return;
    // dense sal both sides in three depths, tall grass at the verge, steel guardrails
    clear(a, b, 0);
    for (const sd of [-1, 1]) {
      for (let i = a; i < b; i += 10) put(i, { type: 'guard', off: sd * 1.17 });
      for (let i = a + (sd > 0 ? 2 : 0); i < b; i += 4) put(i, { type: 'sal', off: sd * (1.75 + R() * 0.8), r: R() });
      for (let i = a + 1; i < b; i += 4) put(i, { type: 'sal', off: sd * (2.9 + R() * 3), r: R() });
      for (let i = a + 3; i < b; i += 7) put(i, { type: 'sal', off: sd * (6.2 + R() * 7), r: R() });
      for (let i = a + 1; i < b; i += 5) if (R() < 0.75) put(i, { type: 'egrass', off: sd * (1.42 + R() * 0.25), r: R() });
    }
    put(a - 6, { type: 'wildsign', off: 1.3 });
    forest.push([a, b]);
  };
  // the flattest place for a long piece, within win segments of c
  const flatNear = (c, h, win) => {
    let best = c, bd = Infinity;
    for (let i = c - win; i <= c + win; i += 2) {
      if (i - h < 30 || i + h >= N - 1) continue;
      const dy = Math.abs(segs[i + h].y1 - segs[i - h].y1) + Math.abs(i - c) * 0.02;
      if (dy < bd) { bd = dy; best = i; }
    }
    return best;
  };
  // Route: forest, Tharu village, long forest, rhino chowk, Bharatpur Airport,
  // Bharatpur, the Narayani bridge close to the finish, the town over the river.
  // Fixed points first, so the forests can run right up to them.
  // the Narayani bridge is one of the longest in Nepal: about 400 m here
  // game.js straightens and grades the road here before the track is laid out
  const BH = TERAI_BRIDGE.half, bc = finishI - TERAI_BRIDGE.back;
  const b0 = bc - BH, b1 = bc + BH;
  // the airport goes on the straightest stretch before town, so its runway can be straight
  let am = b0 - 560, bs = Infinity;
  for (let i = b0 - 760; i <= b0 - 520; i += 4) {
    let k = 0;
    for (let j = i - 160; j <= i + 160; j += 4) k += Math.abs(segs[j].curve || 0);
    if (k < bs) { bs = k; am = i; }
  }
  const a0 = am - 150, a1 = am + 150;
  const c0 = a1 + 12;                            // Bharatpur from the airport to the bridge
  const rc = flatNear(a0 - 50, 10, 20);
  const v0 = Math.floor(N * 0.345), v1 = Math.floor(N * 0.405);
  sal(Math.floor(N * 0.03), v0 - 20);
  sal(v1 + 20, rc - 30);
  // Chitwan National Park entrance on the right, inside the first forest
  const g = Math.floor(N * 0.19);
  clear(g - 12, g + 12, 1);
  put(g, { type: 'parkgate', off: 2.75, r: R() });
  // a small Tharu village: a few thatched houses on alternate sides, fields and haystacks between
  clear(v0, v1, 0);
  for (let i = v0, k = 0; i < v1; i += 30, k++) {
    const sd = k % 2 ? 1 : -1;
    put(i, { type: 'tharu', off: sd * (2.1 + R() * 0.3), r: R() });
    if (R() < 0.7) put(i + 8, { type: 'haystack', off: sd * (1.7 + R() * 0.3), r: R() });
    put(i + 4, { type: 'field', off: sd * (4.2 + R() * 1.2), r: R() });
    put(i + 15, { type: 'field', off: -sd * (2.6 + R() * 1.2), r: R() });
    put(i + 22, { type: 'banana', off: sd * (1.6 + R() * 0.3), r: R() });
    put(i + 25, { type: 'banana', off: sd * (1.75 + R() * 0.3), r: R() });
    for (const j of [3, 18]) put(i + j, { type: 'sal', off: (R() < 0.5 ? 1 : -1) * (6 + R() * 6), r: R() });
  }
  put(v0 - 4, { type: 'dhaba', off: -1.85, r: R() });
  // rhino statue chowk on the left, where the forest gives way to town
  clear(rc - 25, a0, 0);
  put(rc, { type: 'rhinochowk', off: -2.6, r: R() });
  for (let i = rc - 20; i < a0; i += 14) put(i, { type: 'field', off: 2.3 + R() * 1.5, r: R() });
  // Bharatpur Airport on the left: terminal, tower and a parked plane by the
  // road, the runway running alongside beyond a fence; fields on the right
  clear(a0, a1, -1);
  clear(a0, a1, 1, 2.2);
  put(am, { type: 'airport', off: -3.85, r: R() });
  for (let i = a0; i < a1; i += 10) if (Math.abs(i - am) > 36) put(i, { type: 'afence', off: -1.3 });
  put(a0 - 8, { type: 'asign', off: -1.4 });
  for (let i = a0 + 10; i < a1; i += 12) put(i, { type: 'field', off: 2.6 + R() * 1.6, r: R() });
  // Bharatpur, then the bridge, then the town on the far bank to past the finish
  const city = (z0, z1) => {
    clear(z0, z1, 0);
    for (const sd of [-1, 1]) {
      for (let i = z0 + (sd > 0 ? 4 : 0); i < z1; i += 8) {
        if (Math.abs(i - finishI) < 5) continue;
        const n = (R() * SHOPS.length) | 0;
        put(i, { type: 'bcity', off: sd * (2.02 + R() * 0.06), r: R(), shop: true, name: SHOPS[n], flex: n % FLEX.length });
        if (R() < 0.7) put(i + 4, { type: 'bcity', off: sd * (3.85 + R() * 0.3), r: R(), shop: false });
      }
    }
  };
  city(c0, b0 - 18);
  city(b1 + 18, Math.min(N - 12, finishI + 70));
  // Narayani bridge: deck pieces every 10 segments, a sign at each end, sandbars in the river
  clear(b0 - 14, b1 + 14, 0);
  for (let i = b0; i < b1; i += 10) put(i, { type: 'bdeck', off: 0, n: (i - b0) / 10 });
  put(b0 - 10, { type: 'bsign', off: 1.32 });
  put(bc, { type: 'sandbars', off: 0, r: R(), span: (b1 - b0) * 1.2 });
  // rhinos roam the verges in the forests and by the village fields; keep their
  // lane clear of trees and posts
  const herds = [];
  for (const [a, b] of [...forest, [v0, v1]]) {
    if (b - a < 90) continue;
    const n = 2 + (R() * 2 | 0);
    for (let k = 0; k < n; k++) {
      const home = Math.floor(a + 30 + R() * (b - a - 60)), side = R() < 0.5 ? -1 : 1;
      herds.push({ home, side, lane: 1.75 + R() * 0.45, range: 30 + R() * 25 });
    }
  }
  for (const h of herds) {
    const span = Math.ceil(h.range / 1.2) + 8;
    for (let i = h.home - span; i <= h.home + span; i++) {
      if (i < 0 || i >= N) continue;
      segs[i].sprites = segs[i].sprites.filter(s => keep(s) || s.type === 'guard' || Math.sign(s.off) !== h.side || Math.abs(s.off) > h.lane + 0.95 || Math.abs(s.off) < h.lane - 0.6);
    }
  }
  // chital: herds of four to seven grazing at the forest edge, one or two per forest
  const deer = [];
  for (const [a, b] of forest) {
    const n = Math.max(1, Math.round((b - a) / 350));
    for (let k = 0; k < n; k++) {
      const home = Math.floor(a + 40 + R() * (b - a - 80)), side = R() < 0.5 ? -1 : 1;
      if (herds.some(h => h.side === side && Math.abs(h.home - home) < 90)) continue;
      deer.push({ home, side, lane: 1.85 + R() * 0.3, size: 4 + (R() * 4 | 0) });
    }
  }
  for (const h of deer) {
    for (let i = h.home - 22; i <= h.home + 22; i++) {
      if (i < 0 || i >= N) continue;
      segs[i].sprites = segs[i].sprites.filter(s => keep(s) || s.type === 'guard' || Math.sign(s.off) !== h.side || Math.abs(s.off) > h.lane + 1.9 || Math.abs(s.off) < h.lane - 0.5);
    }
  }
  return { bridge: [b0, b1], forest, herds, deer };
}

// One Chitwan piece. Returns false for types it does not know.
export function teraiPiece(s, d, P, ry, api) {
  const { b, M, G, col, tint, texMat, canvasTex, lam } = api;
  const { off, dir, r, Q, gy, box, boxC, cyl, geo, sign, span, plinth, sunk, F, faceRy } = makeKit(s, d, P, ry, api);
  const sph = (lx, y, lz, sx, sy, sz, c, rx = 0) => b('tr-sph', G.sph, tint).add(M(Q, ry, lx, y, lz, sx, sy, sz, rx), col(c));
  const pyr = (lx, y, lz, sx, sy, sz, c) => b('tr-roof', G.roof, tint).add(M(Q, ry, lx, y, lz, sx, sy, sz), col(c));
  // thatched hip roof: a pyramid at each end and a ridge between them
  const thatch = (lx, top, lz, W, Lg, h, c) => {
    if (Lg <= W) { pyr(lx, top, lz, W, h, Lg, c); return; }
    const e = (Lg - W) / 2;
    pyr(lx, top, lz - e, W, h, W, c);
    pyr(lx, top, lz + e, W, h, W, c);
    geo('prism', ILAM_GEO.prism, lx, top, lz, W, h, Lg - W, c);
  };
  // a statue of the sculpted rhino, tinted like painted cement
  const rhino = (lx, y, lz, k, c, yaw = 0) => {
    const R = rhinoGeo(), mat = api.rhinoMat, cw = Math.cos(yaw), sw = Math.sin(yaw);
    const at = (x, z) => [lx + (x * cw + z * sw) * k, lz + (-x * sw + z * cw) * k];
    b('tr-rbody', R.body, mat).add(M(Q, ry, lx, y, lz, k, k, k, 0, 0, yaw), col(c));
    const [hx, hz] = at(R.headAt[0], R.headAt[2]);
    b('tr-rhead', R.head, mat).add(M(Q, ry, hx, y + R.headAt[1] * k, hz, k, k, k, R.headTilt, 0, yaw), col(c));
    for (const [x, yy, z] of R.legs) { const [px, pz] = at(x, z); b('tr-rleg', R.leg, mat).add(M(Q, ry, px, y + yy * k, pz, k, k, k, 0, 0, yaw), col(c)); }
  };

  const winTex = () => texMat('tr-win', () => canvasTex(256, 96, (g2, w, h) => {
    g2.fillStyle = '#ffffff'; g2.fillRect(0, 0, w, h);
    for (const x of [20, 98, 176]) {
  g2.fillStyle = '#d9d6cf'; g2.fillRect(x - 4, 18, 68, 62);
  g2.fillStyle = '#26323c'; g2.fillRect(x, 22, 60, 54);
  g2.fillStyle = '#4c6272'; g2.fillRect(x + 4, 26, 24, 46);
  g2.strokeStyle = '#9aa3aa'; g2.lineWidth = 3;
  for (let gx = x + 8; gx < x + 60; gx += 10) { g2.beginPath(); g2.moveTo(gx, 22); g2.lineTo(gx, 76); g2.stroke(); }
  g2.beginPath(); g2.moveTo(x, 49); g2.lineTo(x + 60, 49); g2.stroke();
    }
  }, { repeat: false }));
  const cone = (lx, y, lz, sx, sy, sz, c, rx = 0) => b('tr-cone', ILAM_GEO.cone8, tint).add(M(Q, ry, lx, y, lz, sx, sy, sz, rx), col(c));

  switch (s.type) {
    case 'tharu': {
      // ochre mud walls on a dark skirt, painted wall, verandah posts, thick thatch
      const W = 5.4, Lg = 7.6;
      const base = plinth(0, 0, W + 2.6, Lg + 1.2, 0.35, '#a07a52');
      const fx = F * (W / 2);
      box(0, base, 0, W, 2.3, Lg, '#c9a26b');
      box(0, base, 0, W + 0.04, 0.5, Lg + 0.04, '#8f5e3c');
      const mural = texMat('tr-mural', () => canvasTex(256, 96, (g2, w, h) => {
        g2.fillStyle = '#c9a26b'; g2.fillRect(0, 0, w, h);
        g2.strokeStyle = '#f4efe4'; g2.lineWidth = 4;
        for (const y of [14, 82]) { g2.beginPath(); for (let x = 0; x <= w; x += 12) g2.lineTo(x, y + ((x / 12) % 2 ? 6 : -6)); g2.stroke(); }
        for (let x = 20; x < w; x += 56) {
          g2.fillStyle = '#b3261e'; g2.beginPath(); g2.moveTo(x, 62); g2.lineTo(x + 14, 34); g2.lineTo(x + 28, 62); g2.fill();
          g2.fillStyle = '#f4efe4'; g2.beginPath(); g2.arc(x + 14, 50, 5, 0, 7); g2.fill();
        }
      }, { repeat: false }));
      b('tr-mural', G.plane, mural, false).add(M(Q, ry, fx + F * 0.03, base + 1.35, -1.2, Lg - 3.2, 1.2, 1, 0, 0, faceRy));
      box(fx + F * 0.03, base, 2.3, 0.08, 1.85, 0.95, '#4a3424');
      for (let z = -Lg / 2 + 0.2; z <= Lg / 2; z += 1.8) box(fx + F * 1.15, base, z, 0.16, 2.3, 0.16, '#6b4a2e');
      thatch(F * 0.45, base + 2.2, 0, W + 2.5, Lg + 1.4, 2.5, THATCH[(r * 7 | 0) % 3]);
      // woodpile at the far end
      const wz = Lg / 2 + 1.4, wy = sunk(-F * 1, wz, 1.0) + 0.25;
      for (let k = 0; k < 6; k++) cyl(-F * 1 + (k % 3 - 1) * 0.32 - 0.8, wy + (k >= 3 ? 0.3 : 0.05), wz + (k >= 3 ? 0.15 : 0), 0.28, 1.6, 0.28, '#7a5a3a', 0, Math.PI / 2);
      return true;
    }
    case 'haystack': {
      // straw stacked round a pole
      const y = sunk(0, 0, 1.3) + 0.1, k = 0.85 + r * 0.4;
      cyl(0, y, 0, 0.12, 4.2 * k, 0.12, '#6b4a2e');
      cyl(0, y, 0, 2.5 * k, 1.5 * k, 2.5 * k, '#c8a556');
      geo('cone8', ILAM_GEO.cone8, 0, y + 1.45 * k, 0, 2.7 * k, 1.8 * k, 2.7 * k, '#d3b264');
      return true;
    }
    case 'field': {
      // a flat field in tiles that each follow the ground, edged with earth bunds
      const W = 15, Lg = 19, nx = 3, nz = 4, tw = W / nx, tl = Lg / nz, mustard = r < 0.35;
      const mat = texMat(mustard ? 'tr-mustard' : 'tr-paddy', () => {
        const t = canvasTex(128, 128, (g2, w, h) => {
          g2.fillStyle = mustard ? '#d9c22e' : '#6fae3a'; g2.fillRect(0, 0, w, h);
          for (let i = 0; i < 700; i++) {
            g2.fillStyle = mustard ? ['#f2dc3a', '#b7a227', '#8aa03a', '#f7e65a'][(Math.random() * 4) | 0] : ['#82c24a', '#5a9a30', '#93d055', '#4f8a2a'][(Math.random() * 4) | 0];
            g2.fillRect(Math.random() * w, Math.random() * h, 2, 3);
          }
          if (!mustard) { g2.fillStyle = 'rgba(40,70,30,0.35)'; for (let x = 0; x < w; x += 8) g2.fillRect(x, 0, 2, h); }
        });
        t.repeat.set(2, 2);
        return t;
      });
      for (let ix = 0; ix < nx; ix++) for (let iz = 0; iz < nz; iz++) {
        const cxl = -W / 2 + (ix + 0.5) * tw, czl = -Lg / 2 + (iz + 0.5) * tl, { lo, hi } = span(cxl, czl, tw, tl);
        b(mustard ? 'tr-mustard' : 'tr-paddy', G.plane, mat, false).add(M(Q, ry, cxl, (lo + hi) / 2 + 0.06, czl, tw, tl, 1, -Math.PI / 2));
        if (hi - lo > 0.05) box(cxl, lo - 0.3, czl, tw, (lo + hi) / 2 - lo + 0.33, tl, '#7d6a48');   // terrace wall where it steps
      }
      for (const z of [-Lg / 2, Lg / 2]) { const { lo, hi } = span(0, z, W, 0.4); box(0, lo - 0.2, z, W + 0.4, hi - lo + 0.45, 0.4, '#7d6a48'); }
      for (const x of [-W / 2, W / 2]) { const { lo, hi } = span(x, 0, 0.4, Lg); box(x, lo - 0.2, 0, 0.4, hi - lo + 0.45, Lg, '#7d6a48'); }
      return true;
    }
    case 'dhaba': {
      // roadside tea shop: tin shed on posts, counter, benches, a sign
      const top = plinth(0, 0, 5, 6, 0.2, '#8f8a84');
      for (const x of [-2.2, 2.2]) for (const z of [-2.6, 2.6]) box(x, top, z, 0.12, x * F > 0 ? 2.3 : 2.8, 0.12, '#5e5e5e');
      boxC(0, top + 2.6, 0, 5.2, 0.06, 6.2, '#8e959b', 0, -F * 0.1);
      box(-F * 1.2, top, 0, 1.0, 1.0, 4.5, '#6a4a2e');
      cyl(-F * 1.2, top + 1.0, -1.4, 0.5, 0.55, 0.5, '#9a9a9a');
      for (const z of [-1.5, 1.5]) box(F * 1.1, top, z, 0.5, 0.45, 2.0, '#7a5a3a');
      sign('dhaba', 'CHIYA NASTA', { w: 512, h: 128, bg: '#b3261e', fg: '#f6efe6', size: 84 }, F * 2.3, top + 2.15, 0, 3.6, 0.8, faceRy);
      return true;
    }
    case 'guard': {
      // steel W-beam guardrail along the verge, posts on the ground
      for (let z = -6; z <= 6; z += 2) box(0, gy(0, z) - 0.4, z, 0.14, 1.15, 0.14, '#7d8287');
      boxC(0, gy(0, 0) + 0.58, 0, 0.1, 0.34, 12.2, '#c2c6ca');
      return true;
    }
    case 'wildsign': {
      // yellow diamond warning sign with a rhino, facing oncoming riders
      const mat = texMat('tr-rhinosign', () => canvasTex(256, 256, (g2, w, h) => {
        g2.clearRect(0, 0, w, h);
        g2.fillStyle = '#1a1a1a'; g2.beginPath(); g2.moveTo(w / 2, 4); g2.lineTo(w - 4, h / 2); g2.lineTo(w / 2, h - 4); g2.lineTo(4, h / 2); g2.fill();
        g2.fillStyle = '#f6c623'; g2.beginPath(); g2.moveTo(w / 2, 16); g2.lineTo(w - 16, h / 2); g2.lineTo(w / 2, h - 16); g2.lineTo(16, h / 2); g2.fill();
        g2.fillStyle = '#1a1a1a';
        g2.beginPath(); g2.ellipse(132, 136, 50, 28, 0, 0, 7); g2.fill();
        g2.beginPath(); g2.ellipse(78, 140, 22, 16, 0.3, 0, 7); g2.fill();
        g2.beginPath(); g2.moveTo(58, 132); g2.lineTo(50, 104); g2.lineTo(70, 128); g2.fill();
        for (const x of [100, 120, 150, 168]) g2.fillRect(x, 150, 10, 30);
      }, { repeat: false }));
      mat.transparent = true; mat.alphaTest = 0.5;
      const y = gy(0, 0);
      box(0, y - 0.3, 0, 0.1, 2.9, 0.1, '#7d8287');
      b('tr-rhinosign', G.plane, mat, false).add(M(Q, ry, 0, y + 2.1, -0.07, 1.3, 1.3, 1));
      return true;
    }
    case 'parkgate': {
      // park entrance facing the road: brick pillars, a beam with the sign, a booth and a dirt track in
      const W = 9, top = plinth(0, 0, W, 11, 0.15, '#9a8f7e');
      for (const z of [-4.2, 4.2]) { box(0, top, z, 1.3, 6.2, 1.3, '#9a4a32'); box(0, top + 6.2, z, 1.6, 0.4, 1.6, '#e6dfcf'); }
      box(0, top + 5.0, 0, 1.0, 1.4, 9.8, '#6b4a2e');
      thatch(0, top + 6.4, 0, 2.6, 11, 1.4, '#a89056');
      sign('park', 'CHITWAN NATIONAL PARK', { w: 1024, h: 128, bg: '#1f5a35', fg: '#f6efe6', size: 86 }, F * 0.52, top + 5.7, 0, 8.2, 1.0, faceRy);
      const bz = 6.6;
      box(-F * 1.5, top, bz, 2.4, 2.4, 2.4, '#e6dfcf');
      thatch(-F * 1.5, top + 2.4, bz, 3.2, 3.2, 1.4, '#a89056');
      box(0, top - 0.12, 0, W, 0.14, 7, '#9c8466');
      // rhinos are its emblem: one in stone by the gate
      rhino(F * 0.2, top + 0.6, -7.4, 0.62, '#c9cdd0', Math.PI / 2);
      box(F * 0.2, top, -7.4, 1.2, 0.6, 2.4, '#9a8f7e');
      return true;
    }
    case 'rhinochowk': {
      // round planted island, a grey rhino on a plinth, prayer flags strung over it
      const { lo, hi } = span(0, 0, 10, 10), top = hi + 0.35;
      geo('cyl9', ILAM_GEO.cyl9, 0, lo - 0.6, 0, 10, top - lo + 0.6, 10, '#a49c8e');
      geo('cyl9', ILAM_GEO.cyl9, 0, top, 0, 9.2, 0.12, 9.2, '#5f9a3e');
      box(0, top, 0, 2.6, 1.0, 5.2, '#c9c2b5');
      rhino(0, top + 1.0, 0, 1.3, '#c9cdd0', 0);
      for (const z of [-4.2, 4.2]) cyl(F * 0.0, top, z, 0.14, 7, 0.14, '#6b4a2e');
      const cols = ['#1f5fd1', '#f4f4f4', '#d6262b', '#1f9d4c', '#f6c623'];
      for (let k = 0; k < 16; k++) {
        const t = (k + 0.5) / 16, z = -4.2 + 8.4 * t, y = top + 6.7 - 4 * t * (1 - t) * 1.6;
        b('tr-flag', G.plane, lam('#ffffff', { side: THREE.DoubleSide }), false).add(M(Q, ry, 0, y - 0.3, z, 0.42, 0.55, 1, 0, 0, Math.PI / 2), col(cols[k % 5]));
      }
      sign('chowk', 'WELCOME TO CHITWAN', { w: 1024, h: 128, bg: '#f6c623', fg: '#7c1f17', size: 90 }, F * 5.3, gy(F * 5.3, 0) + 1.6, 0, 6, 0.75, faceRy);
      for (const z of [-2.7, 2.7]) box(F * 5.3, gy(F * 5.3, z) - 0.3, z, 0.12, 2.3, 0.12, '#555555');
      return true;
    }
    case 'bdeck': {
      // one 12 m span of the Narayani bridge: deck slab, parapets, lamp posts, and a pier every other span
      const y = gy(0, 0), RWm = api.ROAD_W;
      box(0, y - 1.4, 0, RWm * 2 + 1.2, 1.24, 12.3, '#b8b3aa');
      for (const sd of [-1, 1]) {
        box(sd * (RWm + 0.3), y - 0.05, 0, 0.5, 0.95, 12.3, '#d9d4c9');
        box(sd * (RWm + 0.3), y + 0.9, 0, 0.6, 0.12, 12.3, '#c2bdb2');
        if (s.n % 2 === 0) {
          cyl(sd * (RWm + 0.3), y + 0.9, -5.5, 0.14, 6, 0.14, '#5e646a');
          boxC(sd * (RWm - 0.4), y + 6.9, -5.5, 1.6, 0.14, 0.3, '#5e646a');
        }
      }
      if (s.n % 2 === 0) {
        const bed = api.riverBed - 0.5, tp = y - 1.4;
        for (const x of [-4.5, 0, 4.5]) cyl(x, bed, 0, 1.7, tp - bed, 1.7, '#a9a49a');
        box(0, tp - 1.0, 0, RWm * 2 + 0.6, 1.0, 2.2, '#9e998f');
        // cutwater footing round the piers
        box(0, bed, 0, RWm * 2 + 1.5, api.waterY - bed + 0.25, 3.0, '#8c877d');
      }
      return true;
    }
    case 'bsign': {
      const y = gy(0, 0);
      for (const z of [-1.6, 1.6]) box(0, y - 0.3, z, 0.12, 2.6, 0.12, '#555555');
      sign('bridge', 'NARAYANI BRIDGE', { w: 1024, h: 128, bg: '#1f5fd1', fg: '#f4f4f4', size: 92 }, 0, y + 1.9, 0, 4.2, 0.6, 0);
      return true;
    }
    case 'egrass': {
      // a clump of tall elephant grass
      const y = sunk(0, 0, 0.8), k = 0.8 + r * 0.6, cs = ['#a8b04a', '#8e9a3c', '#c2b75a', '#7f8f38'];
      for (let j = 0; j < 7; j++) {
        const a = j * 2.4 + r * 6, rr = 0.25 + (j % 3) * 0.3;
        geo('cone8', ILAM_GEO.cone8, Math.cos(a) * rr, y, Math.sin(a) * rr, 0.35 * k, (2.2 + (j % 4) * 0.45) * k, 0.35 * k, cs[(j + (r * 4 | 0)) % 4]);
      }
      return true;
    }
    case 'bcity': {
      // Bharatpur / Narayangarh: a flat-roofed RCC building, three to five floors,
      // painted street front, brick or grey party walls, shutters and a flex board
      // at street level, sunshade slabs over the windows, and on the roof a
      // parapet, black water tanks, the stair cover and rebar waiting for the next floor
      const W = 11, Lg = s.shop ? 9.3 : 8.6, fh = 3.0;
      const floors = s.shop ? 3 + ((r * 17 | 0) % 3) : 4 + ((r * 11 | 0) % 3);
      const paint = PAINT[(r * 29 | 0) % PAINT.length], side = SIDE[(r * 7 | 0) % SIDE.length];
      const base = plinth(0, 0, W + 1.4, Lg, 0.25, '#9a958c');
      const H = floors * fh, fx = F * (W / 2);
      box(0, base, 0, W, H, Lg, side);
      box(fx + F * 0.03, base, 0, 0.08, H + 0.9, Lg + 0.06, paint);   // painted front, up through the parapet
      const winMat = winTex();
      const ff = fx + F * 0.09;
      for (let k = 1; k < floors; k++) {
        const y = base + k * fh;
        box(ff, y - 0.12, 0, 0.14, 0.24, Lg + 0.1, '#ece8df');                          // floor band
        b('tr-win', G.plane, winMat, false).add(M(Q, ry, ff + F * 0.01, y + 1.45, 0, Lg - 0.6, fh * 0.92, 1, 0, 0, faceRy), col(paint));
        box(ff + F * 0.25, y + 2.42, 0, 0.5, 0.07, Lg - 0.3, '#dcd8cf');                 // chajja sunshade
        if ((k + (r * 5 | 0)) % 2 === 0) {
          // cantilever balcony with a steel railing
          box(ff + F * 0.6, y - 0.12, 0, 1.2, 0.14, 3.6, '#e6e2da');
          for (let z = -1.7; z <= 1.71; z += 0.425) box(ff + F * 1.15, y, z, 0.05, 0.95, 0.05, '#3b4650');
          box(ff + F * 1.15, y + 0.92, 0, 0.07, 0.07, 3.5, '#3b4650');
        }
      }
      // ground floor
      if (s.shop) {
        const shut = texMat('tr-shutter', () => canvasTex(64, 64, (g2, w, h) => {
          g2.fillStyle = '#a7aaad'; g2.fillRect(0, 0, w, h);
          for (let y = 0; y < h; y += 4) { g2.fillStyle = y % 8 ? '#8d9094' : '#c3c6c9'; g2.fillRect(0, y, w, 2); }
        }));
        for (let j = -1; j <= 1; j++) {
          const z = j * 3.0, open = (j + 1 + (r * 9 | 0)) % 3 !== 2;
          if (open) {
            box(fx + F * 0.02, base + 0.02, z, 0.08, 2.25, 2.6, '#2a2622');
            // goods on the step: sacks and crates
            for (let q = -1; q <= 1; q++) box(fx + F * 0.35, base + 0.02, z + q * 0.75, 0.45, 0.35 + ((q + j + 3) % 3) * 0.18, 0.5,
              ['#c9b48a', '#8a5a3a', '#d9a92e', '#e8e0cc', '#6f8f4a'][(q + j + 6 + (r * 5 | 0)) % 5]);
          } else b('tr-shutter', G.plane, shut, false).add(M(Q, ry, fx + F * 0.08, base + 1.15, z, 2.6, 2.3, 1, 0, 0, faceRy));
        }
        for (const z of [-4.5, -1.5, 1.5, 4.5]) box(fx + F * 0.1, base, Math.max(-Lg / 2 + 0.17, Math.min(Lg / 2 - 0.17, z)), 0.26, 2.1, 0.34, paint);
        const [bg, fg] = FLEX[s.flex || 0];
        sign('flex' + s.name + (s.flex || 0), s.name, { w: 1024, h: 160, bg, fg, size: 104 }, fx + F * 0.3, base + 2.55, 0, Lg - 0.3, 0.85, faceRy);
        if (r < 0.45) boxC(fx + F * 0.9, base + 2.3, 0, 1.8, 0.06, Lg - 0.2, '#8e959b', 0, -F * 0.2);   // tin awning
      } else {
        box(fx + F * 0.03, base + 0.02, 1.8, 0.08, 2.2, 1.1, '#5e3d26');
        b('tr-win', G.plane, winMat, false).add(M(Q, ry, ff + F * 0.01, base + 1.45, -1.6, (Lg - 0.6) * 0.6, fh * 0.92, 1, 0, 0, faceRy), col(paint));
      }
      // roof
      const top = base + H;
      box(0, top - 0.04, 0, W - 0.1, 0.08, Lg - 0.1, '#a19d95');                         // bare concrete roof slab
      for (const sd of [-1, 1]) box(0, top, sd * (Lg / 2 - 0.1), W, 0.9, 0.2, side);
      box(-fx * 0.98, top, 0, 0.2, 0.9, Lg, side);
      const tc = r < 0.7 ? '#1d1d1d' : '#2a5db0';
      for (let t = 0; t < 1 + (r * 3 | 0) % 2; t++) {
        const tz = -Lg / 2 + 1.4 + t * 1.5, tx = -F * (W / 2 - 1.6);
        box(tx, top, tz, 1.3, 0.5, 1.3, '#6f6f6f');
        cyl(tx, top + 0.5, tz, 1.15, 1.35, 1.15, tc);
      }
      box(-F * 1.0, top, Lg / 2 - 1.9, 3.2, 2.5, 3.4, side);                             // stair cover
      if (r > 0.35) for (const cx of [F * (W / 2 - 0.3), -F * 0.5]) for (const cz of [-Lg / 2 + 0.3, Lg / 2 - 0.3]) {
        box(cx, top, cz, 0.35, 0.5, 0.35, '#8d8b86');
        for (const [ox, oz] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]]) cyl(cx + ox, top + 0.5, cz + oz, 0.03, 0.9, 0.03, '#5a3a2a');
      }
      if (r > 0.6) boxC(F * 1.5, top + 0.9, -1.0, 1.4, 0.06, 2.0, '#1d2f52', 0, F * 0.6);        // solar water heater
      return true;
    }
    case 'airport': {
      // Bharatpur Airport as it stands: a cream two-storey terminal with bright
      // blue pilasters and bands, the control tower built into one end with an
      // octagonal glass cab under a dark hat roof, a single-storey entrance porch
      // carrying the blue "BHARATPUR AIRPORT" board, and in front a stone-paved
      // forecourt with yellow and black bollards, a low wall with steel fencing,
      // round shrubs and solar street lamps. The apron and a parked plane are behind.
      const out = -F, PI2 = Math.PI / 2, CREAM = '#fff6e0', BLUE = '#2a8ae6';
      const top = plinth(0, 0, 13.5, 44, 0.45, '#9a958c');
      const fr = F * 6;                                              // front face
      const awin = texMat('tr-awin', () => canvasTex(256, 96, (g2, w, h) => {
        g2.fillStyle = '#ffffff'; g2.fillRect(0, 0, w, h);
        for (const x of [14, 96, 178]) {
          g2.fillStyle = '#f7f7f7'; g2.fillRect(x - 5, 20, 74, 60);
          g2.fillStyle = '#2b3d4d'; g2.fillRect(x, 25, 64, 50);
          g2.fillStyle = '#ffffff';
          for (const gx of [x + 15, x + 31, x + 47]) g2.fillRect(gx, 25, 3, 50);
          g2.fillRect(x, 48, 64, 3);
        }
      }, { repeat: false }));
      const band = (lx, y, lz, len, ht = 0.35) => box(lx, y, lz, 0.22, ht, len, BLUE);
      // main block
      box(0, top, -2, 12, 7, 30, CREAM);
      box(0, top + 7, -2, 12.3, 0.25, 30.3, '#e6e0cf');
      band(fr + F * 0.1, top + 3.2, -2, 30.1);
      band(fr + F * 0.1, top + 6.6, -2, 30.2, 0.5);
      for (const z of [-16.6, -9, -1, 7, 12.6]) box(fr + F * 0.15, top, z, 0.3, 7.15, 1.0, BLUE);
      for (const [z0, z1] of [[-16, -9.6], [-8.4, -1.6], [-0.4, 6.4]]) {
        const zc = (z0 + z1) / 2, w = z1 - z0;
        b('tr-awin', G.plane, awin, false).add(M(Q, ry, fr + F * 0.03, top + 1.6, zc, w, 2.4, 1, 0, 0, faceRy), col(CREAM));
        b('tr-awin', G.plane, awin, false).add(M(Q, ry, fr + F * 0.03, top + 4.9, zc, w, 2.4, 1, 0, 0, faceRy), col(CREAM));
      }
      // control tower at the end: three floors, a balcony, the glass cab and its hat
      const tz = 17, tx = F * 2.5;
      box(tx, top, tz, 7, 10.2, 7, CREAM);
      for (const [x, z] of [[-3.4, tz - 3.4], [3.4, tz - 3.4], [-3.4, tz + 3.4], [3.4, tz + 3.4]]) box(tx + x, top, z, 0.5, 10.25, 0.5, BLUE);
      for (const y of [3.2, 6.6, 9.8]) box(tx, top + y, tz, 7.1, 0.35, 7.1, BLUE);
      for (const y of [1.6, 4.9, 8.2]) b('tr-awin', G.plane, awin, false).add(M(Q, ry, tx + F * 3.53, top + y, tz, 5.6, 2.2, 1, 0, 0, faceRy), col(CREAM));
      box(tx, top + 10.2, tz, 8.6, 0.25, 8.6, '#e9e5dc');
      for (const sd of [-1, 1]) {
        box(tx + sd * 4.2, top + 11.35, tz, 0.08, 0.08, 8.6, '#d6d6d6');
        box(tx, top + 11.35, tz + sd * 4.2, 8.6, 0.08, 0.08, '#d6d6d6');
        for (let k = -4; k <= 4; k += 1.4) { box(tx + sd * 4.2, top + 10.45, tz + k, 0.06, 0.95, 0.06, '#d6d6d6'); box(tx + k, top + 10.45, tz + sd * 4.2, 0.06, 0.95, 0.06, '#d6d6d6'); }
      }
      geo('cyl8', ILAM_GEO.cyl8, tx, top + 10.45, tz, 5.6, 0.7, 5.6, CREAM);
      geo('cyl8', ILAM_GEO.cyl8, tx, top + 11.15, tz, 5.3, 2.1, 5.3, '#2b3d4d');
      for (let k = 0; k < 8; k++) { const a = (k + 0.5) * Math.PI / 4; box(tx + Math.cos(a) * 2.6, top + 11.15, tz + Math.sin(a) * 2.6, 0.12, 2.1, 0.12, '#f2f2f2'); }
      cone(tx, top + 13.2, tz, 7.4, 1.1, 7.4, '#3b3f44');
      geo('cyl8', ILAM_GEO.cyl8, tx, top + 14.1, tz, 3.4, 0.2, 3.4, '#cfcfcf');
      for (const [x, z, h] of [[-0.8, -0.5, 3.4], [0.6, 0.4, 2.6], [0.1, -1.0, 4.2]]) cyl(tx + x, top + 14.3, tz + z, 0.07, h, 0.07, '#9a9a9a');
      // entrance porch with the airport board on top
      const ez = -10;
      box(fr + F * 1.6, top, ez, 3.2, 3.7, 9, CREAM);
      box(fr + F * 1.6, top + 3.7, ez, 3.4, 0.45, 9.2, BLUE);
      box(fr + F * 3.23, top, ez, 0.06, 2.6, 2.6, '#26323c');
      for (const z of [-1.3, 0, 1.3]) box(fr + F * 3.26, top, ez + z, 0.06, 2.6, 0.1, '#f2f2f2');
      for (const z of [-3.4, 3.4]) b('tr-awin', G.plane, awin, false).add(M(Q, ry, fr + F * 3.23, top + 1.6, ez + z, 1.8, 2.0, 1, 0, 0, faceRy), col(CREAM));
      const board = texMat('tr-apboard', () => canvasTex(1024, 256, (g2, w, h) => {
        g2.fillStyle = '#1f5fbf'; g2.fillRect(0, 0, w, h);
        g2.strokeStyle = '#ffffff'; g2.lineWidth = 8; g2.strokeRect(10, 10, w - 20, h - 20);
        g2.fillStyle = '#ffffff'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
        g2.font = '700 92px "Nirmala UI", "Noto Sans Devanagari", "Mangal", sans-serif';
        g2.fillText('भरतपुर विमानस्थल', w / 2, h * 0.34);
        g2.font = '900 78px Arial, sans-serif';
        g2.fillText('BHARATPUR AIRPORT', w / 2, h * 0.75);
      }, { repeat: false }));
      box(fr + F * 1.4, top + 4.15, ez, 0.2, 2.1, 8.4, '#d8d8d8');
      b('tr-apboard', G.plane, board, false).add(M(Q, ry, fr + F * 1.52, top + 5.2, ez, 8, 2.0, 1, 0, 0, faceRy));
      // stone-paved forecourt, bollards, low wall and fence, shrubs, lamps
      const fc = span(fr + F * 7.5, -2, 9, 44);
      const pave = texMat('tr-flag', () => { const t = canvasTex(128, 128, (g2, w, h) => {
        g2.fillStyle = '#8a8781'; g2.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? -12 : 0; x < w; x += 24) {
          const v = 120 + ((x * 7 + y * 13) % 40); g2.fillStyle = `rgb(${v},${v - 3},${v - 8})`; g2.fillRect(x + 1, y + 1, 22, 14);
        }
      }); t.repeat.set(9, 44 / 4); return t; });
      box(fr + F * 7.5, fc.lo - 0.4, -2, 9, fc.hi - fc.lo + 0.4, 44, '#7d7a74');
      b('tr-flag', G.plane, pave, false).add(M(Q, ry, fr + F * 7.5, fc.hi + 0.02, -2, 9, 44, 1, -PI2));
      const fy = fc.hi + 0.02;
      for (let z = -22; z <= 18; z += 5) {
        box(fr + F * 11.6, fy, z, 0.6, 0.35, 0.6, '#1e1e1e');
        box(fr + F * 11.6, fy + 0.35, z, 0.5, 0.55, 0.5, '#f2c12e');
      }
      for (const [z0, z1] of [[-23, -14], [-6, 19]]) {
        const zc = (z0 + z1) / 2, len = z1 - z0;
        box(fr + F * 4.0, fy, zc, 0.35, 0.5, len, '#f4f4f4');
        for (let z = z0; z <= z1; z += 2.5) box(fr + F * 4.0, fy + 0.5, z, 0.06, 1.0, 0.06, '#b9bec3');
        box(fr + F * 4.0, fy + 1.45, zc, 0.06, 0.06, len, '#b9bec3');
        for (let z = z0 + 1; z < z1; z += 2.2) sph(fr + F * 3.2, fy + 0.35, z, 1.1, 0.9, 1.1, (z * 3 | 0) % 3 ? '#3f7d34' : '#d9577a');
      }
      sign('arrival', 'WAY TO ARRIVAL', { w: 512, h: 160, bg: '#ffffff', fg: '#1f3f8f', size: 70, border: '#1f3f8f' }, fr + F * 4.15, fy + 1.2, -18.5, 2.2, 0.8, faceRy);
      for (const z of [-24, 21]) {
        cyl(fr + F * 12.4, fy, z, 0.18, 7, 0.18, '#9aa0a6');
        boxC(fr + F * 12.4, fy + 7.2, z, 1.2, 0.06, 0.8, '#1d2f52', 0, F * 0.3);
        boxC(fr + F * 11.6, fy + 6.6, z, 1.6, 0.12, 0.25, '#9aa0a6');
      }
      // apron
      const EARTH = '#86a04f';
      const ax = out * 20, ap = span(ax, 0, 26, 72);
      box(ax, ap.lo - 0.4, 0, 27, ap.hi - ap.lo + 0.4, 73, EARTH);
      box(ax, ap.hi - 0.02, 0, 26, 0.07, 72, '#b9b5ad');
      const ay = ap.hi + 0.05;
      // the runway: straight, 30 m wide, 360 m long, in 24 m tiles that each sit on graded ground
      const rx = out * 50, RL = 24;
      for (let k = -7; k <= 7; k++) {
        const z = k * RL, { lo, hi } = span(rx, z, 40, RL), y = hi + 0.05;
        box(rx, lo - 0.4, z, 40, hi - lo + 0.4, RL + 0.05, EARTH);
        box(rx, hi - 0.02, z, 30, 0.07, RL + 0.05, '#4b4c4f');
        box(rx, y, z, 0.9, 0.02, 12, '#f2f2f2');
        for (const sd of [-1, 1]) box(rx + sd * 14, y, z, 0.6, 0.02, RL, '#f2f2f2');
        if (Math.abs(k) === 7) for (let x = -12; x <= 12; x += 3) if (Math.abs(x) > 1) box(rx + x, y, z, 1.6, 0.02, 10, '#f2f2f2');
        for (const sd of [-1, 1]) cyl(rx + sd * 16, y - 0.05, z, 0.25, 0.45, 0.25, '#f6c623');
      }
      // taxiway from the apron to the runway
      const tw = span(out * 34.5, 24, 6, 12);
      box(out * 34.5, tw.lo - 0.4, 24, 6, tw.hi - tw.lo + 0.4, 12, EARTH);
      box(out * 34.5, tw.hi - 0.02, 24, 6, 0.07, 12, '#55575a');
      for (let z = -30; z <= 30; z += 6) box(ax + out * 2, ay, z, 0.25, 0.02, 3, '#f6c623');
      // twin turboprop, high wing and T-tail, nose along -z
      const px = ax + out * 2, pz = -10, cy = ay + 2.3, W = '#f4f4f4';
      cyl(px, cy, pz + 10, 2.6, 20, 2.6, W, -PI2);
      cone(px, cy, pz - 10, 2.6, 2.4, 2.6, W, -PI2);
      cone(px, cy, pz + 10, 2.6, 5.5, 2.6, W, PI2);
      for (const sd of [-1, 1]) {
        box(px + sd * 1.31, cy - 0.35, pz, 0.04, 0.32, 19, '#1f5fd1');
        box(px + sd * 1.31, cy + 0.2, pz - 1, 0.03, 0.28, 15, '#26323c');
        box(px + sd * 0.9, cy + 0.35, pz - 10.6, 0.3, 0.35, 0.9, '#26323c', -0.5);
        cyl(px + sd * 4.2, cy + 1.0, pz + 1.5, 1.15, 4.5, 1.15, W, -PI2);
        cyl(px + sd * 4.2, cy + 1.0, pz - 3.05, 3.8, 0.06, 3.8, '#3a3a3a', -PI2);
        box(px + sd * 1.4, ay, pz + 1, 0.45, 1.2, 1.3, '#333333');
      }
      box(px, cy + 1.15, pz - 1, 25, 0.35, 2.6, W);
      box(px, cy + 0.9, pz + 11.5, 0.3, 4.4, 3.2, W);
      box(px, cy + 1.6, pz + 11.6, 0.34, 1.2, 2.4, '#1f5fd1');
      box(px, cy + 5.2, pz + 12.2, 8, 0.25, 2, W);
      box(px, ay, pz - 8.5, 0.3, 1.1, 0.5, '#333333');
      // windsock by the apron
      const wx = ax + out * 11, wz = 30, wy = gy(wx, wz);
      cyl(wx, wy - 0.3, wz, 0.12, 5.6, 0.12, '#d0d0d0');
      cone(wx, wy + 5.0, wz + 0.1, 0.8, 2.4, 0.8, '#ff7a1a', 1.35);
      return true;
    }
    case 'afence': {
      // airport perimeter: chain-link on steel posts with barbed wire on top
      const mat = texMat('tr-chain', () => canvasTex(64, 64, (g2, w, h) => {
        g2.clearRect(0, 0, w, h); g2.strokeStyle = '#9aa0a6'; g2.lineWidth = 2;
        for (let k = -64; k < 64; k += 8) { g2.beginPath(); g2.moveTo(k, 0); g2.lineTo(k + 64, 64); g2.stroke(); g2.beginPath(); g2.moveTo(k + 64, 0); g2.lineTo(k, 64); g2.stroke(); }
      }));
      mat.transparent = true; mat.alphaTest = 0.4; mat.side = THREE.DoubleSide;
      if (mat.map) mat.map.repeat.set(8, 1.5);
      const y = gy(0, 0);
      for (let z = -6; z <= 6; z += 3) box(0, gy(0, z) - 0.4, z, 0.08, 2.8, 0.08, '#6f7479');
      boxC(0, y + 2.3, 0, 0.05, 0.05, 12, '#6f7479');
      boxC(0, y + 2.55, 0, 0.03, 0.03, 12, '#4a4a4a');
      b('tr-chain', G.plane, mat, false).add(M(Q, ry, 0, y + 1.15, 0, 12, 2.3, 1, 0, 0, Math.PI / 2));
      return true;
    }
    case 'asign': {
      const y = gy(0, 0);
      for (const z of [-2.2, 2.2]) box(0, y - 0.3, z, 0.14, 3.2, 0.14, '#555555');
      sign('asign', 'BHARATPUR AIRPORT  <', { w: 1024, h: 128, bg: '#1f5fd1', fg: '#ffffff', size: 76 }, 0, y + 2.3, 0, 5.6, 0.75, 0);
      return true;
    }
    case 'sandbars': {
      // pale sandbars out in the river, both sides of the bridge
      let k = 0;
      for (const sd of [-1, 1]) for (let j = 0; j < 4; j++) {
        const half = (s.span || 100) * 0.4, x = sd * (40 + j * 55 + r * 30), z = (((j * 37 + k * 11) % 50) / 50 - 0.5) * 2 * half;
        geo('cyl9', ILAM_GEO.cyl9, x, api.waterY - 0.3, z, 26 + j * 9, 0.42, 9 + (j % 2) * 7, '#d8ccb0', j * 0.7);
        k++;
      }
      return true;
    }
  }
  return false;
}

// Rhinos that walk along the verge, turn round at the end of their beat, and
// never step onto the road. Each is a small group with swinging legs.
export function makeRhinos(herds, R) {
  const G = rhinoGeo(), mat = new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true });
  const mesh = (g, x, y, z) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; };
  return herds.map(h => {
    // Real greater one-horned rhinos: 1.5-1.9 m at the shoulder, 3.1-3.8 m nose
    // to rump. At k = 1 the model is 1.86 m / 3.9 m, so k 0.82-0.97 keeps each
    // one a little shorter than a 3.9 m hatchback but taller than its roof.
    const g = new THREE.Group(), k = 0.82 + R() * 0.15;
    const inner = new THREE.Group(); inner.scale.setScalar(k); g.add(inner);
    const body = mesh(G.body, 0, 0, 0); inner.add(body);
    const head = mesh(G.head, ...G.headAt); head.rotation.x = G.headTilt; inner.add(head);
    const legs = G.legs.map(([x, y, z]) => { const m = mesh(G.leg, x, y, z); inner.add(m); return m; });
    return { g, body, head, legs, k, home: h.home, side: h.side, lane: h.lane, range: h.range, pos: (R() - 0.5) * h.range, dir: R() < 0.5 ? -1 : 1, phase: R() * 6, pause: 0, graze: R() * 6 };
  });
}
// Advance one rhino. `at(d, off)` gives {x, y, z, h} on the ground; positions are in metres along the road.
export function stepRhino(rh, dt, at, SEG, MZ) {
  const G = rhinoGeo();
  if (rh.pause > 0) rh.pause -= dt;
  else {
    rh.pos += rh.dir * 0.8 * dt;
    if (Math.abs(rh.pos) > rh.range) { rh.pos = Math.sign(rh.pos) * rh.range; rh.dir = -rh.dir; rh.pause = 2 + Math.random() * 3; }
    rh.phase += dt * 3.0;
  }
  const d = rh.home * SEG + rh.pos / MZ, p = at(d, rh.side * rh.lane);
  rh.g.position.set(p.x, p.y - 0.03, p.z);
  // head along the walking direction (the model's head is towards -z)
  rh.g.rotation.y = -p.h + (rh.dir > 0 ? 0 : Math.PI);
  const walking = rh.pause <= 0, sw = walking ? Math.sin(rh.phase) : 0;
  // diagonal pairs swing together, the body rolls and dips a little with each step
  rh.legs.forEach((l, i) => { l.rotation.x = (i === 0 || i === 3 ? sw : -sw) * 0.32; });
  rh.body.rotation.z = sw * 0.025;
  rh.body.position.y = walking ? -Math.abs(Math.cos(rh.phase)) * 0.03 : 0;
  // head nods as it walks, drops to graze while it stands
  rh.graze += dt;
  rh.head.rotation.x = G.headTilt + (walking ? Math.sin(rh.phase * 2) * 0.05 : -0.35 + Math.sin(rh.graze * 1.7) * 0.08);
  rh.head.rotation.y = walking ? 0 : Math.sin(rh.graze * 0.6) * 0.25;
}

// Chital herds at the forest edge. Each deer grazes, lifts its head to look
// round, ambles a few steps, and bolts deeper into the trees when a bike comes
// close, then drifts back once the road is quiet. Positions are metres along
// the road from the herd's home and metres out from the herd's lane.
export function makeDeer(herds, R) {
  const G = deerGeo(), mat = new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true });
  const mesh = (g, x, y, z) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = true; return m; };
  const out = [];
  for (const h of herds) {
    for (let k = 0; k < h.size; k++) {
      const stag = k === 0 || (k === 3 && R() < 0.5), fawn = !stag && k > 2 && R() < 0.35;
      const sc = stag ? 1.06 + R() * 0.06 : fawn ? 0.62 + R() * 0.1 : 0.9 + R() * 0.07;
      const g = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(sc); g.add(inner);
      const body = mesh(G.body, 0, 0, 0); inner.add(body);
      const neck = new THREE.Group(); neck.position.set(...G.neckAt); inner.add(neck);
      neck.add(mesh(G.neck, 0, 0, 0));
      const head = new THREE.Group(); head.position.set(...G.headAt); neck.add(head);
      head.add(mesh(stag ? G.headStag : G.head, 0, 0, 0));
      const legs = G.legs.map(([x, y, z]) => { const m = mesh(G.leg, x, y, z); inner.add(m); return m; });
      out.push({
        g, inner, body, neck, head, legs, herd: h, home: h.home, side: h.side, lane: h.lane,
        z: (R() - 0.5) * 16, x: R() * 3.5, hx: 0, yaw: R() * 6.28, phase: R() * 6,
        mode: 'graze', t: R() * 5, look: 0, sc,
      });
    }
  }
  return out;
}
const lerpA = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
// Advance one deer. `at(d, off)` gives {x, y, z, h} on the ground; pd is the player's distance along the road.
export function stepDeer(dr, dt, at, SEG, MZ, MX, pd) {
  const near = Math.abs((dr.home * SEG + dr.z / MZ - pd) * MZ) < 30;
  let vz = 0, vx = 0, speed = 0;
  dr.t -= dt;
  if (near && dr.mode !== 'flee' && dr.x < 6) { dr.mode = 'flee'; dr.t = 1.6 + Math.random() * 0.8; dr.fz = (Math.random() - 0.5) * 1.2; }
  if (dr.mode === 'flee') {
    // bound away from the road, a little along it
    vx = 6.5; vz = dr.fz * 3; speed = 6.5;
    if (dr.t <= 0 || dr.x > 9) { dr.mode = 'look'; dr.t = 3 + Math.random() * 3; }
  } else if (dr.mode === 'walk') {
    // amble towards a spot near home, slowly back towards the verge
    const tx = dr.tx - dr.x, tz = dr.tz - dr.z, dd = Math.hypot(tx, tz);
    if (dd < 0.2 || dr.t <= 0) { dr.mode = 'graze'; dr.t = 3 + Math.random() * 6; }
    else { vx = tx / dd * 0.7; vz = tz / dd * 0.7; speed = 0.7; }
  } else if (dr.t <= 0) {
    if (dr.mode === 'graze' && Math.random() < 0.35) { dr.mode = 'look'; dr.t = 1.5 + Math.random() * 2; }
    else if (!near) { dr.mode = 'walk'; dr.t = 8; dr.tx = Math.max(0, Math.min(3.5, dr.x * 0.6 + (Math.random() - 0.5) * 2)); dr.tz = Math.max(-9, Math.min(9, dr.z + (Math.random() - 0.5) * 5)); }
    else { dr.mode = 'graze'; dr.t = 2 + Math.random() * 4; }
  }
  dr.x = Math.max(0, Math.min(9.5, dr.x + vx * dt));
  dr.z += vz * dt;
  const off = dr.side * (dr.lane + dr.x / MX), d = dr.home * SEG + dr.z / MZ, p = at(d, off);
  dr.g.position.set(p.x, p.y - 0.02, p.z);
  // face the way it is moving: forward along the road is yaw 0, out from the road is -side * PI/2
  if (speed > 0) dr.yaw = lerpA(dr.yaw, Math.atan2(-vx * dr.side, vz), Math.min(1, dt * (speed > 2 ? 8 : 3)));
  dr.g.rotation.y = -p.h + dr.yaw;
  const run = speed > 2;
  dr.phase += dt * (run ? 13 : speed > 0 ? 5 : 0);
  const sw = Math.sin(dr.phase);
  if (run) {
    // bounding: front legs together, hind legs together, body pitches and lifts
    dr.legs.forEach((l, i) => { l.rotation.x = (i < 2 ? -sw : sw) * 0.75; });
    dr.inner.rotation.x = sw * 0.12;
    dr.inner.position.y = Math.max(0, Math.cos(dr.phase)) * 0.22;
  } else {
    dr.legs.forEach((l, i) => { l.rotation.x = speed > 0 ? (i === 0 || i === 3 ? sw : -sw) * 0.35 : 0; });
    dr.inner.rotation.x = 0; dr.inner.position.y = 0;
  }
  // neck down to graze, up to look or run; the head turns to watch the road
  const graze = dr.mode === 'graze';
  dr.look += dt;
  dr.neck.rotation.x = lerpA(dr.neck.rotation.x, graze ? -1.55 : run ? -0.2 : 0, Math.min(1, dt * 3));
  dr.head.rotation.x = lerpA(dr.head.rotation.x, graze ? 0.5 + Math.sin(dr.look * 2.3) * 0.08 : 0, Math.min(1, dt * 3));
  dr.neck.rotation.y = lerpA(dr.neck.rotation.y, dr.mode === 'look' ? Math.sin(dr.look * 0.7) * 0.6 : 0, Math.min(1, dt * 2));
}
