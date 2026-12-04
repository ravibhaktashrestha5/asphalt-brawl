// Pokhara Lakeside: the road from Damside up the east shore of Phewa Lake
// toward Khapaudi. Lakeside hotels and cafes on the right; on the left the
// paved promenade with lamps, benches, chautari trees and boat ghats; Tal
// Barahi temple on its island, the World Peace Pagoda on the ridge across the
// water, the paragliding landing field, and boats and paragliders on and over
// the lake. Pieces sit on the ground under their own footprint.
import * as THREE from './vendor/three.module.min.js';
import { makeKit, ILAM_GEO } from './ilam.js';
import { mergeGeometries } from './vendor/jsm/utils/BufferGeometryUtils.js';

export const POKHARA_SPR = {
  lhotel: { col: 0.6, min: 2.1, len: 11 }, lamp: { col: 0.04 }, bench: { col: 0 }, chautari: { col: 0.3 }, ptree: { col: 0 },
  ghat: { col: 0 }, booth: { col: 0.12 }, barahi: { col: 0 }, peace: { col: 0 }, lgate: { col: 0 },
  pgfield: { col: 0 }, tsign: { col: 0.03 }, dam: { col: 0 },
};
export const POKHARA_BOARDS = ['PARAGLIDING', 'BOATING ON PHEWA', 'TREKKING GEAR', 'ANNAPURNA BASE CAMP', 'VISIT POKHARA', 'ULTRALIGHT FLIGHTS', 'MOMO HOUSE', 'LAKESIDE CAFE'];

