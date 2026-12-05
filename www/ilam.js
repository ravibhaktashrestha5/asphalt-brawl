// Ilam (Kanyam Tea Hills) scenery: tea rows that follow the ground, Ilam
// houses, dhupi and shade trees, and the landmarks on the way to Ilam Bazaar.
// Every piece here is seated on the ground under its own footprint: buildings
// get a stone base from the lowest ground up to a level floor, trees and posts
// sink into the lowest ground around them, so nothing hangs over a slope.
import * as THREE from './vendor/three.module.min.js';

// gable end wall: triangle with its ridge along z
const triShape = new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, 1)]);
export const ILAM_GEO = {
  prism: new THREE.ExtrudeGeometry(triShape, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5),
  cyl9: new THREE.CylinderGeometry(0.5, 0.5, 1, 9).translate(0, 0.5, 0),   // Mai Pokhari, the nine-cornered lake
  cyl8: new THREE.CylinderGeometry(0.5, 0.5, 1, 8).translate(0, 0.5, 0),
  cone8: new THREE.ConeGeometry(0.5, 1, 8).translate(0, 0.5, 0),
};

// Footprints in metres [along the road, across], used to seat each piece and
// to keep the tea rows out from under it.
export const ILAM_FOOT = {
  ilamhouse: [10, 10], dhupi: [3, 3], shade: [4, 4], stalls: [25, 7], kanyam: [25, 11],
  antu: [24, 24], pokhari: [30, 26], factory: [33, 14], gatepost: [2, 2],
};
export const ILAM_SPR = {
  ilamhouse: { col: 0.6, min: 1.95, len: 11 }, dhupi: { col: 0.07, min: 1.45, len: 4 }, shade: { col: 0.05, min: 1.4, len: 5 },
  stalls: { col: 0.5 }, kanyam: { col: 0.8 }, antu: { col: 1.1 }, pokhari: { col: 1.3 }, factory: { col: 1.0 },
  gate: { col: 0 }, gatepost: { col: 0.08 },
};

const SHOPS = ['KIRANA PASAL', 'ILAM CHIYA GHAR', 'MOMO HOUSE', 'HOTEL KANCHAN', 'TEA SHOP', 'DOKO STORE', 'CHURPI PASAL', 'FANCY STORE', 'MEDICAL HALL', 'SUKUTI SEKUWA'];
const ROOF = ['#8e959b', '#a3442e', '#2f6e5c', '#3d5f8e', '#9a9fa3', '#7c2f25'];
const STAY = ['#f2d6a2', '#cfe3c6', '#f0c9c0', '#d6e2ef', '#f4ead2'];
const TARP = ['#c0392b', '#2a6fd6', '#e67e22', '#27ae60', '#8e44ad', '#d6262b'];

// Where the Kanyam viewpoint goes: the flattest stretch of road near a fifth of the way along.
export function ilamKanyamAt(segs, N) {
  const c = Math.floor(N * 0.2), h = 12;
  let best = c, bd = Infinity;
  for (let i = c - 220; i <= c + 220; i += 2) {
    if (i - h < 30 || i + h >= N - 1) continue;
    const dy = Math.abs(segs[i + h].y1 - segs[i - h].y1) + Math.abs(i - c) * 0.02;
    if (dy < bd) { bd = dy; best = i; }
  }
  return best;
}
// The road runs at the viewpoint and bends hard left in front of it, so the
// KANYAM letters face the rider coming up: [first, last, curve at the middle].
export function ilamCurves(k) { return [[k - 150, k - 56, 0], [k - 55, k + 5, -4.5]]; }

