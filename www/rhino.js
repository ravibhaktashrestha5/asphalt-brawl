// A greater one-horned rhino, sculpted from deformed spheres and tubes:
// barrel body with the deep skin folds behind the shoulder and in front of
// the hips, lumpy grey-brown hide, a long low head with one short dark horn,
// tube ears, short thick legs with fold rings, and a thin tasselled tail.
// Built once; head points to -z, feet on y = 0. All parts carry vertex colours.
import * as THREE from './vendor/three.module.min.js';

const SKIN = new THREE.Color('#7f756d'), FOLD = new THREE.Color('#463f3a'), BELLY = new THREE.Color('#8f857c');
const HORN = new THREE.Color('#3a332d'), EYE = new THREE.Color('#141110'), NAIL = new THREE.Color('#a59a8a'), EARIN = new THREE.Color('#5a4a44');

// cheap smooth-ish value noise for the lumpy hide
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const l = (a, b, t) => a + (b - a) * t, h = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v), l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
// piecewise-linear profile through [t, ...values] keys
function profile(keys, t) {
  if (t <= keys[0][0]) return keys[0].slice(1);
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const a = keys[i - 1], b = keys[i], f = (t - a[0]) / (b[0] - a[0]), s = f * f * (3 - 2 * f);
    return a.slice(1).map((v, k) => v + (b[k + 1] - v) * s);
  }
  return keys[keys.length - 1].slice(1);
}
const groove = (t, t0, wdt) => Math.exp(-(((t - t0) / wdt) ** 2));