// a doonga, the narrow wooden rowing boat of Phewa: a pointed hull 6.4 m long, 0.5 m deep
const hullShape = new THREE.Shape();
hullShape.moveTo(-3.2, 0); hullShape.quadraticCurveTo(0, 1.2, 3.2, 0); hullShape.quadraticCurveTo(0, -1.2, -3.2, 0);
// hill profile [radius, height]: steep sides, rounded shoulder, level top for a monument
const HILL = [[1, 0], [0.86, 0.1], [0.68, 0.3], [0.5, 0.55], [0.36, 0.8], [0.24, 0.95], [0.18, 1], [0, 1]];
const hillY = q => { for (let k = 1; k < HILL.length; k++) if (q >= HILL[k][0]) { const [r0, y0] = HILL[k - 1], [r1, y1] = HILL[k]; return y0 + (y1 - y0) * (r0 - q) / (r0 - r1); } return 1; };
export const POKHARA_GEO = {
  hull: new THREE.ExtrudeGeometry(hullShape, { depth: 0.5, bevelEnabled: false, curveSegments: 8 }).rotateX(-Math.PI / 2),
  cyl24: new THREE.CylinderGeometry(0.5, 0.5, 1, 24).translate(0, 0.5, 0),
  dome: new THREE.SphereGeometry(0.5, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  // a steep wooded hill, 1 wide at the base and 1 high, with a small level top
  hill: new THREE.LatheGeometry(HILL.map(([r, y]) => new THREE.Vector2(r, y)), 16),
};

const NAMES = ['LAKE VIEW HOTEL', 'FISHTAIL GUEST HOUSE', 'HIMALAYAN CAFE', 'MOMO STATION', 'TREKKERS INN', 'BOOKS AND MAPS', 'TREKKING GEAR',
  'NEWARI KITCHEN', 'PHEWA RESTAURANT', 'YOGA CENTRE', 'MONEY EXCHANGE', 'PARAGLIDING OFFICE', 'ANNAPURNA LODGE', 'GURUNG KITCHEN',
  'GERMAN BAKERY', 'THAKALI BHANCHA', 'ROOFTOP BAR', 'PASHMINA HOUSE', 'TIBETAN HANDICRAFT', 'COFFEE HOUSE', 'LIVE MUSIC', 'SUNSET CAFE'];
// Lakeside fronts: whitewash, cream, terracotta, pale blue and green, with wooden trim
const WALL = ['#f4f1ea', '#f3e2bd', '#e7b48f', '#cfe0ea', '#d9e8c9', '#f6f0dc', '#e9d2c0', '#f2c9a0'];
const TRIM = ['#7a4a2a', '#2f6e5c', '#b3261e', '#1f4f8f', '#5a3a22'];
const BOAT = ['#1f5fd1', '#c8322d', '#f2b705', '#2f8f4e', '#e8e4da', '#e0662a', '#2a9fb8'];
const BRELLA = ['#c8322d', '#f2b705', '#1f5fd1', '#2f8f4e', '#e8e4da', '#e0662a'];

// Where the landmarks go, start to finish: Damside and Pardi Dam, the Peace
// Pagoda across the water, the welcome gate, the Lakeside strip with Barahi
// Ghat and Tal Barahi, Khahare, the paragliding landing field, Khapaudi.
export function placePokharaLandmarks(segs, N, finishI, R) {
  const keep = s => s.type === 'milestone' || s.type === 'banner' || s.type === 'chev';
  const clear = (i0, i1, side) => {
    for (let i = Math.max(0, i0); i <= Math.min(N - 1, i1); i++)
      segs[i].sprites = segs[i].sprites.filter(s => keep(s) || (side && Math.sign(s.off) !== side));
  };
  const put = (i, s) => { if (i > 18 && i < N - 2) segs[i].sprites.push(s); };
  const at = f => Math.floor(N * f);
  const ls0 = at(0.15), ls1 = at(0.64), bi = at(0.4), pg = at(0.8);
  // Damside: Pardi Dam where the lake drains out, the first hotels, signs to the caves and falls
  put(36, { type: 'dam', off: -2.3, r: R() });
  put(70, { type: 'tsign', off: 1.35, txt: 'DAVIS FALLS  GUPTESHWOR CAVE' });
  put(at(0.05), { type: 'tsign', off: 1.35, txt: 'INTERNATIONAL MOUNTAIN MUSEUM' });
  put(at(0.085), { type: 'tsign', off: 1.35, txt: 'WORLD PEACE PAGODA' });
  put(at(0.1), { type: 'peace', off: -2.2 });
  clear(at(0.03), ls0, 1);
  for (let i = at(0.03); i < ls0 - 10; i += 15) put(i, { type: 'lhotel', off: 2.15 + R() * 0.1, r: R(), name: NAMES[(R() * NAMES.length) | 0] });
  put(ls0 - 4, { type: 'lgate', off: 0 });
  // Lakeside: hotels, cafes and shops shoulder to shoulder on the right
  clear(ls0, ls1, 1);
  for (let i = ls0 + 4; i < ls1; i += 9) {
    if (Math.abs(i - bi) < 6) continue;
    put(i, { type: 'lhotel', off: 2.15 + R() * 0.08, r: R(), name: NAMES[(R() * NAMES.length) | 0] });
    if (R() < 0.6) put(i + 4, { type: 'lhotel', off: 3.95 + R() * 0.2, r: R(), back: true });
  }
  put(bi - 40, { type: 'tsign', off: 1.35, txt: 'TAL BARAHI TEMPLE' });
  // the promenade on the left, the whole way: lamps, benches, shade trees, chautaris and boat ghats
  const ghats = [];
  for (let g = at(0.06); g < at(0.95); g += 150 + ((R() * 60) | 0)) if (Math.abs(g - bi) > 60 && Math.abs(g - pg) > 30) ghats.push(g);
  ghats.push(bi);
  for (let i = 30, k = 0; i < N - 10; i += 14, k++) {
    if (ghats.some(g => Math.abs(g - i) < 9) || Math.abs(i - 36) < 8) continue;
    put(i, { type: 'lamp', off: -1.24 });
    if (k % 8 === 3) put(i + 7, { type: 'chautari', off: -1.78, r: R() });
    else if (k % 3 === 1) put(i + 7, { type: 'ptree', off: -1.92, r: R() });
    else put(i + 7, { type: 'bench', off: -1.72, r: R() });
  }
  for (const g of ghats) {
    put(g, { type: 'ghat', off: -2.2, r: R(), big: g === bi });
    put(g + 7, { type: 'booth', off: -1.62, r: R() });
  }
  put(bi, { type: 'barahi', off: -17, r: R() });
  // Khahare to Khapaudi: more trees, then the paragliders' landing field below Sarangkot
  put(at(0.66), { type: 'tsign', off: 1.35, txt: 'SARANGKOT VIEWPOINT' });
  put(at(0.86), { type: 'tsign', off: 1.35, txt: 'BAT CAVE  MAHENDRA CAVE' });
  clear(pg - 30, pg + 30, 1);
  put(pg, { type: 'pgfield', off: 2.2, r: R() });
  for (let i = finishI - 80; i < finishI + 60; i += 12) if (Math.abs(i - finishI) > 5) put(i, { type: 'lhotel', off: 2.15 + R() * 0.08, r: R(), name: NAMES[(R() * NAMES.length) | 0] });
  clear(finishI - 80, finishI + 60, 0);
  return { N, ghats, barahi: bi, field: pg };
}

// One Pokhara piece. Returns false for types it does not know.
export function pokharaPiece(s, d, P, ry, api) {
  const { b, M, G, col, tint, texMat, canvasTex, lam, lakeY } = api;
  const { off, dir, r, Q, gy, box, boxC, cyl, geo, sign, plinth, sunk, F, faceRy } = makeKit(s, d, P, ry, api);
  const sph = (lx, y, lz, sx, sy, sz, c) => b('pk-sph', G.sph, tint).add(M(Q, ry, lx, y, lz, sx, sy, sz), col(c));
  const cone = (lx, y, lz, sx, sy, sz, c, rx = 0, rz = 0) => b('pk-cone', ILAM_GEO.cone8, tint).add(M(Q, ry, lx, y, lz, sx, sy, sz, rx, rz), col(c));
  const pyr = (lx, y, lz, sx, sy, sz, c) => b('pk-roof', G.roof, tint).add(M(Q, ry, lx, y, lz, sx, sy, sz), col(c));
  // a doonga lying along local x (across the road) or along the road with yaw
  const doonga = (lx, y, lz, c, yaw = 0) => {
    b('pk-hull', POKHARA_GEO.hull, tint).add(M(Q, ry, lx, y, lz, 1, 1, 1, 0, 0, yaw), col(c));
    b('pk-hull', POKHARA_GEO.hull, tint).add(M(Q, ry, lx, y + 0.42, lz, 0.88, 0.1, 0.78, 0, 0, yaw), col('#5a3a22'));
  };
  const winTex = () => texMat('pk-win', () => canvasTex(256, 96, (g2, w, h) => {
    g2.fillStyle = '#ffffff'; g2.fillRect(0, 0, w, h);
    for (const x of [22, 100, 178]) {
      g2.fillStyle = '#6b4a2e'; g2.fillRect(x - 5, 16, 66, 66);
      g2.fillStyle = '#2a3640'; g2.fillRect(x, 21, 56, 56);
      g2.fillStyle = '#5d7686'; g2.fillRect(x + 4, 25, 22, 48);
      g2.fillStyle = '#6b4a2e'; g2.fillRect(x + 26, 21, 4, 56); g2.fillRect(x, 47, 56, 4);
    }
  }, { repeat: false }));
  const away = -F;   // local lx direction away from the road

  switch (s.type) {
    case 'lhotel': {
      // a Lakeside hotel or cafe: painted concrete, wooden balconies, an open
      // restaurant front under an awning, and a roof terrace with parasols, or
      // for the back row a pitched tin roof
      const W = 10, Lg = s.back ? 9.5 : 8.8, fh = 3.0;
      const floors = s.back ? 3 + ((r * 7 | 0) % 3) : 2 + ((r * 13 | 0) % 3);
      const wall = WALL[(r * 31 | 0) % WALL.length], trim = TRIM[(r * 17 | 0) % TRIM.length];
      const base = plinth(0, 0, W + 1, Lg, 0.25, '#8f8a80');
      const H = floors * fh, fx = F * (W / 2), ff = fx + F * 0.06;
      box(0, base, 0, W, H, Lg, wall);
      const winMat = winTex();
      for (let k = s.back ? 0 : 1; k < floors; k++) {
        const y = base + k * fh;
        b('pk-win', G.plane, winMat, false).add(M(Q, ry, ff, y + 1.45, 0, Lg - 0.8, fh * 0.9, 1, 0, 0, faceRy), col(wall));
        if (k > 0) {
          box(ff + F * 0.55, y - 0.1, 0, 1.1, 0.14, Lg - 1, '#ece6da');                    // balcony slab
          box(ff + F * 1.06, y + 0.86, 0, 0.08, 0.1, Lg - 1, trim);                          // wooden handrail
          for (let z = -Lg / 2 + 0.6; z <= Lg / 2 - 0.5; z += 0.55) box(ff + F * 1.06, y, z, 0.05, 0.88, 0.05, trim);
        }
      }
      if (!s.back) {
        // the restaurant: dark interior behind wooden posts, an awning, the name board, tables and flower pots
        box(fx + F * 0.02, base + 0.02, 0, 0.06, 2.7, Lg - 1.0, '#2d2620');
        for (const z of [-Lg / 2 + 0.3, -1.4, 1.4, Lg / 2 - 0.3]) box(fx + F * 0.15, base, z, 0.28, 2.9, 0.28, trim);
        boxC(fx + F * 0.85, base + 2.95, 0, 1.8, 0.07, Lg, trim, 0, -F * 0.18);
        sign('pkn' + s.name, s.name, { w: 1024, h: 160, bg: '#fbf6ea', fg: trim, size: 100, border: trim }, fx + F * 0.08, base + 3.55, 0, Lg - 1.2, 0.85, faceRy);
        for (const z of [-2.4, 0, 2.4]) {
          box(fx + F * 0.9, base, z, 0.8, 0.75, 0.8, '#6b4a2e');
          sph(fx + F * 0.1, base + 0.2, z + 1.15, 0.6, 0.6, 0.6, (z + 3) % 2 ? '#3f8a36' : '#c8402d');
        }
      }
      const top = base + H;
      box(0, top - 0.04, 0, W - 0.1, 0.08, Lg - 0.1, '#a19d95');
      if (s.back && r > 0.4) {
        geo('prism', ILAM_GEO.prism, 0, top, 0, W + 0.6, 1.8, Lg + 0.6, ['#2f6e5c', '#a3442e', '#3d5f8e'][(r * 9 | 0) % 3]);
      } else {
        // roof terrace: low parapet, parasols over tables, a stair cover and a water tank
        for (const sd of [-1, 1]) box(0, top, sd * (Lg / 2 - 0.1), W, 0.95, 0.2, wall);
        box(fx * 0.98, top, 0, 0.2, 0.95, Lg, wall);
        box(-fx * 0.98, top, 0, 0.2, 0.95, Lg, wall);
        for (const [x, z] of [[F * 2.6, -2.2], [F * 2.6, 2.2], [F * 0.2, 0]]) {
          cyl(x, top, z, 0.07, 2.2, 0.07, '#e8e4da');
          cone(x, top + 1.85, z, 2.8, 0.55, 2.8, BRELLA[((r * 11 | 0) + (z | 0) + 6) % BRELLA.length]);
          box(x, top, z, 0.9, 0.75, 0.9, '#6b4a2e');
        }
        box(-F * 3.2, top, -Lg / 2 + 1.8, 2.8, 2.4, 3.0, wall);
        cyl(-F * 3.2, top + 2.4, -Lg / 2 + 1.8, 1.1, 1.3, 1.1, '#1d1d1d');
      }
      return true;
    }
    case 'lamp': {
      const y = gy(0, 0);
      cyl(0, y, 0, 0.22, 0.5, 0.22, '#1f2a24');
      cyl(0, y, 0, 0.11, 4.2, 0.11, '#1f2a24');
      boxC(away * 0.45, y + 4.1, 0, 0.9, 0.08, 0.08, '#1f2a24');
      b('pk-lantern', G.sph, lam('#fff3c8', { emissive: '#6a5a2a' }), false).add(M(Q, ry, away * 0.85, y + 3.85, 0, 0.45, 0.55, 0.45));
      return true;
    }
    case 'bench': {
      // a wooden bench facing the lake, its back to the road
      const y = gy(0, 0);
      for (const z of [-0.8, 0.8]) box(0, y, z, 0.5, 0.45, 0.08, '#2b2b2b');
      box(0, y + 0.45, 0, 0.5, 0.06, 1.9, '#8a5a34');
      box(F * 0.24, y + 0.5, 0, 0.06, 0.5, 1.9, '#8a5a34');
      return true;
    }
    case 'ptree': {
      // a broad shade tree on the promenade
      const y = sunk(0, 0, 1), k = 0.85 + r * 0.4;
      cyl(0, y, 0, 0.5 * k, 4.2 * k, 0.5 * k, '#5d4a38');
      sph(0, y + 5.6 * k, 0, 7 * k, 3.4 * k, 7 * k, '#3f7a34');
      sph(away * 1.4 * k, y + 6.6 * k, 1, 4.6 * k, 2.6 * k, 4.6 * k, '#4a8a3c');
      sph(F * 1.2 * k, y + 5.2 * k, -1.2, 4 * k, 2.2 * k, 4 * k, '#356b2e');
      return true;
    }
    case 'chautari': {
      // a chautari: a two-step stone platform built round a great pipal tree,
      // where porters once rested their loads
      const y = gy(0, 0);
      box(0, y - 0.3, 0, 4.4, 0.85, 4.4, '#a49a88');
      box(0, y + 0.55, 0, 3.4, 0.4, 3.4, '#b3a994');
      box(F * 2.25, y + 0.15, 0, 0.5, 0.25, 3.0, '#8f8676');
      const t = y + 0.95, k = 1 + r * 0.3;
      cyl(0, t, 0, 1.1 * k, 4.6 * k, 1.1 * k, '#6f6250');
      for (const a of [0.5, 2.6, 4.4]) boxC(Math.cos(a) * 1.4 * k, t + 5.0 * k, Math.sin(a) * 1.4 * k, 0.45, 3.0 * k, 0.45, '#6f6250', Math.sin(a) * 0.6, -Math.cos(a) * 0.6);
      sph(0, t + 7.2 * k, 0, 13 * k, 5.4 * k, 13 * k, '#3a7434');
      sph(away * 3 * k, t + 8.6 * k, 2, 8 * k, 4 * k, 8 * k, '#468a3c');
      sph(F * 2.4 * k, t + 6.6 * k, -2.6, 7.5 * k, 3.6 * k, 7.5 * k, '#336a2e');
      sph(0, t + 9.8 * k, -1, 6 * k, 3 * k, 6 * k, '#4f9442');
      return true;
    }
    case 'ghat': {
      // a boat ghat: stone steps down from the promenade to a small landing at
      // the water, and doongas pulled up side by side either side of it, bows
      // to the shore, the way they wait at Barahi Ghat. No jetty: boats are how
      // people get out to the temple.
      const top = gy(F * 1.2, 0), jy = lakeY + 0.3;
      const n = Math.max(1, Math.ceil((top - jy) / 0.28));
      for (let k = 0; k < n; k++) box(away * (0.2 + k * 0.34), top - (k + 1) * (top - jy) / n, 0, 0.36, (top - jy) / n + 0.02, 3.2, '#a8a091');
      const j0 = away * (0.2 + n * 0.34);
      box(j0 + away * 1.2, lakeY - 2, 0, 2.6, jy - lakeY + 2, 4.2, '#a8a091');
      const rows = s.big ? 12 : 6;
      for (const sd of [-1, 1]) for (let k = 0; k < rows; k++) {
        const z = sd * (2.9 + k * 1.3);
        doonga(j0 + away * (2.6 + (k % 3) * 0.3), lakeY - 0.12, z, BOAT[((r * 13 | 0) + k * 3 + (sd > 0 ? 1 : 0)) % BOAT.length], (((k * 7) % 5) - 2) * 0.03);
      }
      return true;
    }
    case 'booth': {
      const y = gy(0, 0);
      box(0, y, 0, 2.2, 2.4, 2.2, '#f2b705');
      box(F * 1.11, y + 0.9, 0, 0.04, 1.0, 1.4, '#2a3640');
      pyr(0, y + 2.4, 0, 3.3, 1.0, 3.3, '#b3261e');
      sign('pk-boat', 'BOATING', { w: 512, h: 128, bg: '#1f5fd1', fg: '#ffffff', size: 84 }, F * 1.13, y + 2.05, 0, 2.0, 0.5, faceRy);
      return true;
    }
    case 'barahi': {
      // Tal Barahi: a small two-tiered pagoda on its wooded island, the
      // metal roofs edged with a red and white hanging fringe, a gilt finial,
      // and its own landing stage
      const y = lakeY;
      sph(0, y - 1.6, 0, 30, 4.4, 26, '#7a7a62');
      sph(2, y - 0.6, -2, 24, 2.6, 21, '#5d8a46');
      for (const [x, z, k] of [[-7, -6, 1], [8, -5, 0.8], [-6, 7, 0.9], [7, 6, 1.1], [0, -9, 0.8], [-10, 1, 0.9]]) {
        cyl(x, y + 0.4, z, 0.5, 3.2 * k, 0.5, '#5d4a38');
        sph(x, y + 4.6 * k, z, 6.5 * k, 5.2 * k, 6.5 * k, k > 0.95 ? '#2f6a2c' : '#3c7a34');
      }
      const t = y + 0.9;
      box(0, t - 0.4, 0, 9.5, 1.0, 9.5, '#c9c2b2');
      box(0, t + 0.6, 0, 7.2, 0.5, 7.2, '#e2ddd2');
      for (let k = -3; k <= 3; k++) for (const sd of [-1, 1]) {
        box(k * 1.15, t + 1.1, sd * 3.5, 0.08, 0.8, 0.08, '#b3261e');
        box(sd * 3.5, t + 1.1, k * 1.15, 0.08, 0.8, 0.08, '#b3261e');
      }
      box(0, t + 1.1, 0, 4.6, 3.2, 4.6, '#5a3020');
      box(F * 2.31, t + 1.1, 0, 0.05, 2.2, 1.3, '#d9a92e');
      // lower roof and its fringe
      pyr(0, t + 4.3, 0, 8.4, 1.8, 8.4, '#7d8790');
      for (const sd of [-1, 1]) {
        box(0, t + 3.95, sd * 2.95, 6.0, 0.35, 0.05, '#b3261e');
        box(sd * 2.95, t + 3.95, 0, 0.05, 0.35, 6.0, '#b3261e');
        box(0, t + 3.82, sd * 2.97, 6.0, 0.13, 0.05, '#f2ead8');
        box(sd * 2.97, t + 3.82, 0, 0.05, 0.13, 6.0, '#f2ead8');
      }
      box(0, t + 5.6, 0, 3.2, 2.2, 3.2, '#5a3020');
      pyr(0, t + 7.6, 0, 5.8, 1.6, 5.8, '#7d8790');
      for (const sd of [-1, 1]) {
        box(0, t + 7.3, sd * 2.05, 4.2, 0.3, 0.05, '#b3261e');
        box(sd * 2.05, t + 7.3, 0, 0.05, 0.3, 4.2, '#b3261e');
      }
      b('pk-gold', ILAM_GEO.cone8, lam('#d9a92e', { emissive: '#3a2a00' })).add(M(Q, ry, 0, t + 9.0, 0, 0.7, 2.2, 0.7));
      // stone steps down to the water on the side facing Lakeside, with
      // doongas tied up along the shore either side of them
      for (let k = 0; k < 5; k++) box(F * (11.5 + k * 0.8), y - 1, 0, 0.85, 1.6 - k * 0.3, 3, '#c9c2b2');
      for (const sd of [-1, 1]) for (let k = 0; k < 4; k++)
        doonga(F * (17 + (k % 2) * 0.4), y - 0.12, sd * (3 + k * 1.35), BOAT[(k * 2 + (sd > 0 ? 1 : 4)) % BOAT.length], (k % 2 ? 0.06 : -0.05));
      for (const sd of [-1, 1]) doonga(sd * 3 + F * 4, y - 0.12, sd * 14.5, BOAT[sd > 0 ? 2 : 6], Math.PI / 2 + sd * 0.4);
      return true;
    }
    case 'peace': {
      // Across the lake two forested hills rise straight out of the water: on
      // the nearer one the World Peace Pagoda (Shanti Stupa), a white dome on
      // two round terraces with a golden Buddha in a gilt niche facing the
      // lake and a gilt spire; on the higher one behind it, Pumdikot and its
      // great standing statue of Shiva. Both are built big enough to read from
      // the road and stay in view the whole way along.
      const { terrainH, setChunk, chunkOf } = api;
      if (!terrainH) return true;
      const cr = Math.cos(ry), sr = Math.sin(ry);
      const at = (w, lz = 0) => { const lx = away * w; return { x: Q.x + lx * cr + lz * sr, y: 0, z: Q.z - lx * sr + lz * cr }; };
      let shore = 320;
      for (let w = 60; w <= 900; w += 10) { const p = at(w); if (terrainH(p.x, p.z) > lakeY - 0.3) { shore = w; break; } }
      setChunk(-1);
      const forest = ['#2f5a2a', '#36652f', '#2a4f27', '#3f6e34'];
      // a hill: a rounded peak with a small level top, dotted with trees
      const hill = (H0, rad, H, R) => {
        b('pk-hill', POKHARA_GEO.hill, lam('#ffffff', { flatShading: true, side: THREE.DoubleSide }), false).add(M(H0, ry, 0, lakeY - 3, 0, rad, H + 3, rad, 0, 0, R * 3), col('#46703c'));
        for (let k = 0; k < 70; k++) {
          const a = k * 2.399 + R, q = 0.2 + ((k * 37) % 70) / 70 * 0.75, s = 9 + (k % 5) * 2.5;
          b('pk-sph', G.sph, tint, false).add(M(H0, ry, Math.cos(a) * q * rad, lakeY - 3 + hillY(q) * (H + 3) + s * 0.1, Math.sin(a) * q * rad, s, s * 0.8, s), col(forest[k % 4]));
        }
        return lakeY + H;
      };
      // the stupa's hill comes down to the water's edge
      const T = at(shore + 120);
      const y0 = hill(T, 250, 135, 0.3) + 0.3, S = 2.0, white = '#f6f4ee';
      const C = (lx, y, lz, sx, sy, sz, c) => b('pk-c24', POKHARA_GEO.cyl24, tint).add(M(T, ry, lx, y, lz, sx, sy, sz), col(c));
      C(0, y0 - 2, 0, 44 * S, 2.2, 44 * S, '#b7b0a2');
      C(0, y0, 0, 40 * S, 4 * S, 40 * S, white);
      C(0, y0 + 4 * S, 0, 31 * S, 4 * S, 31 * S, white);
      C(0, y0 + 3.6 * S, 0, 40.6 * S, 0.5 * S, 40.6 * S, '#d8c8a0');
      C(0, y0 + 7.6 * S, 0, 31.6 * S, 0.5 * S, 31.6 * S, '#d8c8a0');
      b('pk-dome', POKHARA_GEO.dome, tint).add(M(T, ry, 0, y0 + 8 * S, 0, 24 * S, 22 * S, 24 * S), col(white));
      const gold = lam('#d9a92e', { emissive: '#3a2a00' });
      const nx = F * 11.2 * S;
      b('il-box', G.box, tint).add(M(T, ry, nx, y0 + 8.5 * S, 0, 1.2 * S, 6.5 * S, 5 * S), col('#c99a2e'));
      b('pk-gold', ILAM_GEO.cone8, gold).add(M(T, ry, nx + F * 0.5 * S, y0 + 9 * S, 0, 2.6 * S, 4.6 * S, 2.6 * S));
      b('pk-sph', G.sph, tint).add(M(T, ry, nx + F * 0.5 * S, y0 + 13.6 * S, 0, 1.4 * S, 1.6 * S, 1.4 * S), col('#e0b23a'));
      b('il-box', G.box, tint).add(M(T, ry, 0, y0 + 18.6 * S, 0, 3.6 * S, 2.4 * S, 3.6 * S), col(white));
      for (let k = 0; k < 6; k++) C(0, y0 + (21 + k * 1.3) * S, 0, (3.2 - k * 0.35) * S, 0.7 * S, (3.2 - k * 0.35) * S, '#d9a92e');
      b('pk-gold', ILAM_GEO.cone8, gold).add(M(T, ry, 0, y0 + 28.8 * S, 0, 1.0 * S, 4 * S, 1.0 * S));

      // Pumdikot: the next hill up, further back and a little ahead, higher than
      // the stupa's. On top, a white domed temple with a red-pillared porch and
      // stairs up either side, and on its roof Shiva seated cross-legged on a
      // gilt lotus: pale blue skin, a tiger-skin wrap, long dark hair falling
      // down the back, the crescent moon in the piled-up hair, the right hand
      // raised beside the tall gilt trishul with its damaru, the left on the knee.
      const U = at(shore + 300, -320);
      const u0 = hill(U, 320, 215, 1.7) + 0.3, K = 8.5;   // drawn well over life size so it stands out on the ridge from the road
      // the temple and Shiva stand clear of the lake haze, so they read on the ridge from the road
      const clear = lam('#ffffff', { fog: false, emissive: '#3c3c3c' });
      const Cu = (lx, y, lz, sx, sy, sz, c) => b('pk-c24-pf', POKHARA_GEO.cyl24, clear).add(M(U, ry, lx, y, lz, sx, sy, sz), col(c));
      const bx = (lx, y, lz, sx, sy, sz, c, rx = 0, rz = 0, ry2 = 0) => b('il-boxC-pf', G.boxC, clear).add(M(U, ry, lx, y, lz, sx, sy, sz, rx, rz, ry2), col(c));
      const sp = (lx, y, lz, sx, sy, sz, c) => b('pk-sph-pf', G.sph, clear).add(M(U, ry, lx, y, lz, sx, sy, sz), col(c));
      const f = F;   // the statue and the porch face the lake and the road
      // the temple: a drum, a white dome, the porch with red pillars and a gable, stairs either side
      Cu(0, u0 - 2, 0, 50, 2, 50, '#b7b0a2');
      Cu(0, u0, 0, 34, 5, 34, '#f2ede2');
      Cu(0, u0 + 4.6, 0, 35, 0.5, 35, '#d9a92e');
      b('pk-dome-pf', POKHARA_GEO.dome, clear).add(M(U, ry, 0, u0 + 5, 0, 32, 10, 32), col('#f6f3ec'));
      bx(f * 17.5, u0 + 3, 0, 5, 6, 12, '#f4efe4');
      for (const z of [-5, -1.7, 1.7, 5]) b('il-cyl-pf', G.cyl, clear).add(M(U, ry, f * 20.2, u0, z, 0.7, 5.2, 0.7), col('#b3261e'));
      bx(f * 20.2, u0 + 5.5, 0, 1.2, 0.6, 12.4, '#d9a92e');
      b('il-prism-pf', ILAM_GEO.prism, clear).add(M(U, ry, f * 18.5, u0 + 5.8, 0, 12.4, 3.0, 5, 0, 0, Math.PI / 2), col('#e3a21a'));
      for (const sd of [-1, 1]) bx(f * 14, u0 + 3.6, sd * 12.5, 9, 0.6, 3, '#f0ebe0', 0, f * sd * 0.0, 0);
      for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) bx(f * (19 - k * 1.2), u0 + 0.5 + k * 1.0, sd * 12.5, 1.2, 1.0, 3, '#e8e2d6');
      // the gilt lotus seat on the roof
      const s0 = u0 + 10.8;
      Cu(0, s0 - 2.2 * K / 4.2, 0, 17 * K / 4.2, 2.4 * K / 4.2, 17 * K / 4.2, '#b08a3a');
      for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; sp(Math.cos(a) * 1.81 * K, s0 - 0.1 * K, Math.sin(a) * 1.81 * K, 0.67 * K, 0.38 * K, 0.67 * K, '#c99a2e'); }
      const skin = '#8fb2d4', skinD = '#7a9fc4', hair = '#26221f', tiger = '#b08a3a';
      // crossed legs, knees out to the sides, feet resting on the thighs
      bx(f * 0.25 * K, s0 + 0.3 * K, 0, 1.5 * K, 0.6 * K, 3.4 * K, skin);
      sp(f * 0.45 * K, s0 + 0.35 * K, 1.55 * K, 1.1 * K, 0.75 * K, 1.1 * K, skin);
      sp(f * 0.45 * K, s0 + 0.35 * K, -1.55 * K, 1.1 * K, 0.75 * K, 1.1 * K, skin);
      bx(f * 0.75 * K, s0 + 0.66 * K, 0.4 * K, 0.45 * K, 0.18 * K, 0.9 * K, skinD, 0, 0, 0.5);
      // tiger-skin wrap round the hips
      bx(0, s0 + 0.75 * K, 0, 1.5 * K, 0.6 * K, 2.3 * K, tiger);
      for (let k = -2; k <= 2; k++) bx(f * 0.76 * K, s0 + 0.75 * K, k * 0.4 * K, 0.02 * K, 0.5 * K, 0.08 * K, '#3a2a1a');
      // torso, chest and shoulders
      bx(0, s0 + 1.75 * K, 0, 1.0 * K, 1.6 * K, 1.7 * K, skin);
      sp(f * 0.1 * K, s0 + 2.3 * K, 0, 1.2 * K, 1.0 * K, 2.2 * K, skin);
      sp(0, s0 + 2.55 * K, 0.9 * K, 0.75 * K, 0.7 * K, 0.75 * K, skin);
      sp(0, s0 + 2.55 * K, -0.9 * K, 0.75 * K, 0.7 * K, 0.75 * K, skin);
      // serpent and rudraksha garland
      sp(f * 0.35 * K, s0 + 2.6 * K, 0, 0.5 * K, 0.22 * K, 1.3 * K, '#3d5a3a');
      bx(f * 0.52 * K, s0 + 2.05 * K, 0, 0.06 * K, 0.9 * K, 0.08 * K, '#5a3020');
      // neck, face, the long hair down the back and the piled jata with the crescent moon
      bx(0, s0 + 2.95 * K, 0, 0.32 * K, 0.35 * K, 0.32 * K, skin);
      sp(f * 0.08 * K, s0 + 3.45 * K, 0, 0.74 * K, 0.88 * K, 0.68 * K, skin);
      sp(-f * 0.24 * K, s0 + 3.58 * K, 0, 0.62 * K, 0.86 * K, 0.76 * K, hair);
      bx(-f * 0.35 * K, s0 + 2.5 * K, 0, 0.3 * K, 1.6 * K, 1.2 * K, hair);
      b('pk-cone-pf', ILAM_GEO.cone8, clear).add(M(U, ry, -f * 0.05 * K, s0 + 3.85 * K, 0, 0.5 * K, 0.7 * K, 0.5 * K), col(hair));
      sp(f * 0.08 * K, s0 + 4.15 * K, 0.15 * K, 0.06 * K, 0.18 * K, 0.22 * K, '#f2ead0');
      bx(f * 0.4 * K, s0 + 3.6 * K, 0, 0.02 * K, 0.08 * K, 0.08 * K, '#b3261e');   // the third eye
      // right arm: upper arm down from the shoulder, forearm up, hand by the trishul
      bx(f * 0.05 * K, s0 + 2.05 * K, 1.25 * K, 0.36 * K, 0.95 * K, 0.36 * K, skin, 0, 0, 0);
      bx(f * 0.35 * K, s0 + 2.0 * K, 1.55 * K, 0.32 * K, 0.85 * K, 0.32 * K, skin, -f * 0.9, 0, 0);
      sp(f * 0.6 * K, s0 + 2.3 * K, 1.75 * K, 0.36 * K, 0.36 * K, 0.36 * K, skin);
      // left arm down to the hand resting on the knee
      bx(f * 0.05 * K, s0 + 2.05 * K, -1.25 * K, 0.36 * K, 0.95 * K, 0.36 * K, skin);
      bx(f * 0.4 * K, s0 + 1.35 * K, -1.45 * K, 0.32 * K, 0.85 * K, 0.32 * K, skin, f * 0.9, 0, 0);
      sp(f * 0.75 * K, s0 + 1.0 * K, -1.55 * K, 0.36 * K, 0.3 * K, 0.4 * K, skin);
      // the trishul, planted beside him and rising well above his head, with the damaru tied on
      const tz = 1.95 * K, tx = f * 0.6 * K;
      b('il-cyl-pf', G.cyl, clear).add(M(U, ry, tx, s0 - 0.5, tz, 0.12 * K, 5.6 * K, 0.12 * K), col('#3a3530'));
      bx(tx, s0 + 5.1 * K, tz, 0.12 * K, 0.12 * K, 0.9 * K, '#d9a92e');
      bx(tx, s0 + 5.55 * K, tz, 0.12 * K, 0.9 * K, 0.12 * K, '#d9a92e');
      for (const sd of [-1, 1]) bx(tx, s0 + 5.45 * K, tz + sd * 0.42 * K, 0.1 * K, 0.75 * K, 0.1 * K, '#d9a92e', sd * 0.15);
      for (const sd of [-1, 1]) b('pk-cone-pf', ILAM_GEO.cone8, clear).add(M(U, ry, tx + f * 0.25 * K, s0 + 4.4 * K, tz, 0.4 * K, 0.3 * K, 0.4 * K, sd > 0 ? 0 : Math.PI), col('#b3261e'));
      setChunk(chunkOf(d));
      return true;
    }
    case 'lgate': {
      // the welcome gate over the road: two pillars under little pagoda roofs, the board across
      const y = gy(0, 0);
      for (const x of [-10.2, 10.2]) {
        box(x, y, 0, 1.4, 7.2, 1.4, '#f3e2bd');
        box(x, y, 0, 1.7, 0.6, 1.7, '#7a4a2a');
        pyr(x, y + 7.2, 0, 2.6, 1.3, 2.6, '#b3261e');
        cone(x, y + 8.4, 0, 0.3, 0.8, 0.3, '#d9a92e');
      }
      boxC(0, y + 6.3, 0, 19.2, 1.9, 0.4, '#7a4a2a');
      const opts = { w: 1024, h: 192, bg: '#b3261e', fg: '#ffffff', size: 84, ty: 0.32, sub: 'LAKESIDE  POKHARA', subSize: 62, border: '#d9a92e' };
      sign('pk-gate', 'WELCOME TO', opts, 0, y + 6.3, 0.22, 18.6, 1.75, 0);
      sign('pk-gate', 'WELCOME TO', opts, 0, y + 6.3, -0.22, 18.6, 1.75, Math.PI);
      return true;
    }
    case 'pgfield': {
      // the paragliding landing field below Sarangkot: a mown field, a windsock,
      // a sign, and canopies laid out on the grass by pilots packing up
      const L = 70, D = 46, cx = away * (D / 2 + 1.5);
      const top = plinth(cx, 0, D, L, 0.08, '#79a955');
      cyl(away * 4, top, -L / 2 + 6, 0.08, 6, 0.08, '#d8d8d8');
      cone(away * 4 + 0, top + 5.6, -L / 2 + 7.2, 0.5, 2.4, 0.5, '#f26a1b', Math.PI / 2 - 0.15);
      cyl(0, top, 6, 0.1, 2.6, 0.1, '#555555');
      cyl(0, top, 10, 0.1, 2.6, 0.1, '#555555');
      sign('pk-pg', 'PARAGLIDING LANDING', { w: 1024, h: 192, bg: '#1f5fd1', fg: '#ffffff', size: 92, border: '#f2b705' }, F * 0.06, top + 2.1, 8, 4.6, 0.86, faceRy);
      for (const [x, z, c, a] of [[16, -12, '#f2b705', 0.4], [28, 6, '#c8322d', -0.3], [20, 20, '#1f5fd1', 1.1], [34, -22, '#2f8f4e', 0.2]]) {
        boxC(away * x, top + 0.06, z, 2.6, 0.08, 10, c, 0, 0, a);
        boxC(away * (x + 0.6), top + 0.07, z, 1.2, 0.08, 10.2, '#ffffff', 0, 0, a);
      }
      return true;
    }
    case 'tsign': {
      // brown tourist direction sign
      const y = gy(0, 0);
      for (const z of [-1.6, 1.6]) cyl(0, y, z, 0.1, 2.6, 0.1, '#5a5a5a');
      sign('pk-ts' + s.txt, s.txt, { w: 1024, h: 160, bg: '#6b3b1f', fg: '#ffffff', size: 76, border: '#f0e6d0' }, F * 0.06, y + 2.2, 0, 3.8, 0.62, faceRy);
      return true;
    }
    case 'dam': {
      // Pardi Dam at Damside, where Phewa drains out: a concrete barrage running
      // out from the shore with sluice gate towers and a railing
      const y = gy(F * 1.0, 0), top = y - 0.4, len = 70;
      const x0 = F * 1.0;
      box(x0 + away * len / 2, lakeY - 3, 0, len, top - lakeY + 3, 5, '#b9b4a8');
      box(x0 + away * len / 2, top, 2.3, len, 0.9, 0.12, '#6b6b6b');
      box(x0 + away * len / 2, top, -2.3, len, 0.9, 0.12, '#6b6b6b');
      for (let k = 0; k < 6; k++) {
        const x = x0 + away * (12 + k * 10);
        box(x, top, 0, 2.4, 3.2, 3.6, '#d8d3c6');
        box(x, lakeY - 1.5, 2.6, 4.6, 2.2, 0.3, '#4f5a63');
      }
      return true;
    }
  }
  return false;
}