// Lay out the landmarks along the Kanyam road. Clears whatever the random
// pass put in their way and returns the stretch that is Ilam Bazaar.
export function placeIlamLandmarks(segs, N, finishI, R) {
  const keep = s => s.type === 'milestone' || s.type === 'banner';
  const clear = (i0, i1, side) => {
    for (let i = Math.max(0, i0); i <= Math.min(N - 1, i1); i++)
      segs[i].sprites = segs[i].sprites.filter(s => keep(s) || (side && Math.sign(s.off) !== side));
  };
  // the flattest stretch of road near a spot, so big level floors need little wall under them
  const at = (f, h = 12) => {
    const c = Math.floor(N * f);
    let best = c, bd = Infinity;
    for (let i = c - 220; i <= c + 220; i += 2) {
      if (i - h < 30 || i + h >= N - 1) continue;
      const dy = Math.abs(segs[i + h].y1 - segs[i - h].y1) + Math.abs(i - c) * 0.02;
      if (dy < bd) { bd = dy; best = i; }
    }
    return best;
  };
  // Kanyam viewpoint: the gold KANYAM letters on a railed deck, tea stalls across the road
  const k = segs.kanyamI ?? at(0.2, 12);
  clear(k - 24, k + 18, 0);
  segs[k].sprites.push({ type: 'kanyam', off: 3.0, r: R() });
  segs[k].sprites.push({ type: 'stalls', off: -2.3, r: R() });
  // the tea factory
  const f = at(0.4, 14);
  clear(f - 17, f + 17, -1);
  segs[f].sprites.push({ type: 'factory', off: -3.0, r: R() });
  // Shree Antu: the striped watchtower on its round platform among the dhupi
  const a = at(0.56, 10);
  clear(a - 15, a + 15, 1);
  segs[a].sprites.push({ type: 'antu', off: 3.2, r: R() });
  // Mai Pokhari: the nine-cornered lake with its little temple
  const p = at(0.7, 14);
  clear(p - 17, p + 17, -1);
  segs[p].sprites.push({ type: 'pokhari', off: -3.1, r: R() });
  // Ilam Bazaar: welcome gate, then houses and shops tight on both sides past the finish
  const g = at(0.85), b1 = Math.min(N - 12, finishI + 70);
  clear(g - 6, b1, 0);
  segs[g].sprites.push({ type: 'gate', off: 0 });
  for (const sd of [-1, 1]) segs[g].sprites.push({ type: 'gatepost', off: sd * 1.38 });
  for (const sd of [-1, 1]) {
    for (let i = g + 10 + (sd > 0 ? 4 : 0); i < b1; i += 9) {
      if (Math.abs(i - finishI) < 5) continue;
      segs[i].sprites.push({ type: 'ilamhouse', off: sd * (2.02 + R() * 0.12), r: R(), shop: R() < 0.7, name: SHOPS[(R() * SHOPS.length) | 0] });
      if (R() < 0.75) segs[i + 4].sprites.push({ type: 'ilamhouse', off: sd * (3.5 + R() * 0.4), r: R() });
    }
  }
  return [g + 6, b1];
}

// The tea rows beside the road: rounded hedges in rows parallel to the road,
// so they run along the contour of the ridge. Each ring sits on the ground at
// its own spot. Built per chunk so far chunks can be hidden.
export function teaHedges({ N, cx, cz, hd, groundAt, MX, RW, blocked, CHUNK, mat, add }) {
  const rows = [];
  for (let w = RW + 2.6; w < RW + 25; w += 2.7) rows.push(w);
  const STEP = 2, HW = 0.78, HH = 0.95;
  const prof = [[-HW, -0.2], [-HW * 0.55, HH * 0.85], [0, HH], [HW * 0.55, HH * 0.85], [HW, -0.2]];
  const K = prof.length;
  let seed = 9;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let c0 = 0; c0 < N; c0 += CHUNK) {
    const pos = [], colr = [], uvs = [], idx = [];
    for (const side of [-1, 1]) for (const w of rows) {
      let prev = -1;
      for (let i = c0; i <= Math.min(N, c0 + CHUNK); i += STEP) {
        if (i < 22 || blocked(i, side, w)) { prev = -1; continue; }
        const h = hd[i], c = Math.cos(h), s = Math.sin(h);
        const base = pos.length / 3, tone = 0.88 + rnd() * 0.24, hk = 0.78 + rnd() * 0.3;
        prof.forEach(([a, y], k) => {
          const ww = w + a, gy = groundAt(i, side * ww / MX);
          pos.push(cx[i] + c * ww * side, gy + (y > 0 ? y * hk : y), cz[i] + s * ww * side);
          const top = y > 0.5;
          colr.push((top ? 1 : 0.72) * tone, (top ? 1 : 0.78) * tone, (top ? 1 : 0.7) * tone);
          uvs.push(i * 1.2 / 1.5, k / (K - 1));
        });
        if (prev >= 0) for (let k = 0; k < K - 1; k++) {
          const a0 = prev + k, b0 = base + k;
          idx.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1);
        }
        prev = base;
      }
    }
    if (!idx.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.castShadow = false; m.receiveShadow = true;
    add(m, Math.floor(c0 / CHUNK));
  }
}

// Leaves of one tea bush per repeat along the row, darker in the gap between bushes.
export function teaBushDraw(g, w, h, R0) {
  g.fillStyle = '#3d7f34'; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 900; k++) {
    const x = R0() * w, y = R0() * h, edge = Math.min(x, w - x) / (w / 2);
    g.fillStyle = edge < 0.25 && R0() < 0.7 ? '#1f4a1f' : ['#4f9a3e', '#2f6c2a', '#5daa48', '#376f2e', '#6cb853'][(R0() * 5) | 0];
    g.beginPath(); g.ellipse(x, y, 3 + R0() * 4, 2 + R0() * 3, R0() * 3, 0, Math.PI * 2); g.fill();
  }
  const gr = g.createLinearGradient(0, 0, w, 0);
  gr.addColorStop(0, 'rgba(15,35,15,0.55)'); gr.addColorStop(0.12, 'rgba(15,35,15,0)'); gr.addColorStop(0.88, 'rgba(15,35,15,0)'); gr.addColorStop(1, 'rgba(15,35,15,0.55)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
}

