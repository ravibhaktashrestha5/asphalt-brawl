// Traffic built from CC BY 4.0 models by vinish.dev (Low Poly Cars set,
// Farm Tractor and Tipping Trailer). Models face +z with the origin on the
// ground; the game faces -z, so each vehicle sits inside a group rotated by PI.
import * as THREE from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from './vendor/jsm/utils/BufferGeometryUtils.js';
import { nepaliPlate } from './plates.js';

const FILES = {
  hatchback: 'hatchback-01', sedan: 'sedan-01', taxi: 'taxi-01', suv: 'suv-01',
  pickup: 'pickup-truck-01', van: 'delivery-van-01', boxtruck: 'box-truck-01', bus: 'city-bus-01',
  tractor: 'tractor', trailer: 'trailer',
};
// Which models each traffic kind can use, with weights.
export const MODELS_BY_KIND = {
  car: [['hatchback', 3], ['sedan', 3], ['taxi', 2], ['suv', 2], ['pickup', 1], ['van', 1]],
  truck: [['boxtruck', 1]],
  bus: [['bus', 1]],
  tractor: [['tractor', 1]],
};

const V = { ready: false, scenes: {} };
const KEEP = new Set(['Paint', 'Paint2', 'Paint_Teal', 'Paint_Cream', 'Paint_Red', 'Glass']);
const LAMPS = new Set(['Headlight', 'Taillight', 'Indicator', 'Lamp_White', 'Lamp_Red', 'Lamp_Amber']);
const miscMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 });
const lampMat = new THREE.MeshBasicMaterial({ vertexColors: true });