// Deform a sphere into a body of revolution with a varying elliptical section.
// keys: [t (-1 front .. 1 back), halfWidth, halfHeight, centreY]; z spans len.
function shapedSphere(keys, len, ws, hs, opts = {}) {
  const g = new THREE.SphereGeometry(1, ws, hs).rotateX(Math.PI / 2);   // poles on z
  const p = g.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = z;
    const r = Math.hypot(x, y) || 1e-6, dx = x / r, dy = y / r;
    const [hw, hh, cy] = profile(keys, t);
    // round caps over the last stretch at each end
    const e = Math.max(0, (Math.abs(t) - 0.8) / 0.2), cap = Math.sqrt(Math.max(0, 1 - e * e));
    let rad = 1, fold = 0;
    if (opts.folds) for (const [t0, depth, wdt, vert] of opts.folds) {
      // vertical folds run down the sides; the shoulder fold fades out on the spine
      const k = groove(t, t0, wdt) * (vert ? Math.min(1, 1.3 - dy) : 1);
      rad -= depth * k; fold = Math.max(fold, k);
    }
    const bump = opts.lumps ? (noise(x * 6, y * 6, z * 9) - 0.5) * opts.lumps : 0;
    rad += bump;
    const sx = dx * hw * cap * rad, sy = dy * hh * cap * rad * (dy < 0 && opts.belly ? opts.belly : 1);
    p.setXYZ(i, sx, cy + sy, t * len / 2);
    let c;
    if (opts.paint) c = opts.paint(t, dx, dy);
    else {
      c = SKIN.clone();
      if (dy < -0.4 && opts.belly) c.lerp(BELLY, 0.5);
      c.lerp(FOLD, Math.min(1, fold * 1.1));
    }
    const m = 0.88 + noise(x * 9 + 3, y * 9, z * 14) * 0.24;
    col.push(c.r * m, c.g * m, c.b * m);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
function painted(g, c) {
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
function merge(parts) {
  const geos = parts.map(g => (g.index ? g.toNonIndexed() : g));
  let n = 0; for (const g of geos) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const g of geos) {
    if (!g.attributes.normal) g.computeVertexNormals();
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3);
    o += g.attributes.position.count;
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  m.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  m.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return m;
}

let built = null;
export function rhinoGeo() {
  if (built) return built;
  // body, 2.9 m long, shoulder about 1.8 m. Folds: neck rings, behind the shoulder, before the hips.
  const body = shapedSphere([
    [-1, 0.36, 0.40, 1.28], [-0.75, 0.50, 0.56, 1.28], [-0.4, 0.62, 0.66, 1.2], [0, 0.68, 0.62, 1.16],
    [0.45, 0.66, 0.63, 1.2], [0.8, 0.54, 0.56, 1.24], [1, 0.32, 0.36, 1.26],
  ], 2.9, 56, 36, { folds: [[-0.86, 0.06, 0.035, 0], [-0.74, 0.045, 0.03, 0], [-0.3, 0.075, 0.04, 1], [0.5, 0.07, 0.04, 1]], lumps: 0.05, belly: 0.9 });
  const tail = painted(new THREE.CylinderGeometry(0.035, 0.05, 0.55, 6).translate(0, -0.27, 0).rotateX(0.18).translate(0, 1.55, 1.42), SKIN.clone().multiplyScalar(0.8));
  const tuft = painted(new THREE.ConeGeometry(0.07, 0.16, 6).rotateX(Math.PI).translate(0, 1.0, 1.5), FOLD);
  const BODY = merge([body, tail, tuft]);

  // head, about 0.95 m from the poll to the hooked upper lip, hanging forward and down
  const skull = shapedSphere([
    [-1, 0.13, 0.12, -0.16], [-0.75, 0.19, 0.17, -0.08], [-0.3, 0.23, 0.21, 0.0], [0.3, 0.26, 0.26, 0.04], [0.8, 0.27, 0.29, 0.05], [1, 0.2, 0.22, 0.05],
  ], 0.95, 32, 22, { folds: [[0.72, 0.05, 0.05, 0]], lumps: 0.035 });
  skull.translate(0, 0, -0.47);   // back of the head at z = 0, snout at z = -0.95
  const horn = painted(new THREE.ConeGeometry(0.13, 0.36, 10).translate(0, 0.18, 0).rotateX(-0.25).translate(0, 0.06, -0.8), HORN);
  const ears = [-1, 1].map(s => painted(new THREE.CylinderGeometry(0.075, 0.045, 0.24, 8, 1, true).translate(0, 0.12, 0)
    .rotateZ(-s * 0.45).rotateX(0.35).translate(s * 0.16, 0.22, -0.05), EARIN));
  const eyes = [-1, 1].map(s => painted(new THREE.SphereGeometry(0.03, 6, 4).translate(s * 0.243, 0.06, -0.42), EYE));
  const HEAD = merge([skull, horn, ...ears, ...eyes]);

  // leg: pivot at the hip (y = 0), down 0.9 m to the sole, with fold rings and three toenails
  const lp = [];
  const legR = [[0.2, 0.15], [0.2, 0.0], [0.16, -0.25], [0.17, -0.33], [0.145, -0.42], [0.14, -0.7], [0.152, -0.78], [0.18, -0.86], [0.175, -0.9]];
  for (const [r, y] of legR) lp.push(new THREE.Vector2(r, y));
  lp.unshift(new THREE.Vector2(0.001, 0.18)); lp.push(new THREE.Vector2(0.001, -0.9));
  const lathe = new THREE.LatheGeometry(lp.reverse(), 14);
  const lpos = lathe.attributes.position, lcol = [];
  for (let i = 0; i < lpos.count; i++) {
    const y = lpos.getY(i), ring = Math.abs(y + 0.3) < 0.05 || Math.abs(y + 0.74) < 0.04 ? 0.6 : 0;
    const m = 0.88 + noise(lpos.getX(i) * 12, y * 12, lpos.getZ(i) * 12) * 0.24;
    const c = SKIN.clone().lerp(FOLD, ring); lcol.push(c.r * m, c.g * m, c.b * m);
  }
  lathe.setAttribute('color', new THREE.Float32BufferAttribute(lcol, 3));
  lathe.computeVertexNormals();
  const nails = [-0.09, 0, 0.09].map(x => painted(new THREE.SphereGeometry(0.05, 6, 4).scale(1, 0.7, 1).translate(x, -0.87, -0.15), NAIL));
  const LEG = merge([lathe, ...nails]);

  built = {
    body: BODY, head: HEAD, leg: LEG,
    headAt: [0, 1.42, -1.32], headTilt: -0.42,
    legs: [[0.34, 0.86, -0.8], [-0.34, 0.86, -0.8], [0.36, 0.86, 0.88], [-0.36, 0.86, 0.88]],
  };
  return built;
}
export const RHINO_GEOS = () => { const g = rhinoGeo(); return [g.body, g.head, g.leg]; };

// Chital, the spotted deer of Chitwan: rufous coat with rows of white spots,
// a dark stripe down the spine, white belly and rump, long thin legs.
// About 0.9 m at the shoulder and 1.5 m nose to tail. Head points to -z,
// feet on y = 0. The neck pivots at its base so it can drop to graze, and the
// head pivots at the top of the neck. Stags carry three-tined antlers.
const COAT = new THREE.Color('#a95f2c'), STRIPE = new THREE.Color('#4e2a14'), WHITE = new THREE.Color('#efe6d8');
const MUZZLE = new THREE.Color('#2a1d16'), HOOF = new THREE.Color('#1e1915'), ANTLER = new THREE.Color('#7a654c');
const fract = v => v - Math.floor(v);
let deerBuilt = null;
export function deerGeo() {
  if (deerBuilt) return deerBuilt;
  const LEN = 1.15;
  const body = shapedSphere([
    [-1, 0.09, 0.11, 0.74], [-0.7, 0.15, 0.19, 0.73], [-0.2, 0.165, 0.2, 0.71], [0.3, 0.155, 0.19, 0.71],
    [0.75, 0.15, 0.19, 0.73], [1, 0.08, 0.1, 0.75],
  ], LEN, 56, 32, {
    lumps: 0.015,
    paint: (t, dx, dy) => {
      if (dy < -0.45) return WHITE.clone();
      if (t > 0.82 && dy < 0.35) return WHITE.clone();          // white rump patch
      if (dy > 0.9) return STRIPE.clone();
      const c = COAT.clone();
      if (dy > 0.72) c.lerp(STRIPE, 0.45);
      // white spots in loose rows along the flanks
      if (Math.abs(dx) > 0.3 && dy > -0.3 && dy < 0.82 && t > -0.75 && t < 0.85) {
        const u = t * LEN / 0.075, v = dy / 0.2, row = Math.floor(v), uu = u + row * 0.5 + (dx > 0 ? 0 : 0.3);
        const fu = fract(uu) - 0.5, fv = fract(v) - 0.5;
        if (fu * fu + fv * fv < 0.07 && hash(Math.floor(uu), row, dx > 0 ? 1 : 2) > 0.2) return WHITE.clone();
      }
      return c;
    },
  });
  const tail = painted(new THREE.ConeGeometry(0.04, 0.22, 6).translate(0, -0.11, 0).rotateX(0.35).translate(0, 0.84, 0.6), COAT.clone().lerp(STRIPE, 0.4));
  const BODY = merge([body, tail]);

  // neck from its pivot (0, 0, 0) up and forward to (0, 0.44, -0.36)
  const nl = Math.hypot(0.44, 0.36);
  const neckG = new THREE.CylinderGeometry(0.065, 0.115, nl, 10, 3).translate(0, nl / 2, 0).rotateX(-Math.atan2(0.36, 0.44));
  const npos = neckG.attributes.position, ncol = [];
  for (let i = 0; i < npos.count; i++) {
    const c = COAT.clone();
    const m = 0.92 + noise(npos.getX(i) * 20, npos.getY(i) * 20, npos.getZ(i) * 20) * 0.16;
    ncol.push(c.r * m, c.g * m, c.b * m);
  }
  neckG.setAttribute('color', new THREE.Float32BufferAttribute(ncol, 3));
  const NECK = merge([neckG]);
  NECK.computeVertexNormals();

  // head from its pivot at the top of the neck, muzzle forward and down
  const headParts = antlers => {
    const skull = shapedSphere([
      [-1, 0.032, 0.035, -0.015], [-0.6, 0.045, 0.05, -0.008], [0, 0.06, 0.065, 0], [0.6, 0.07, 0.075, 0.01], [1, 0.05, 0.055, 0.01],
    ], 0.32, 20, 14, { paint: (t, dx, dy) => (t < -0.78 ? MUZZLE.clone() : dy < -0.5 ? WHITE.clone().lerp(COAT, 0.3) : COAT.clone()) });
    skull.translate(0, 0, -0.16).rotateX(-0.5).translate(0, 0.03, 0.02);
    const ears = [-1, 1].map(s => painted(new THREE.ConeGeometry(0.035, 0.13, 6).scale(1, 1, 0.4).translate(0, 0.065, 0).rotateZ(-s * 0.9).translate(s * 0.05, 0.08, 0.03), COAT.clone().lerp(STRIPE, 0.3)));
    const eyes = [-1, 1].map(s => painted(new THREE.SphereGeometry(0.014, 6, 4).translate(s * 0.052, 0.05, -0.08), EYE));
    const parts = [skull, ...ears, ...eyes];
    if (antlers) for (const s of [-1, 1]) {
      // main beam up, back and out; brow tine forward; a fork near the top
      const beam = (len, r, ax, az, x, y, z) => painted(new THREE.CylinderGeometry(r * 0.6, r, len, 5).translate(0, len / 2, 0).rotateX(ax).rotateZ(az).translate(x, y, z), ANTLER);
      parts.push(beam(0.55, 0.022, 0.35, -s * 0.28, s * 0.03, 0.08, 0.02));
      parts.push(beam(0.16, 0.012, -1.1, -s * 0.2, s * 0.045, 0.14, 0.04));
      parts.push(beam(0.18, 0.01, -0.4, s * 0.25, s * 0.17, 0.55, 0.2));
    }
    return merge(parts);
  };

  // leg: pivot at the top (y = 0), 0.68 m down to the hoof
  const lp = [[0.001, 0.06], [0.065, 0.04], [0.06, -0.12], [0.038, -0.3], [0.032, -0.36], [0.022, -0.6], [0.028, -0.64], [0.026, -0.68], [0.001, -0.68]]
    .map(([r, y]) => new THREE.Vector2(r, y)).reverse();
  const leg = new THREE.LatheGeometry(lp, 8), lpos = leg.attributes.position, lcol = [];
  for (let i = 0; i < lpos.count; i++) {
    const y = lpos.getY(i), c = y < -0.62 ? HOOF.clone() : y < -0.3 ? COAT.clone().lerp(WHITE, 0.45) : COAT.clone();
    lcol.push(c.r, c.g, c.b);
  }
  leg.setAttribute('color', new THREE.Float32BufferAttribute(lcol, 3));
  leg.computeVertexNormals();

  deerBuilt = {
    body: BODY, neck: NECK, head: headParts(false), headStag: headParts(true), leg: merge([leg]),
    neckAt: [0, 0.8, -0.42], headAt: [0, 0.44, -0.36],
    legs: [[0.09, 0.66, -0.38], [-0.09, 0.66, -0.38], [0.09, 0.66, 0.4], [-0.09, 0.66, 0.4]],
  };
  return deerBuilt;
}
export const DEER_GEOS = () => { const g = deerGeo(); return [g.body, g.neck, g.head, g.headStag, g.leg]; };