// Ground texture for the tea slopes: one hedge row per repeat across, so the
// rows on the embankment line up with the 3D rows on the shoulder.
export function teaRowsDraw(g, w, h, R0) {
  g.fillStyle = '#5b4630'; g.fillRect(0, 0, w, h);
  for (let y = -10; y < h + 10; y += 7) {
    g.fillStyle = R0() < 0.5 ? '#2f6e2e' : '#3a7f35';
    g.beginPath(); g.ellipse(w / 2 + (R0() - 0.5) * 6, y, w * 0.36, 11, 0, 0, Math.PI * 2); g.fill();
  }
  for (let k = 0; k < 160; k++) { g.fillStyle = R0() < 0.5 ? '#78bf5c' : '#5aa046'; g.fillRect(w * 0.2 + R0() * w * 0.6, R0() * h, 3, 3); }
}

// Build one Ilam piece. `api` carries the batching and ground helpers from game.js.
// Shared helpers for one roadside piece: placement in the piece's own frame
// (lx across, away from the road on its side; lz back along the road) and
// ground-seated building blocks.
export function makeKit(s, d, P, ry, api) {
  const { b, M, G, col, tint, texMat, textTex, groundUnder, surfaceAt, MX, MZ, ROAD_W } = api;
  const off = s.off, dir = Math.sign(off) || 1, r = s.r === undefined ? 0.5 : s.r;
  const Q = { x: P.x, y: 0, z: P.z };
  // ground under a local point: lx across (away from the road when > 0 on the right), lz back along the road
  // Near the road the ground model is exact; out on the embankment use the
  // drawn triangles, which fold on the inside of tight bends.
  const cr = Math.cos(ry), sr = Math.sin(ry), i0 = Math.round(d / 200);
  const gy = (lx, lz) => Math.abs(off * MX + lx) <= ROAD_W + 25 ? groundUnder(d - lz / MZ, off + lx / MX)
    : surfaceAt(Q.x + lx * cr + lz * sr, Q.z - lx * sr + lz * cr, i0);
  const box = (lx, y, lz, sx, sy, sz, c, rx = 0, rz = 0, ry2 = 0) => b('il-box', G.box, tint).add(M(Q, ry, lx, y, lz, sx, sy, sz, rx, rz, ry2), col(c));
  const boxC = (lx, y, lz, sx, sy, sz, c, rx = 0, rz = 0, ry2 = 0) => b('il-boxC', G.boxC, tint).add(M(Q, ry, lx, y, lz, sx, sy, sz, rx, rz, ry2), col(c));
  const cyl = (lx, y, lz, sx, sy, sz, c, rx = 0, rz = 0) => b('il-cyl', G.cyl, tint).add(M(Q, ry, lx, y, lz, sx, sy, sz, rx, rz), col(c));
  const geo = (k, g, lx, y, lz, sx, sy, sz, c, ry2 = 0) => b('il-' + k, g, tint).add(M(Q, ry, lx, y, lz, sx, sy, sz, 0, 0, ry2), col(c));
  const sign = (key, text, opts, lx, y, lz, w, h, ry2) => b('il-t' + key, G.plane, texMat('il-t' + key, () => textTex('il' + key, text, opts)), false).add(M(Q, ry, lx, y, lz, w, h, 1, 0, 0, ry2));
  // lowest and highest ground under a rectangle
  const span = (lx, lz, w, dp) => {
    let lo = Infinity, hi = -Infinity;
    for (const a of [-0.5, -0.25, 0, 0.25, 0.5]) for (const c of [-0.5, 0, 0.5]) {
      const g = gy(lx + a * w, lz + c * dp);
      if (g < lo) lo = g;
      if (g > hi) hi = g;
    }
    return { lo, hi };
  };
  // stone base from below the lowest ground to a level floor just above the highest
  const plinth = (lx, lz, w, dp, lift = 0.3, c = '#8a8276') => {
    const { lo, hi } = span(lx, lz, w, dp), top = hi + lift;
    b('il-box', G.box, tint).add(M(Q, ry, lx, lo - 0.8, lz, w, top - lo + 0.8, dp), col(c));
    return top;
  };
  const sunk = (lx, lz, rad) => span(lx, lz, rad * 2, rad * 2).lo - 0.25;
  // the side of a building that faces the road
  const F = -dir, faceRy = F > 0 ? Math.PI / 2 : -Math.PI / 2;
  return { off, dir, r, Q, gy, box, boxC, cyl, geo, sign, span, plinth, sunk, F, faceRy };
}