// Merge a model's many small parts so each vehicle costs about 8 draw calls
// instead of 20+: per part (body, each wheel) one mesh for paint, one for
// glass, one vertex-coloured mesh for trim, tyres and rims, one for lamps.
function bake(root) {
  root.updateMatrixWorld(true);
  const owners = new Map();
  const meshes = [];
  root.traverse(o => { if (o.isMesh) meshes.push(o); });
  const inv = new THREE.Matrix4(), mtx = new THREE.Matrix4();
  for (const m of meshes) {
    let owner = m;
    while (owner !== root && !/^Wheel_/.test(owner.name)) owner = owner.parent;
    if (owner === m) owner = m.parent;
    const mat = m.material, name = mat.name;
    const bucket = KEEP.has(name) ? name : LAMPS.has(name) ? '#lamp' : '#misc';
    inv.copy(owner.matrixWorld).invert();
    mtx.multiplyMatrices(inv, m.matrixWorld);
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    g.applyMatrix4(mtx);
    if (bucket[0] === '#') {
      const n = g.attributes.position.count, col = new Float32Array(n * 3), c = mat.color;
      for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    if (!owners.has(owner)) owners.set(owner, new Map());
    const b = owners.get(owner);
    if (!b.has(bucket)) b.set(bucket, { mat, geos: [] });
    b.get(bucket).geos.push(g);
  }
  for (const m of meshes) {
    const p = m.parent;
    for (const ch of [...m.children]) p.attach(ch);
    p.remove(m);
  }
  for (const [owner, buckets] of owners) {
    const wheel = /^Wheel_/.test(owner.name);
    for (const [bucket, { mat, geos }] of buckets) {
      const mesh = new THREE.Mesh(mergeGeometries(geos), bucket === '#misc' ? miscMat : bucket === '#lamp' ? lampMat : mat);
      mesh.castShadow = !wheel && bucket !== '#lamp';
      mesh.receiveShadow = bucket !== '#lamp';
      owner.add(mesh);
    }
  }
}
const paintCache = new Map();

export async function loadVehicles(base = 'models/vehicles/') {
  const loader = new GLTFLoader();
  const get = f => new Promise((res, rej) => loader.load(base + f + '.glb', g => res(g.scene), undefined, rej));
  const keys = Object.keys(FILES);
  const scenes = await Promise.all(keys.map(k => get(FILES[k])));
  const box = new THREE.Box3();
  keys.forEach((k, i) => {
    const s = scenes[i];
    s.updateMatrixWorld(true);
    s.traverse(o => { if (/^Wheel_/.test(o.name)) { box.setFromObject(o); o.userData.r = Math.max(0.2, (box.max.y - box.min.y) / 2); } });
    bake(s);
    V.scenes[k] = s;
  });
  V.ready = true;
}
export const vehiclesReady = () => V.ready;

export function pickModel(kind, r) {
  const list = MODELS_BY_KIND[kind] || MODELS_BY_KIND.car;
  let total = 0;
  for (const [, w] of list) total += w;
  let t = r * total;
  for (const [m, w] of list) { t -= w; if (t <= 0) return m; }
  return list[list.length - 1][0];
}

// Shared, recoloured paint per model material and colour.
function paint(src, color) {
  const key = src.uuid + color;
  let m = paintCache.get(key);
  if (!m) { m = src.clone(); m.color.set(color); paintCache.set(key, m); }
  return m;
}

const _q = new THREE.Quaternion(), _x = new THREE.Vector3(1, 0, 0);
// Nepali number plates front and back, found on the bodywork with a ray from
// ahead and from behind so they sit flush on the bumpers.
const _pr = new THREE.Raycaster(), _po = new THREE.Vector3(), _pd = new THREE.Vector3();
// Surface point on the vehicle along a ray, in the vehicle's own space.
function surfaceHit(inner, from, dir) {
  inner.updateMatrixWorld(true);
  _po.copy(from).applyMatrix4(inner.matrixWorld);
  _pr.set(_po, _pd.copy(dir).transformDirection(inner.matrixWorld));
  const hit = _pr.intersectObject(inner, true)[0];
  return hit ? inner.worldToLocal(hit.point.clone()) : null;
}
const FONT = '"Nirmala UI", "Noto Sans Devanagari", "Mangal", sans-serif';
const texCache = new Map();
function canvasTex(key, w, h, draw) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  texCache.set(key, t);
  return t;
}
const ROUTES = ['काठमाडौं - पोखरा', 'काठमाडौं - चितवन', 'इलाम - काँकडभिट्टा', 'पोखरा - जोमसोम', 'बुटवल - काठमाडौं', 'धरान - काठमाडौं'];
// Long-route Nepali bus: patterned bands along the sides, a destination board,
// painted rear and a row of tassels over the windscreen.
function nepaliBus(inner, c) {
  const flat = (w, h, tex, pos, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, transparent: true, polygonOffset: true, polygonOffsetFactor: -4 }));
    m.position.copy(pos); m.rotation.y = ry; inner.add(m);
    return m;
  };
  // zig-zag and diamond bands in bright colours
  const band = canvasTex('busband', 1024, 64, (g, w, h) => {
    const cols = ['#e53935', '#fdd835', '#43a047', '#1e88e5', '#ffffff', '#fb8c00'];
    g.fillStyle = '#1a1a1a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 64; i++) {
      g.fillStyle = cols[i % cols.length];
      const x = i * 16;
      g.beginPath(); g.moveTo(x, h / 2); g.lineTo(x + 8, 6); g.lineTo(x + 16, h / 2); g.lineTo(x + 8, h - 6); g.closePath(); g.fill();
    }
    g.fillStyle = '#fdd835'; g.fillRect(0, 0, w, 4); g.fillRect(0, h - 4, w, 4);
  });
  for (const side of [-1, 1]) {                             // above the wheels (they reach about 1 m)
    const p = surfaceHit(inner, new THREE.Vector3(side * 4, 1.18, 0), new THREE.Vector3(-side, 0, 0));
    if (p) flat(9.8, 0.24, band, new THREE.Vector3(p.x + side * 0.012, 1.18, 0), side * Math.PI / 2);
  }
  // destination board over the windscreen
  const route = ROUTES[(c.seed || 0) % ROUTES.length];
  const board = canvasTex('route' + route, 512, 96, (g, w, h) => {
    g.fillStyle = '#b71c1c'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#fdd835'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
    g.fillStyle = '#ffffff'; g.font = '700 52px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(route, w / 2, h / 2 + 2);
  });
  flat(2.0, 0.34, board, new THREE.Vector3(0, 2.9, 5.452), 0);   // covers the model's sign panel
  // painted rear: Horn Please and Safe journey
  const rearArt = canvasTex('busrear', 512, 192, (g, w, h) => {
    g.fillStyle = '#fdd835'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c62828'; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#c62828'; g.font = '800 70px ' + FONT; g.fillText('हर्न प्लिज', w / 2, 70);
    g.fillStyle = '#1565c0'; g.font = '700 44px ' + FONT; g.fillText('शुभ यात्रा', w / 2, 140);
  });
  // The model's rear glass is as big as the windscreen. Panel most of it over
  // in the body colour, leaving a small rear window at the top, so the back
  // reads differently from the front. The glass slopes (z -5.45 at 1.2 m to
  // -5.33 at 3.0 m), so the panel leans with it.
  const rear = new THREE.Group();
  rear.position.set(0, 1.2, -5.47); rear.rotation.set(0.0666, Math.PI, 0, 'YXZ');
  inner.add(rear);
  const outline = new THREE.Shape();
  outline.moveTo(-1.25, -0.14); outline.lineTo(1.25, -0.14); outline.lineTo(1.25, 1.96); outline.lineTo(-1.25, 1.96); outline.closePath();
  const win = new THREE.Path();
  win.moveTo(-0.7, 1.42); win.lineTo(0.7, 1.42); win.lineTo(0.7, 1.84); win.lineTo(-0.7, 1.84); win.closePath();
  outline.holes.push(win);
  const panel = new THREE.Mesh(new THREE.ShapeGeometry(outline),
    new THREE.MeshStandardMaterial({ color: c.color2 || '#f2e6c8', roughness: 0.5, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -2 }));
  rear.add(panel);
  const art = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.64),
    new THREE.MeshStandardMaterial({ map: rearArt, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -4 }));
  art.position.set(0, 0.95, 0.012); rear.add(art);
  // ladder up the back to the roof rack, on the right-hand corner and inside
  // the body's edge (the upper body is 1.22 m either side of centre)
  const steel = new THREE.MeshStandardMaterial({ color: '#b9bdc3', metalness: 0.8, roughness: 0.35 });
  const lx = -1.02;                                   // rear group is turned round: -x here is the bus's +x side
  for (const x of [lx - 0.14, lx + 0.14]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.2, 8), steel);
    rail.position.set(x, 1.0, 0.09); rear.add(rail);
    for (const y of [0.05, 1.95]) {                   // standoff brackets into the body
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.09, 6), steel);
      br.rotation.x = Math.PI / 2; br.position.set(x, y, 0.045); rear.add(br);
    }
  }
  for (let i = 0; i < 7; i++) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.28, 6), steel);
    rung.rotation.z = Math.PI / 2; rung.position.set(lx, 0.05 + i * 0.3, 0.09); rear.add(rung);
  }
  // tassels hanging over the windscreen
  const tasselCols = ['#e53935', '#fdd835', '#43a047', '#1e88e5', '#fb8c00'];
  const tg = new THREE.ConeGeometry(0.035, 0.14, 6);
  const top = surfaceHit(inner, new THREE.Vector3(0, 2.78, 12), new THREE.Vector3(0, 0, -1));
  if (top) for (let i = 0; i < 13; i++) {
    const t = new THREE.Mesh(tg, new THREE.MeshLambertMaterial({ color: tasselCols[i % tasselCols.length] }));
    t.position.set(-1.08 + i * 0.18, 2.74, top.z + 0.04); t.rotation.x = Math.PI;   // point down
    inner.add(t);
  }
}
// Each model's plate holder: centre height, front and rear end, holder width.
const HOLDER = {
  hatchback: [0.443, 2.067, 2.067, 0.46], sedan: [0.453, 2.392, 2.392, 0.46], taxi: [0.453, 2.392, 2.392, 0.46],
  suv: [0.654, 2.417, 2.417, 0.46], pickup: [0.694, 2.692, 2.665, 0.46], van: [0.569, 2.742, 2.715, 0.46],
  boxtruck: [0.665, 3.525, 3.48, 0.44], bus: [0.54, 5.562, 5.562, 0.48],
};
function addPlates(inner, c) {
  const kind = c.model === 'taxi' ? 'taxi' : c.model === 'bus' ? 'bus' : c.model === 'boxtruck' ? 'truck' : c.model === 'tractor' ? 'tractor' : 'car';
  const big = kind === 'bus' || kind === 'truck';
  const h = big ? 0.75 : kind === 'tractor' ? 0.9 : 0.5, w = big ? 0.5 : 0.36;
  const mat = new THREE.MeshStandardMaterial({ map: nepaliPlate(kind, (c.seed || 0) + 11), roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -4 });
  const hold = HOLDER[c.model];
  if (hold) {
    // on the holder, a few millimetres proud of it so it is never buried
    const [y, zf, zr, hw] = hold, pw = hw * 0.96, ph = pw * 0.53;
    for (const dir of [1, -1]) {
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), mat);
      plate.position.set(0, y, dir > 0 ? zf + 0.008 : -zr - 0.008);
      if (dir < 0) plate.rotation.y = Math.PI;
      inner.add(plate);
    }
    return;
  }
  inner.updateMatrixWorld(true);
  for (const dir of [1, -1]) {                               // +1: the front (model +z), -1: the back
    _po.set(0, h, dir * 14).applyMatrix4(inner.matrixWorld);
    _pr.set(_po, _pd.set(0, 0, -dir).transformDirection(inner.matrixWorld));
    const hit = _pr.intersectObject(inner, true)[0];
    if (!hit) continue;
    const p = inner.worldToLocal(hit.point.clone());
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.53), mat);
    plate.position.set(0, p.y, p.z + dir * 0.012);
    if (dir < 0) plate.rotation.y = Math.PI;
    inner.add(plate);
  }
}
// Build one traffic vehicle. c.model picks the model, c.color the main paint,
// c.color2 the second paint (bus band, truck cargo box).
export function makeVehicleGLB(c) {
  const outer = new THREE.Group();
  const inner = new THREE.Group();
  inner.rotation.y = Math.PI;
  outer.add(inner);
  const wheels = [];
  const addModel = (key, z) => {
    const s = V.scenes[key].clone(true);
    s.position.z = z;
    s.traverse(o => {
      if (o.isMesh) {
        const n = o.material.name;
        if (n === 'Paint' || n === 'Paint_Teal') o.material = paint(o.material, c.color);
        else if ((n === 'Paint2' || n === 'Paint_Cream') && c.color2) o.material = paint(o.material, c.color2);
      }
      if (/^Wheel_/.test(o.name)) wheels.push({ o, rest: o.quaternion.clone(), r: o.userData.r || 0.35 });
    });
    inner.add(s);
    return s;
  };
  addModel(c.model, 0);
  if (c.model === 'tractor') addModel('trailer', -5.45);   // hitched behind
  addPlates(inner, c);
  if (c.model === 'bus') nepaliBus(inner, c);
  let spin = 0;
  outer.userData = {
    glb: true, model: inner,
    // Roll the wheels by `dist` metres travelled.
    roll(dist) {
      spin += dist;
      for (const w of wheels) {
        _q.setFromAxisAngle(_x, spin / w.r);
        w.o.quaternion.multiplyQuaternions(_q, w.rest);
      }
    },
  };
  return outer;
}