// Boats rowing on the lake and paragliders circling over it and over the
// ridges. step(dt, camera position) moves them.
export function makeLakeLife(info, api, R) {
  const { trackPos, terrainH, lakeY, SEG, lam } = api;
  const g = new THREE.Group();
  const boats = [], gliders = [];
  const P = { x: 0, y: 0, z: 0, h: 0 };
  const hullMats = BOAT.map(c => lam(c));
  const wood = lam('#5a3a22'), shirt = [lam('#c8322d'), lam('#1f5fd1'), lam('#f2b705'), lam('#e8e4da')];
  const body = new THREE.BoxGeometry(0.45, 0.75, 0.3).translate(0, 0.37, 0);
  const oar = new THREE.BoxGeometry(0.06, 0.06, 2.6);
  const head = new THREE.SphereGeometry(0.15, 8, 6);
  for (let k = 0; k < 12; k++) {
    const i = Math.floor(info.N * (0.05 + k * 0.075 + R() * 0.04)), off = -(3.6 + R() * 11);
    let ok = true;
    for (const dd of [-45, 0, 45]) { trackPos((i + dd) * SEG, off, P); if (terrainH(P.x, P.z) > lakeY - 1.5) ok = false; }
    if (!ok) continue;
    const b = new THREE.Group();
    b.add(new THREE.Mesh(POKHARA_GEO.hull, hullMats[k % hullMats.length]));
    const inner = new THREE.Mesh(POKHARA_GEO.hull, wood); inner.scale.set(0.88, 0.1, 0.78); inner.position.y = 0.42; b.add(inner);
    const rower = new THREE.Mesh(body, shirt[k % 4]); rower.position.set(0.6, 0.45, 0); b.add(rower);
    const hd = new THREE.Mesh(head, lam('#5a3a28')); hd.position.set(0.6, 1.32, 0); b.add(hd);
    const oars = new THREE.Mesh(oar, wood); oars.position.set(0.9, 0.85, 0); b.add(oars);
    // passengers on some boats
    if (k % 2) { const p2 = new THREE.Mesh(body, shirt[(k + 1) % 4]); p2.position.set(-1.3, 0.45, 0); b.add(p2); const h2 = new THREE.Mesh(head, lam('#3a2a20')); h2.position.set(-1.3, 1.32, 0); b.add(h2); }
    b.traverse(o => { o.castShadow = false; });
    g.add(b);
    boats.push({ b, oars, i, off, amp: 25 + R() * 25, w: 0.012 + R() * 0.01, ph: R() * 6.28 });
  }
  // paraglider: an arched canopy, lines, and the pilot hanging below
  const canopyGeo = new THREE.CylinderGeometry(5.5, 5.5, 2.6, 12, 1, true, Math.PI - 1.0, 2.0).rotateX(Math.PI / 2).translate(0, -5.5, 0);
  const lineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-4.6, -2.5, 0), new THREE.Vector3(-0.45, -6.4, 0), new THREE.Vector3(4.6, -2.5, 0), new THREE.Vector3(0.45, -6.4, 0),
    new THREE.Vector3(-2.4, -0.5, 0.6), new THREE.Vector3(-0.45, -6.4, 0), new THREE.Vector3(2.4, -0.5, 0.6), new THREE.Vector3(0.45, -6.4, 0),
    new THREE.Vector3(-2.4, -0.5, -0.8), new THREE.Vector3(-0.45, -6.4, 0), new THREE.Vector3(2.4, -0.5, -0.8), new THREE.Vector3(0.45, -6.4, 0),
  ]);
  const lineMat = new THREE.LineBasicMaterial({ color: 0x333333 });
  // the pilot sits upright in the harness under the canopy, feet forward, hands up on the brakes
  const part = (g, c, x, y, z, rx = 0) => {
    g.rotateX(rx).translate(x, y, z);
    const col = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) { a[k * 3] = col.r; a[k * 3 + 1] = col.g; a[k * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    g.deleteAttribute('uv');
    return g;
  };
  const pilot = (jacket, helmet) => {
    const P = 1.5, Y = -8.2;   // drawn half again life size so the figure reads from the road
    const g = mergeGeometries([
      part(new THREE.BoxGeometry(0.5, 0.3, 0.95), '#2b2f36', 0, Y - 0.1, -0.05),                    // harness seat and back protector
      part(new THREE.BoxGeometry(0.44, 0.62, 0.28), jacket, 0, Y + 0.38, -0.12, -0.15),             // torso
      part(new THREE.SphereGeometry(0.13, 8, 6), '#c69a76', 0, Y + 0.84, -0.08),                    // face
      part(new THREE.SphereGeometry(0.16, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.6), helmet, 0, Y + 0.86, -0.1),   // helmet
      part(new THREE.BoxGeometry(0.15, 0.15, 0.48), '#2a3550', -0.11, Y + 0.05, 0.36),              // thighs, forward
      part(new THREE.BoxGeometry(0.15, 0.15, 0.48), '#2a3550', 0.11, Y + 0.05, 0.36),
      part(new THREE.BoxGeometry(0.13, 0.46, 0.13), '#2a3550', -0.11, Y - 0.16, 0.6),               // shins hanging
      part(new THREE.BoxGeometry(0.13, 0.46, 0.13), '#2a3550', 0.11, Y - 0.16, 0.6),
      part(new THREE.BoxGeometry(0.14, 0.1, 0.2), '#1d1d1d', -0.11, Y - 0.42, 0.65),                // boots
      part(new THREE.BoxGeometry(0.14, 0.1, 0.2), '#1d1d1d', 0.11, Y - 0.42, 0.65),
      part(new THREE.BoxGeometry(0.1, 0.55, 0.1), jacket, -0.3, Y + 0.78, -0.05, 0.25),             // arms up to the brake lines
      part(new THREE.BoxGeometry(0.1, 0.55, 0.1), jacket, 0.3, Y + 0.78, -0.05, 0.25),
      part(new THREE.SphereGeometry(0.06, 6, 4), '#1d1d1d', -0.31, Y + 1.06, 0.02),                 // gloves
      part(new THREE.SphereGeometry(0.06, 6, 4), '#1d1d1d', 0.31, Y + 1.06, 0.02),
    ]);
    g.translate(0, -Y, 0).scale(P, P, P).translate(0, Y + 0.4, 0);
    return g;
  };
  const pilotMat = lam('#ffffff', { vertexColors: true });
  const JACKET = ['#c8322d', '#1f5fd1', '#f2b705', '#2f8f4e', '#e0662a', '#3a3a3a'], HELMET = ['#ffffff', '#f2b705', '#c8322d', '#1d1d1d'];
  const pilotGeos = JACKET.map((c, k) => pilot(c, HELMET[k % HELMET.length]));
  const CAN = ['#c8322d', '#f2b705', '#1f5fd1', '#e0662a', '#2f8f4e', '#c03a8a', '#f4f1ea', '#2a9fb8'];
  const canMats = CAN.map(c => lam(c, { side: THREE.DoubleSide }));
  for (let k = 0; k < 16; k++) {
    // most circle over the lake and the Sarangkot side ahead, a few drift down toward the landing field
    const low = k < 3;
    const i = low ? info.field + ((R() * 60 - 30) | 0) : Math.floor(info.N * (0.1 + R() * 0.85));
    const off = low ? 6 + R() * 6 : (R() < 0.6 ? -(8 + R() * 30) : 10 + R() * 40);
    trackPos(i * SEG, off, P);
    const q = new THREE.Group();
    q.add(new THREE.Mesh(canopyGeo, canMats[k % canMats.length]));
    q.add(new THREE.LineSegments(lineGeo, lineMat));
    q.add(new THREE.Mesh(pilotGeos[k % pilotGeos.length], pilotMat));
    g.add(q);
    gliders.push({ q, x: P.x, z: P.z, base: lakeY + (low ? 45 + R() * 50 : 110 + R() * 300), rad: 45 + R() * 70, sp: 9 + R() * 3, a: R() * 6.28, sgn: R() < 0.5 ? -1 : 1, bob: R() * 6.28 });
  }
  let t = 0;
  const step = (dt, cam) => {
    t += dt;
    for (const o of boats) {
      const dc = o.i * SEG + Math.sin(t * o.w * 6.28 / 6 + o.ph) * o.amp * SEG / 1.2;
      trackPos(dc, o.off, P);
      const dx = P.x - cam.x, dz = P.z - cam.z;
      o.b.visible = dx * dx + dz * dz < 650 * 650;
      if (!o.b.visible) continue;
      const fwd = Math.cos(t * o.w * 6.28 / 6 + o.ph) >= 0;
      o.b.position.set(P.x, lakeY - 0.12 + Math.sin(t * 1.3 + o.ph) * 0.04, P.z);
      o.b.rotation.y = Math.PI / 2 - P.h + (fwd ? 0 : Math.PI);
      o.oars.rotation.y = Math.sin(t * 2.2 + o.ph) * 0.5;
      o.oars.rotation.x = Math.max(0, Math.sin(t * 2.2 + o.ph + 1.2)) * 0.25;
    }
    for (const o of gliders) {
      o.a += o.sgn * o.sp / o.rad * dt;
      const x = o.x + Math.cos(o.a) * o.rad, z = o.z + Math.sin(o.a) * o.rad;
      const dx = x - cam.x, dz = z - cam.z;
      o.q.visible = dx * dx + dz * dz < 1100 * 1100;
      if (!o.q.visible) continue;
      o.q.position.set(x, o.base + Math.sin(t * 0.13 + o.bob) * 25, z);
      // flying along the circle, the canopy's chord along the direction of travel, banked into the turn
      const fx = -Math.sin(o.a) * o.sgn, fz = Math.cos(o.a) * o.sgn;
      o.q.rotation.set(0, Math.atan2(fx, fz), -o.sgn * 0.22, 'YXZ');
    }
  };
  return { g, step };
}

