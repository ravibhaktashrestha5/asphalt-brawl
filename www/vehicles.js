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
function addPlates(inner, c) {
  const kind = c.model === 'taxi' ? 'taxi' : c.model === 'bus' ? 'bus' : c.model === 'boxtruck' ? 'truck' : c.model === 'tractor' ? 'tractor' : 'car';
  const big = kind === 'bus' || kind === 'truck';
  const h = big ? 0.75 : kind === 'tractor' ? 0.9 : 0.5, w = big ? 0.5 : 0.36;
  const mat = new THREE.MeshStandardMaterial({ map: nepaliPlate(kind, (c.seed || 0) + 11), roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -4 });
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