export function ilamPiece(s, d, P, ry, api) {
  const { b, M, G, col, tint, texMat, canvasTex, waterMat } = api;
  const { off, dir, r, Q, gy, box, boxC, cyl, geo, sign, span, plinth, sunk, F, faceRy } = makeKit(s, d, P, ry, api);

  const dhupi = (lx, lz, k) => {
    const y = sunk(lx, lz, 1.2 * k);
    cyl(lx, y, lz, 0.45 * k, 3.2 * k, 0.45 * k, '#4a3424');
    const cs = ['#1b4631', '#205036', '#245a3c', '#2a6542'];
    for (let i = 0; i < 4; i++) geo('cone8', ILAM_GEO.cone8, lx, y + (1.8 + i * 2.5) * k, lz, (3.1 - i * 0.62) * k, 4.4 * k, (3.1 - i * 0.62) * k, cs[i]);
  };
  const shade = (lx, lz, k) => {
    const y = sunk(lx, lz, 0.6);
    const lean = (r - 0.5) * 0.12;
    cyl(lx, y, lz, 0.32 * k, 7.5 * k, 0.32 * k, '#6b5a48', lean, lean * 0.5);
    const ty = y + 7.3 * k, tx = lx + Math.sin(lean * 0.5) * -7 * k;
    b('il-sph', G.sph, tint).add(M(Q, ry, tx, ty, lz, 6 * k, 1.5 * k, 6 * k), col('#5f9b40'));
    b('il-sph', G.sph, tint).add(M(Q, ry, tx + 1.6 * k, ty + 0.6 * k, lz + 1.2 * k, 4 * k, 1.2 * k, 4 * k), col('#6dab4a'));
    b('il-sph', G.sph, tint).add(M(Q, ry, tx - 1.8 * k, ty + 0.3 * k, lz - 1.1 * k, 3.6 * k, 1.1 * k, 3.6 * k), col('#548d39'));
  };
  // tin gable roof: wall triangle plus two corrugated plates and a ridge cap
  const roof = (lx, top, lz, W, Lg, gh, wallC, roofC) => {
    geo('prism', ILAM_GEO.prism, lx, top, lz, W, gh, Lg, wallC);
    const th = Math.atan2(gh, W / 2), pw = (W / 2 + 0.75) / Math.cos(th);
    for (const sd of [-1, 1]) {
      const cxl = lx + sd * (pw / 2) * Math.cos(th), cy = top + gh - (pw / 2) * Math.sin(th) + 0.09;
      boxC(cxl, cy, lz, pw, 0.1, Lg + 1.3, roofC, 0, -sd * th);
    }
    boxC(lx, top + gh + 0.1, lz, 0.35, 0.14, Lg + 1.3, roofC);
  };
  const windows = (lx, y, zs, w, h, frame, pane) => {
    for (const z of zs) {
      box(lx, y - 0.08, z, 0.1, h + 0.16, w + 0.16, frame);
      box(lx + F * 0.03, y, z, 0.1, h, w, pane);
    }
  };
  const railing = (lx, y, lz, len, c) => {
    for (let z = -len / 2; z <= len / 2 + 0.01; z += 0.9) box(lx, y, lz + z, 0.08, 0.9, 0.08, c);
    box(lx, y + 0.86, lz, 0.1, 0.08, len, c);
    box(lx, y + 0.45, lz, 0.06, 0.06, len, c);
  };

  switch (s.type) {
    case 'dhupi': dhupi(0, 0, 0.8 + r * 0.5); return true;
    case 'shade': shade(0, 0, 0.85 + r * 0.35); return true;

    case 'ilamhouse': {
      const W = 6.2, Lg = 8;
      const base = plinth(0, 0, W + 0.8, Lg + 0.8);
      const v = s.shop ? 'shop' : r < 0.3 ? 'blue' : r < 0.68 ? 'trad' : 'stay';
      const roofC = ROOF[(r * 97 | 0) % ROOF.length];
      const fx = F * (W / 2);   // front wall, towards the road
      let top, wallC;
      if (v === 'trad') {
        // white mud walls on a red-ochre skirt, a dark wooden upper floor and balcony
        box(0, base, 0, W, 2.7, Lg, '#efe8d8');
        box(0, base, 0, W + 0.06, 0.9, Lg + 0.06, '#a5513a');
        box(fx + F * 0.03, base, 0, 0.08, 2.0, 1.0, '#3a2516');
        windows(fx, base + 1.0, [-2.6, 2.6], 1.0, 0.9, '#3b2a1c', '#211a14');
        box(0, base + 2.7, 0, W + 0.5, 2.3, Lg + 0.3, '#5e3d26');
        const bx = fx + F * 0.25;
        box(bx + F * 0.6, base + 2.62, 0, 1.2, 0.14, Lg + 0.3, '#4a2f1d');
        railing(bx + F * 1.15, base + 2.76, 0, Lg + 0.2, '#3a2516');
        windows(bx + F * 0.01, base + 3.35, [-2.7, 0, 2.7], 1.1, 1.0, '#e8e0cc', '#1d1a17');
        top = base + 5.0; wallC = '#5e3d26';
        // carved wooden fringe under the eaves
        for (let z = -Lg / 2; z <= Lg / 2; z += 0.55) box(bx + F * 0.05, top - 0.32, z, 0.12, 0.3, 0.22, '#3a2516');
      } else if (v === 'blue') {
        // painted plank house, two floors, white trim
        box(0, base, 0, W, 5, Lg, '#4f86c6');
        box(0, base + 2.5, 0, W + 0.08, 0.18, Lg + 0.08, '#f2f2f2');
        box(fx + F * 0.03, base, 1.6, 0.08, 2.0, 1.0, '#2c4f7a');
        windows(fx, base + 1.0, [-2.2], 1.1, 1.0, '#f2f2f2', '#1d2a35');
        windows(fx, base + 3.3, [-2.6, 0, 2.6], 1.1, 1.0, '#f2f2f2', '#1d2a35');
        box(fx + F * 0.6, base + 2.6, 0, 1.2, 0.14, Lg, '#e9e9e9');
        railing(fx + F * 1.15, base + 2.74, 0, Lg - 0.2, '#f2f2f2');
        top = base + 5.0; wallC = '#4f86c6';
      } else {
        // concrete homestay or bazaar shop: pastel, floor slabs and balconies
        const floors = v === 'shop' ? 2 + (r * 10 | 0) % 2 : 2 + (r * 7 | 0) % 2, fh = 2.9;
        const c = STAY[(r * 13 | 0) % STAY.length];
        box(0, base, 0, W, floors * fh, Lg, c);
        for (let k = 1; k < floors; k++) {
          box(fx + F * 0.55, base + k * fh - 0.15, 0, 1.1, 0.16, Lg + 0.2, '#e6e2da');
          railing(fx + F * 1.05, base + k * fh, 0, Lg, '#38495a');
          windows(fx, base + k * fh + 0.8, [-2.5, 0, 2.5], 1.1, 1.2, '#f4f4f4', '#22303c');
        }
        if (v === 'shop') {
          // open shop front with a rolled shutter, a tin awning and a signboard
          box(fx + F * 0.04, base + 0.05, 0, 0.08, 1.75, Lg - 1.2, '#2a2622');
          box(fx + F * 0.06, base + 1.8, 0, 0.1, 0.12, Lg - 1.2, '#8a8f94');
          for (let z = -2.6; z <= 2.6; z += 1.3) box(fx + F * 0.35, base + 0.05, z, 0.5, 0.9 + (z * 7 % 3) * 0.1, 0.9, ['#d9a92e', '#c0392b', '#2f7a30', '#e8e0cc'][Math.abs(z * 10 | 0) % 4]);
          boxC(fx + F * 0.85, base + 1.75, 0, 1.8, 0.08, Lg + 0.3, TARP[(r * 31 | 0) % TARP.length], 0, -F * 0.28);
          sign('shop' + s.name, s.name, { w: 512, h: 96, bg: '#f6c623', fg: '#7c1f17', size: 64, border: '#7c1f17' }, fx + F * 0.08, base + 2.35, 0, Lg - 0.6, 0.75, faceRy);
        } else {
          windows(fx, base + 0.9, [-2.5, 2.5], 1.1, 1.2, '#f4f4f4', '#22303c');
          box(fx + F * 0.03, base, 0, 0.08, 2.1, 1.0, '#5e3d26');
        }
        top = base + floors * fh; wallC = c;
      }
      roof(0, top, 0, v === 'trad' ? W + 0.5 : W, Lg + (v === 'trad' ? 0.3 : 0), 1.5, wallC, roofC);
      return true;
    }

    case 'stalls': {
      // a row of tea and souvenir stalls under coloured tarps
      for (let k = -2; k <= 2; k++) {
        const z = k * 4.6, top = plinth(0, z, 3.6, 4.0, 0.15);
        for (const a of [-1.6, 1.6]) for (const c of [-1.8, 1.8]) box(a, top, z + c, 0.1, a * F > 0 ? 2.5 : 2.9, 0.1, '#6b6b6b');
        boxC(0, top + 2.75, z, 3.9, 0.06, 4.4, TARP[(k + 2 + (r * 6 | 0)) % TARP.length], 0, -F * 0.12);
        box(F * 1.1, top, z, 1.0, 0.95, 3.4, '#6a4a2e');
        for (let j = -1.2; j <= 1.21; j += 0.6) box(F * 1.1, top + 0.95, z + j, 0.5, 0.35, 0.42, ['#2f7a30', '#d9a92e', '#1f5a35', '#b3261e'][Math.abs(Math.round(j / 0.6 + k)) % 4]);
      }
      const sg = gy(F * 1.9, 11.8);
      box(F * 1.9, sg - 0.3, 11.8, 0.12, 2.9, 0.12, '#555555');
      sign('chiya', 'ILAM CHIYA', { w: 512, h: 128, bg: '#1f5a35', fg: '#f6c623', size: 80 }, F * 1.98, sg + 2.2, 11.8, 3.2, 0.8, faceRy);
      return true;
    }

    case 'kanyam': {
      // As at the real viewpoint: a level flagstone plaza, a curved parapet on the
      // valley edge (blue tiles under a white cap), a steel railing in front of it,
      // and the big orange-yellow KANYAM letters standing on top of the parapet.
      const W = 11, Lg = 24;
      const top = plinth(0, 0, W, Lg, 0.3);
      const pave = texMat('il-pave', () => {
        const t = canvasTex(256, 256, (g, w, h) => {
          g.fillStyle = '#8f8a84'; g.fillRect(0, 0, w, h);
          for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? -24 : 0; x < w; x += 48) {
            g.fillStyle = ['#b9b4ad', '#aaa59e', '#c4c0b9', '#a19c95'][((x * 7 + y * 3) >> 4) & 3];
            g.fillRect(x + 2, y + 2, 44, 28);
          }
        });
        t.repeat.set(W / 3, Lg / 3);
        return t;
      });
      b('il-pave', G.plane, pave, false).add(M(Q, ry, 0, top + 0.02, 0, W, Lg, 1, -Math.PI / 2));
      // the parapet follows an arc whose centre is out over the road, so its ends curl towards you
      const R = 30, wx = W / 2 - 0.7, ccx = dir * (wx - R), half = Math.asin((Lg / 2 - 1) / R);
      const arc = (rad, phi) => [ccx + dir * rad * Math.cos(phi), rad * Math.sin(phi)];
      const pieces = 14, dphi = (2 * half) / pieces;
      for (let n = 0; n < pieces; n++) {
        const phi = -half + (n + 0.5) * dphi, [x, z] = arc(R, phi), len = R * dphi + 0.08, yaw = -dir * phi;
        b('il-box', G.box, tint).add(M(Q, ry, x, top, z, 0.55, 1.15, len, 0, 0, yaw), col('#3f8fc2'));     // blue tiles
        b('il-box', G.box, tint).add(M(Q, ry, x, top + 1.15, z, 0.65, 0.32, len, 0, 0, yaw), col('#f3f3f1'));   // white cap
        // railing a metre in front, on the plaza side
        const [rxp, rzp] = arc(R - 1.1, phi), rl = (R - 1.1) * dphi + 0.04;
        for (const y of [0.5, 1.0]) b('il-box', G.box, tint).add(M(Q, ry, rxp, top + y, rzp, 0.06, 0.06, rl, 0, 0, yaw), col('#b4babf'));
        if (n % 3 === 0 || n === pieces - 1) {
          const [px, pz] = arc(R - 1.1, n === pieces - 1 ? half : -half + n * dphi);
          b('il-box', G.box, tint).add(M(Q, ry, px, top, pz, 0.08, 1.1, 0.08), col('#b4babf'));
        }
      }
      // letters from strokes on a 4 x 5 grid, reading left to right from the road,
      // each one turned to follow the curve of the parapet
      const S = {
        K: [[0, 0, 0, 5], [0.3, 2.3, 3.8, 5], [1.3, 3.0, 3.8, 0]],
        A: [[0, 0, 2, 5], [2, 5, 4, 0], [1.0, 1.4, 3.0, 1.4]],
        N: [[0, 0, 0, 5], [0, 5, 4, 0], [4, 0, 4, 5]],
        Y: [[0, 5, 2, 2.3], [4, 5, 2, 2.3], [2, 2.3, 2, 0]],
        M: [[0, 0, 0, 5], [0, 5, 2, 1.5], [2, 1.5, 4, 5], [4, 5, 4, 0]],
      };
      const u = 0.62, word = 'KANYAM', gap = 1.0, total = word.length * 4 + (word.length - 1) * gap, ly0 = top + 1.47;
      [...word].forEach((ch, n) => {
        const s0 = (n * (4 + gap) + 2 - total / 2) * u, phi = dir * s0 / R;
        const [lxc, lzc] = arc(R, phi), yaw = -dir * phi;
        // reading-right direction along the arc, in local (lx, lz)
        const tx = dir * -dir * Math.sin(phi), tz = dir * Math.cos(phi);
        for (const [x1, y1, x2, y2] of S[ch]) {
          const along = ((x1 + x2) / 2 - 2) * u, dz = dir * (x2 - x1) * u, dy = (y2 - y1) * u;
          // painted letters stay bright even with the sun behind them; diagonals get a
          // shorter overlap so their corners do not poke above the letter
          const cap = dz === 0 || dy === 0 ? u * 0.95 : u * 0.45;
          b('il-letter', G.boxC, api.letterMat).add(M(Q, ry, lxc + tx * along, ly0 + ((y1 + y2) / 2 + 0.5) * u, lzc + tz * along,
            0.5, Math.hypot(dz, dy) + cap, u * 0.95, Math.atan2(dz, dy), 0, yaw));
        }
      });
      return true;
    }

    case 'factory': {
      // long cream factory with rows of green-framed windows and a green tin roof
      // two blocks stepping down the slope, each on its own level floor
      const W = 10, Lg = 13, h = 7;
      const winTex = texMat('il-factory-win', () => canvasTex(512, 128, (g, w, hh) => {
        g.fillStyle = '#ece3cf'; g.fillRect(0, 0, w, hh);
        for (let x = 10; x < w - 20; x += 36) for (const y of [14, 72]) { g.fillStyle = '#2e6b4f'; g.fillRect(x, y, 26, 40); g.fillStyle = '#1c2a24'; g.fillRect(x + 3, y + 3, 20, 34); }
      }, { repeat: false }));
      for (const z0 of [-7, 7]) {
        const base = plinth(0, z0, W + 0.8, Lg + 0.8);
        box(0, base, z0, W, h, Lg, '#ece3cf');
        b('il-fwin', G.plane, winTex, false).add(M(Q, ry, F * (W / 2 + 0.03), base + h / 2, z0, Lg - 1, h - 0.8, 1, 0, 0, faceRy));
        roof(0, base + h, z0, W, Lg, 2.4, '#ece3cf', '#2e6b4f');
        if (z0 < 0) {
          box(F * (W / 2 + 0.04), base, z0 + 3, 0.1, 3.2, 2.8, '#2e6b4f');
          cyl(-F * 3, base + h, z0 - 3, 1.1, 6, 1.1, '#8b5a3c');
          sign('factory', 'ILAM TEA FACTORY', { w: 1024, h: 128, bg: '#f4f1e8', fg: '#1f5a35', size: 90, border: '#1f5a35' }, F * (W / 2 + 0.06), base + h - 1.0, z0, 11, 1.1, faceRy);
        }
      }
      return true;
    }

    case 'antu': {
      // round stone platform, then a striped tower of red, white and teal tiers
      const { lo, hi } = span(0, 0, 13, 13), top = hi + 0.4;
      geo('cyl9', ILAM_GEO.cyl9, 0, lo - 0.8, 0, 13, top - lo + 0.8, 13, '#a49c8e');
      geo('cyl9', ILAM_GEO.cyl9, 0, top, 0, 10, 0.4, 10, '#c9c2b5');
      const t0 = top + 0.4, T = [
        ['cyl8', 4.6, 3.2, '#b5452f'], ['cyl8', 5.8, 0.3, '#f1ece2'], ['cyl8', 3.8, 2.6, '#f1ece2'], ['cone8', 6.4, 1.6, '#2f8f8a'],
        ['cyl8', 2.8, 2.2, '#b5452f'], ['cone8', 4.6, 1.4, '#2f8f8a'], ['cyl8', 1.8, 1.5, '#f1ece2'], ['cone8', 3.0, 1.6, '#2f8f8a'], ['cone8', 0.5, 1.8, '#d9a92e'],
      ];
      let y = t0;
      for (const [g, w, hh, c] of T) {
        geo(g, ILAM_GEO[g], 0, y, 0, w, hh, w, c);
        y += g === 'cone8' && w > 1 ? hh * 0.55 : hh;
      }
      for (let k = 0; k < 9; k++) {
        const a = k / 9 * Math.PI * 2;
        box(Math.cos(a) * 4.8, top + 0.4, Math.sin(a) * 4.8, 0.12, 0.9, 0.12, '#6b6b6b');
      }
      // ring of dhupi on the outer half
      for (let k = 0; k < 9; k++) {
        const a = (k / 8 - 0.5) * Math.PI * 1.3, rr = 10.5 + (k % 3) * 1.6;
        dhupi(dir * Math.cos(a) * rr, Math.sin(a) * rr, 0.9 + ((k * 37) % 10) / 25);
      }
      const sx = F * 6.6;
      box(sx, gy(sx, 0) - 0.3, -2.2, 0.14, 3.0, 0.14, '#5e3d26');
      box(sx, gy(sx, 0) - 0.3, 2.2, 0.14, 3.0, 0.14, '#5e3d26');
      sign('antu', 'SHREE ANTU', { w: 512, h: 128, bg: '#7c1f17', fg: '#f6c623', size: 84 }, sx + F * 0.08, Math.max(gy(sx, -2.2), gy(sx, 2.2)) + 2.1, 0, 4.6, 1.1, faceRy);
      return true;
    }

    case 'pokhari': {
      // the lake sits level inside a stone rim that comes up from the lowest ground
      const rx = 7.5, rz = 10;
      const { lo, hi } = span(0, 0, rx * 2 + 1.6, rz * 2 + 1.6), lvl = Math.max(lo + 0.35, (lo + hi) / 2);
      geo('cyl9', ILAM_GEO.cyl9, 0, lo - 0.8, 0, rx * 2 + 1.6, lvl - lo + 0.75, rz * 2 + 1.6, '#8d8679');
      b('il-water', ILAM_GEO.cyl9, waterMat, false).add(M(Q, ry, 0, lvl - 0.1, 0, rx * 2, 0.12, rz * 2));
      // temple on the shore, past the far end of the lake
      const tz = -(rz + 4.2), tb = plinth(0, tz, 4.6, 4.6, 0.4);
      box(0, tb, tz, 3.2, 2.4, 3.2, '#b8553f');
      b('il-roof', G.roof, tint).add(M(Q, ry, 0, tb + 2.4, tz, 4.8, 1.3, 4.8), col('#3b2a22'));
      box(0, tb + 3.3, tz, 2.0, 1.5, 2.0, '#b8553f');
      b('il-roof', G.roof, tint).add(M(Q, ry, 0, tb + 4.8, tz, 3.4, 1.1, 3.4), col('#3b2a22'));
      geo('cone8', ILAM_GEO.cone8, 0, tb + 5.7, tz, 0.5, 1.4, 0.5, '#d9a92e');
      box(F * 1.63, tb, tz, 0.06, 1.8, 1.0, '#3a2516');
      // dhupi forest around the far shore
      for (let k = 0; k < 12; k++) {
        const a = (k / 11 - 0.5) * Math.PI * 1.25, e = 1 + 0.25 + (k % 3) * 0.12;
        dhupi(dir * Math.cos(a) * rx * e + dir * 1.5, Math.sin(a) * rz * e, 0.85 + ((k * 53) % 10) / 22);
      }
      const sx = F * (rx + 2.4);
      box(sx, gy(sx, 3) - 0.3, 3, 0.14, 2.8, 0.14, '#5e3d26');
      box(sx, gy(sx, -3) - 0.3, -3, 0.14, 2.8, 0.14, '#5e3d26');
      sign('pokhari', 'MAI POKHARI', { w: 512, h: 128, bg: '#1f5a35', fg: '#f4f1e8', size: 80 }, sx + F * 0.08, Math.max(gy(sx, 3), gy(sx, -3)) + 1.9, 0, 5.4, 1.2, faceRy);
      return true;
    }

    case 'gatepost': {
      const top = plinth(0, 0, 1.6, 1.6, 0.2);
      box(0, top, 0, 1.2, 8.2, 1.2, '#b3261e');
      box(0, top, 0, 1.5, 0.9, 1.5, '#d9a92e');
      box(0, top + 8.2, 0, 1.6, 0.4, 1.6, '#d9a92e');
      return true;
    }
    case 'gate': {
      // welcome gate across the road at the edge of Ilam Bazaar
      const y = gy(0, 0) + 6.6;
      box(0, y, 0, 21, 1.8, 0.7, '#b3261e');
      boxC(0, y + 2.25, 0, 22.5, 0.12, 1.8, '#2f6e5c', 0.22);
      for (const ry2 of [0, Math.PI]) sign('gate', 'WELCOME TO ILAM', { w: 1024, h: 128, bg: '#f6c623', fg: '#7c1f17', size: 92 }, 0, y + 0.9, ry2 ? -0.37 : 0.37, 17, 1.4, ry2);
      return true;
    }
  }
  return false;
}