// The Annapurna range as Pokhara sees it across the lake, west to east:
// Dhaulagiri far off, the broad snow dome of Annapurna South with Hiunchuli
// in front, then Machhapuchhre, nearest and sharpest of all, its summit split
// into the two points of the fish tail, then Annapurna III, IV and II and
// Lamjung Himal. Green foothills run in front of the snow wall. One mesh on a
// ring around the camera; angles are from north, east positive.
const PEAKS = [
  // [degrees from north, distance m, height m, base radius m, steepness]
  [-55, 3400, 470, 700, 1.0],   // Dhaulagiri
  [-26, 3100, 650, 900, 0.9],   // Annapurna South: a broad snow massif
  [-14, 2850, 530, 520, 1.0],   // Hiunchuli
  [17, 3200, 610, 700, 1.0],    // Annapurna III
  [27, 3300, 590, 650, 1.0],    // Annapurna IV
  [37, 3380, 650, 800, 0.95],   // Annapurna II
  [50, 3350, 530, 700, 1.0],    // Lamjung Himal
];
const FISH = [6, 3200, 830, 520];   // Machhapuchhre, in line with the rest of the range
const clamp01 = v => Math.max(0, Math.min(1, v));
// Machhapuchhre's skyline, metres across the view (east positive) to height, for a 700 m peak
const FISH_LINE = [[-620, 300], [-420, 360], [-300, 395], [-250, 410], [-200, 400], [-150, 470], [-60, 620], [0, 700],
  [48, 622], [88, 660], [140, 588], [130, 540], [180, 520], [240, 500], [300, 450], [440, 400], [620, 330]];