// Trees and the odd house on the round tea hills between the bends. The height
// comes from the hill's own shape, so they stand on its surface.
export function hillPieces(hills, api, chunkOf) {
  const { b, M, col, tint } = api;
  let seed = 31;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const hl of hills) {
    api.setChunk(chunkOf(hl.i));
    const surf = (x, z) => {
      const u = (x - hl.x) / hl.sx, v = (z - hl.z) / hl.sz;
      return hl.y + hl.sy * Math.sqrt(Math.max(0, 1 - u * u - v * v));
    };
    const n = 4 + (rnd() * 5 | 0);
    for (let k = 0; k < n; k++) {
      const a = rnd() * Math.PI * 2, rr = 0.15 + rnd() * 0.55;
      const x = hl.x + Math.cos(a) * hl.sx * rr, z = hl.z + Math.sin(a) * hl.sz * rr;
      let lo = Infinity;
      for (const [dx, dz] of [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]]) lo = Math.min(lo, surf(x + dx, z + dz));
      // the hill is faceted (36 x 12), so its surface dips below the true dome
      // between vertices by up to 1 - cos(pi / 36) of its radius: sink by that much
      const sag = Math.max(hl.sx, hl.sz) * (1 - Math.cos(Math.PI / 36)) + hl.sy * (1 - Math.cos(Math.PI / 24));
      const Q = { x, y: 0, z }, s = 1 + rnd() * 0.6, y = lo - 0.4 - sag;
      b('il-cyl', api.G.cyl, tint).add(M(Q, 0, 0, y, 0, 0.45 * s, 3.2 * s, 0.45 * s), col('#4a3424'));
      const cs = ['#1b4631', '#205036', '#245a3c', '#2a6542'];
      for (let i = 0; i < 4; i++) b('il-cone8', ILAM_GEO.cone8, tint).add(M(Q, 0, 0, y + (1.8 + i * 2.5) * s, 0, (3.1 - i * 0.62) * s, 4.4 * s, (3.1 - i * 0.62) * s), col(cs[i]));
    }
  }
}