function fishLine(u) {
  for (let k = 1; k < FISH_LINE.length; k++) if (u <= FISH_LINE[k][0]) {
    const [u0, h0] = FISH_LINE[k - 1], [u1, h1] = FISH_LINE[k];
    return h0 + (h1 - h0) * (u - u0) / (u1 - u0);
  }
  return 0;
}
export function makeAnnapurna(haze) {
  const A0 = -Math.PI / 2 - 1.25, A1 = -Math.PI / 2 + 1.25, NA = 480, RH0 = 1500, RH1 = 3500, NR = 110;
  // rows: coarse across the foothills, fine through the snow range
  const rowRho = j => j <= 20 ? RH0 + 1100 * j / 20 : 2600 + 900 * (j - 20) / (NR - 20);
  const P = PEAKS.map(([d, r, h, rad, k]) => { const a = -Math.PI / 2 + d * Math.PI / 180; return { x: Math.cos(a) * r, z: Math.sin(a) * r, h, rad, k, a }; });
  const fa = -Math.PI / 2 + FISH[0] * Math.PI / 180, fx = Math.cos(fa) * FISH[1], fz = Math.sin(fa) * FISH[1];
  // tangent (east) and radial (away) directions at Machhapuchhre
  const tx = -Math.sin(fa), tz = Math.cos(fa), rx = Math.cos(fa), rz = Math.sin(fa);
  const pyramid = (dx, dz, rot, rad) => {
    // faceted: an L1.3 distance in a rotated frame gives sharp aretes between flat faces
    const c = Math.cos(rot), s = Math.sin(rot), u = Math.abs(dx * c + dz * s), v = Math.abs(-dx * s + dz * c);
    return Math.pow(Math.pow(u, 1.3) + Math.pow(v, 1.3), 1 / 1.3) / rad;
  };
  const H = (x, z, a, rho) => {
    let h = 0;
    // the snow wall linking the summits
    const wall = Math.max(0, 1 - Math.abs(rho - 3200) / 380) * clamp01((1.05 - Math.abs(a + Math.PI / 2 - 0.0)) * 4);
    h = Math.max(h, wall * (420 + 45 * Math.abs(Math.sin(a * 63)) + 40 * Math.sin(a * 23) + 25 * Math.abs(Math.sin(a * 151 + 1))));
    for (const p of P) {
      const d = pyramid(x - p.x, z - p.z, p.a * 3, p.rad);
      if (d < 1) h = Math.max(h, p.h * Math.pow(1 - d, p.k));
    }
    // Machhapuchhre as Pokhara sees it: one sharp, nearly symmetric pyramid.
    // Just right of the summit a small notch and a slightly lower second point,
    // the fish's tail; a bump on the long left ridge; a broad buttress shoulder
    // on the right before the ridge runs on into the range. The skyline comes
    // from that silhouette (across the view), and the front and back faces
    // fall away steeply from it.
    const du = (x - fx) * tx + (z - fz) * tz, dv = (x - fx) * rx + (z - fz) * rz;
    if (Math.abs(du) < 620 && Math.abs(dv) < 600) {
      // fluted snow ribs running down the faces, fading out at the crest
      const fall = Math.abs(dv) * 1.45;
      const top = fishLine(du) * FISH[2] / 700 - fall + Math.min(1, fall / 60) * 14 * Math.abs(Math.sin(du / 38 + dv / 90));
      if (top > h) h = top;
    }
    // foothills in front: rolling green ridges
    // big dark green foothills in front, hiding the lower slopes of the snow wall
    const fb = Math.sin(Math.PI * clamp01((rho - RH0) / 1000));
    h = Math.max(h, fb * (190 + 55 * Math.sin(a * 9 + 1) + 35 * Math.sin(a * 31) + 15 * Math.sin(a * 83)));
    // rugged surface
    h += h * 0.035 * Math.sin(x / 47 + z / 61) * Math.sin(x / 31 - z / 23);
    return h;
  };
  const pos = [];
  for (let j = 0; j <= NR; j++) for (let i = 0; i <= NA; i++) {
    const a = A0 + (A1 - A0) * i / NA, rho = rowRho(j);
    const x = Math.cos(a) * rho, z = Math.sin(a) * rho;
    const edge = i === 0 || i === NA || j === 0 || j === NR;
    pos.push(x, (edge ? -80 : H(x, z, a, rho)) - 40, z);
  }
  const idx = [];
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) {
    const p = j * (NA + 1) + i, q = p + NA + 1;
    idx.push(p, p + 1, q, p + 1, q + 1, q);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // The light is baked in, the way the range looks on a clear morning from
  // Lakeside: the sun low in the south-east, so the faces turned toward it are
  // brilliant white and the ones turned away fall into blue-grey shadow, with
  // thin dark rock ribs on the steep faces where snow cannot hold.
  const pp = g.attributes.position, nn = g.attributes.normal, cols = new Float32Array(pp.count * 3);
  const L = new THREE.Vector3(0.62, 0.55, 0.56).normalize();   // east, up, toward the viewer (south)
  const snowLit = new THREE.Color('#ffffff'), snowShade = new THREE.Color('#9fb3cf');
  const rockLit = new THREE.Color('#7d7b78'), rockShade = new THREE.Color('#38404d');
  const hillLit = new THREE.Color('#47683f'), hillShade = new THREE.Color('#223826');
  const c = new THREE.Color(), lit = new THREE.Color(), dark = new THREE.Color(), n = new THREE.Vector3();
  for (let v = 0; v < pp.count; v++) {
    const x = pp.getX(v), y = pp.getY(v) + 40, z = pp.getZ(v), rho = Math.hypot(x, z);
    n.set(nn.getX(v), nn.getY(v), nn.getZ(v));
    if (n.y < 0) n.negate();
    const ny = n.y, sunK = clamp01(0.15 + n.dot(L) * 1.1);
    const line = 320 + 30 * Math.sin(x / 90 + z / 130);
    // rock shows on the steepest faces, and as narrow ribs running down them
    const rib = Math.sin(x / 19 + z / 27 + y / 41) * Math.sin(x / 53 - z / 37);
    const rocky = y > line && (ny < 0.38 || (ny < 0.62 && rib > 0.45));
    if (y > line && !rocky) { lit.copy(snowLit); dark.copy(snowShade); }
    else if (y > line - 25 && rho > 2500) { lit.copy(rockLit); dark.copy(rockShade); }
    else { lit.copy(hillLit).multiplyScalar(0.9 + 0.12 * Math.sin(x / 40)); dark.copy(hillShade); }
    c.copy(dark).lerp(lit, sunK);
    // distance haze: a touch on the snow, more on the foothills
    c.lerp(haze, y > line ? 0.04 + clamp01((rho - 2600) / 900) * 0.1 : 0.15 + clamp01((rho - RH0) / 1000) * 0.25);
    cols[v * 3] = c.r; cols[v * 3 + 1] = c.g; cols[v * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
}
