// Realistic bikes and riders built from CC BY 4.0 models by vinish.dev
// (Racing Superbike, Cafe Racer, Casual Man). The rider is posed onto the bike
// with two-bone IK, recoloured as a leather-jacket biker, and given sleeves,
// gloves and a full-face helmet. Models face +z; the game faces -z, so each
// bike sits inside a group rotated by PI.
import * as THREE from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/jsm/loaders/GLTFLoader.js';
import { clone as skeletonClone } from './vendor/jsm/utils/SkeletonUtils.js';
import { nepaliPlate } from './plates.js';

const M = { ready: false };

// Riding geometry per bike, in model space (+z forward, y up, metres).
const FIT = {
  superbike: {
    paint: 'Paint_Orange',
    hips: new THREE.Vector3(0, 0.95, -0.24),
    torso: new THREE.Vector3(0, 0.58, 0.81).normalize(),
    neck: new THREE.Vector3(0, 0.8, 0.6).normalize(),
    grip: new THREE.Vector3(0.31, 0.86, 0.42),
    peg: new THREE.Vector3(0.19, 0.36, -0.30),
    elbowHint: new THREE.Vector3(1, -0.35, -0.25),
    kneeHint: new THREE.Vector3(0.35, 0.3, 1),
  },
  // Sport Motorcycle (Star 1110): clip-ons, rider tucked forward
  sport: {
    paint: 'Paint_Crimson',
    hips: new THREE.Vector3(0, 0.95, -0.3),
    torso: new THREE.Vector3(0, 0.58, 0.81).normalize(),
    neck: new THREE.Vector3(0, 0.8, 0.6).normalize(),
    grip: new THREE.Vector3(0.3, 0.89, 0.35),
    peg: new THREE.Vector3(0.19, 0.38, -0.25),
    elbowHint: new THREE.Vector3(1, -0.35, -0.25),
    kneeHint: new THREE.Vector3(0.35, 0.3, 1),
  },
  // Touring Motorcycle (Tourer 900): tall bars, rider sits upright
  touring: {
    paint: 'Paint_Blue',
    hips: new THREE.Vector3(0, 0.9, -0.27),
    torso: new THREE.Vector3(0, 0.92, 0.38).normalize(),
    neck: new THREE.Vector3(0, 0.95, 0.3).normalize(),
    grip: new THREE.Vector3(0.34, 1.06, 0.2),
    peg: new THREE.Vector3(0.2, 0.42, -0.15),
    elbowHint: new THREE.Vector3(1, -0.5, -0.3),
    kneeHint: new THREE.Vector3(0.4, 0.25, 1),
  },
  cafe: {
    paint: 'Paint_Green',
    hips: new THREE.Vector3(0, 0.93, -0.36),
    torso: new THREE.Vector3(0, 0.78, 0.62).normalize(),
    neck: new THREE.Vector3(0, 0.92, 0.38).normalize(),
    grip: new THREE.Vector3(0.32, 0.94, 0.31),
    peg: new THREE.Vector3(0.19, 0.33, -0.16),
    elbowHint: new THREE.Vector3(1, -0.5, -0.3),
    kneeHint: new THREE.Vector3(0.4, 0.25, 1),
  },
};

export async function loadModels(base = 'models/') {
  const loader = new GLTFLoader();
  const get = f => new Promise((res, rej) => loader.load(base + f, g => res(g.scene), undefined, rej));
  const [superbike, cafe, man] = await Promise.all([get('racing-superbike.glb'), get('cafe-racer.glb'), get('casual-man.glb')]);
  for (const s of [superbike, cafe, man]) s.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  Object.assign(M, { superbike, cafe, man, ready: true });
}
export const modelsReady = () => M.ready;
// The touring and sport bikes are 3.5 MB each, so they load on demand: when
// the player owns that bike or looks at it in the garage.
const EXTRA = { sport: 'sport-motorcycle.glb', touring: 'touring-motorcycle.glb' };
const loading = {};
export function ensureBike(kind, base = 'models/') {
  if (!EXTRA[kind] || M[kind]) return Promise.resolve(true);
  if (!loading[kind]) loading[kind] = new Promise(res => new GLTFLoader().load(base + EXTRA[kind], g => {
    g.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    M[kind] = g.scene;
    res(true);
  }, undefined, () => { loading[kind] = null; res(false); }));
  return loading[kind];
}
export const tierKind = t => (TIER[t] || TIER[0]).kind;
export const bikeLoaded = kind => !EXTRA[kind] || !!M[kind];

// ---------- IK helpers ----------
const _bp = new THREE.Vector3(), _dir = new THREE.Vector3(), _rest = new THREE.Vector3(), _pq = new THREE.Quaternion();
const _mq = new THREE.Quaternion(), _t1 = new THREE.Vector3(), _t2 = new THREE.Vector3(), _t3 = new THREE.Vector3();
// Rotate `bone` so that its `child` points at a world-space target.
function aimBone(bone, child, target) {
  bone.updateWorldMatrix(true, false);
  _bp.setFromMatrixPosition(bone.matrixWorld);
  _dir.subVectors(target, _bp);
  if (_dir.lengthSq() < 1e-8) return;
  _dir.normalize();
  bone.parent.getWorldQuaternion(_pq);
  _dir.applyQuaternion(_pq.invert());
  _rest.copy(child.position).normalize();
  bone.quaternion.setFromUnitVectors(_rest, _dir);
  bone.updateWorldMatrix(false, true);
}
// Two-bone IK: returns the middle joint for root S reaching target T.
function solve(S, T, a, b, hint, E, H) {
  const d = _t1.subVectors(T, S);
  let len = d.length();
  const max = a + b - 0.002;
  if (len > max) { d.multiplyScalar(max / len); len = max; }
  H.copy(S).add(d);
  d.normalize();
  const x = (a * a - b * b + len * len) / (2 * len);
  const h = Math.sqrt(Math.max(0, a * a - x * x));
  const perp = _t2.copy(hint).addScaledVector(d, -hint.dot(d)).normalize();
  E.copy(S).addScaledVector(d, x).addScaledVector(perp, h);
}
const worldPos = (o, v) => v.setFromMatrixPosition(o.matrixWorld);

// ---------- helmet ----------
const liveryCache = new Map();
const isLight = c => { const k = new THREE.Color(c); return k.r * 0.3 + k.g * 0.59 + k.b * 0.11 > 0.45; };
// Painted racing graphics, drawn on the sphere's equirectangular UVs:
// u 0.25 is the front, 0.75 the back, 0 and 0.5 the sides; v runs top to bottom.
function liveryTex(base, a, b) {
  const key = base + a + b;
  if (liveryCache.has(key)) return liveryCache.get(key);
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d'), w = 512, h = 256;
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  // centre stripe over the crown, front to back, with thin outlines
  for (const u of [0.25, 0.75]) {
    g.fillStyle = b; g.fillRect(u * w - 22, 0, 44, h * 0.62);
    g.fillStyle = a; g.fillRect(u * w - 15, 0, 30, h * 0.62);
    g.fillStyle = base; g.fillRect(u * w - 3, 0, 6, h * 0.62);
  }
  // side swooshes sweeping from the back towards the visor
  // u = 0 and u = 1 are the same (left) side, so that swoosh is drawn at both edges.
  const swoosh = (sx, col, off) => {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(sx, h * 0.5 - off);
    g.bezierCurveTo(sx + 70, h * 0.42 - off, sx + 120, h * 0.5 - off, sx + 125, h * 0.66);
    g.bezierCurveTo(sx + 80, h * 0.62 + off, sx + 40, h * 0.6 + off, sx, h * 0.62 + off);
    g.bezierCurveTo(sx - 40, h * 0.6 + off, sx - 80, h * 0.62 + off, sx - 125, h * 0.66);
    g.bezierCurveTo(sx - 120, h * 0.5 - off, sx - 70, h * 0.42 - off, sx, h * 0.5 - off);
    g.fill();
  };
  for (const sx of [0, w / 2, w]) { swoosh(sx, b, 9); swoosh(sx, a, 0); }
  // dark lower rim around the neck opening
  g.fillStyle = '#141414'; g.fillRect(0, h * 0.8, w, h * 0.2);
  g.fillStyle = a; g.fillRect(0, h * 0.78, w, 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  liveryCache.set(key, t);
  return t;
}

// A full-face racing helmet on the head bone: livery-painted shell, chin bar,
// tinted visor with pivot plates, vents, rear spoiler and a padded neck roll.
function buildHelmet(head, look) {
  const base = look.helmet;
  const a = look.helmetA || (look.cop ? '#1d3f8f' : look.jacket);
  const b = look.helmetB || (isLight(base) ? '#151515' : '#f2f2f2');
  const paint = new THREE.MeshPhysicalMaterial({ map: liveryTex(base, a, b), roughness: 0.25, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08 });
  const plain = new THREE.MeshPhysicalMaterial({ color: base, roughness: 0.25, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08 });
  const accent = std(a, { roughness: 0.3 });
  const black = std('#161616', { roughness: 0.75 });
  const helmet = new THREE.Group();
  helmet.position.set(0, 0.07, 0.02);
  helmet.scale.setScalar(0.92);
  head.add(helmet);
  const add = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.x = rx; m.castShadow = true; helmet.add(m); return m;
  };
  // Full-face sports helmet. Sphere angles: phi pi/2 is the front (+z), theta 0
  // the crown. The shell is an egg, longer front to back, open at the neck.
  const R = 0.15, SX = 1, SY = 1.05, SZ = 1.17;
  const cap = (phiS, phiL, thS, thL, r = R) => new THREE.SphereGeometry(r, 40, 24, phiS, phiL, thS, thL);
  // crown and back of the shell, down to the neck opening
  add(cap(0, Math.PI * 2, 0, Math.PI * 0.64), paint, 0, 0, -0.005, SX, SY, SZ);
  // sides and back below the ear line, flaring out slightly
  add(cap(Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, Math.PI * 0.6, Math.PI * 0.14, R * 0.99), plain, 0, 0, -0.005, SX * 1.02, SY, SZ * 1.02);
  // chin bar: the lower front of the shell, pushed forward under the visor
  add(cap(Math.PI / 2 - 1.0, 2.0, Math.PI * 0.55, Math.PI * 0.2, R * 1.0), plain, 0, -0.008, 0.012, SX * 1.02, SY, SZ * 1.12);
  // chin vent and the breath guard opening
  add(new THREE.BoxGeometry(0.06, 0.018, 0.02), black, 0, -0.095, 0.188, 1, 1, 1, 0.45);
  for (const x of [-0.028, 0.028]) add(new THREE.BoxGeometry(0.018, 0.012, 0.02), black, x, -0.075, 0.19, 1, 1, 1, 0.3);
  // visor: one big dark curved sheet over the eye port, with a rubber seal around it
  const visor = add(cap(Math.PI / 2 - 0.92, 1.84, Math.PI * 0.3, Math.PI * 0.24, R * 1.012),
    new THREE.MeshPhysicalMaterial({ color: '#0d1117', metalness: 0.9, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03 }), 0, 0, -0.005, SX, SY, SZ);
  visor.castShadow = false;
  add(cap(Math.PI / 2 - 0.95, 1.9, Math.PI * 0.295, 0.035, R * 1.016), black, 0, 0, -0.005, SX, SY, SZ);
  add(cap(Math.PI / 2 - 0.95, 1.9, Math.PI * 0.535, 0.03, R * 1.016), black, 0, 0, -0.005, SX, SY, SZ);
  // visor pivot plates on the sides
  for (const x of [-0.149, 0.149]) {
    const p = add(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 16), black, x, -0.012, 0.04);
    p.rotation.z = Math.PI / 2;
  }
  // forehead vents and a small rear spoiler in the accent colour
  for (const x of [-0.034, 0.034]) add(new THREE.BoxGeometry(0.026, 0.012, 0.045), black, x, 0.148, 0.075, 1, 1, 1, -0.45);
  add(new THREE.BoxGeometry(0.11, 0.014, 0.055), accent, 0, 0.098, -0.15, 1, 1, 1, -0.95);
  // padded neck roll at the bottom edge, lower at the back than at the chin
  const roll = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.02, 8, 32).rotateX(Math.PI / 2), black);
  roll.position.set(0, -0.118, -0.012); roll.scale.set(1, 1, 1.18); roll.rotation.x = 0.22;
  helmet.add(roll);
  return helmet;
}

const BONES = ['Hips', 'Spine', 'Chest', 'Neck', 'Head', 'UpperArm_L', 'LowerArm_L', 'Hand_L', 'UpperArm_R', 'LowerArm_R', 'Hand_R', 'UpperLeg_L', 'LowerLeg_L', 'Foot_L', 'UpperLeg_R', 'LowerLeg_R', 'Foot_R'];

// ---------- build ----------
const CAP = new THREE.CapsuleGeometry(1, 1, 4, 10);
function attachAlong(bone, child, geo, mat, radius, inset = 0) {
  const len = child.position.length();
  const dir = child.position.clone().normalize();
  const m = new THREE.Mesh(geo, mat);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  m.position.copy(dir).multiplyScalar(len / 2);
  m.scale.set(radius, Math.max(0.01, (len - inset) / 2 - radius), radius);
  m.castShadow = true;
  bone.add(m);
  return m;
}
function std(color, o = {}) { return new THREE.MeshStandardMaterial(Object.assign({ color }, o)); }

// What each garage bike looks like. tier 0 Street 250, 1 Sport 600,
// 2 Tourer 900, 3 Star 1110. Only looks: speed comes from the game.
// The chase camera sees the back of the bike, so every tier also gets a rear
// that tells it apart: a plate with its size, and its own tail details.
const TIER = [
  { kind: 'cafe', plate: '250' },
  { kind: 'superbike', plate: '600', fork: '#b9bdc3', caliper: '#c0392b', hub: '#b9bdc3', wheel: '#ecebe6', smoke: true, trim: '#f2f1ec', headlamp: true, noNumbers: true },
  { kind: 'touring', noPlate: true },
  { kind: 'sport', plate: '1200', wheel: '#c9a227', second: '#141517', gloss: true, wings: true, glow: true, fatRear: true },
  // Supersport 1250RR: the same real sport bike as the Hyper, in race-replica
  // colours (your paint with white), black wheels and its own exhaust in titanium
  { kind: 'sport', wheel: '#141518', gloss: true, fatRear: true, exhaust: '#b8bcc2', smoke: true, caliper: '#c9a227', headlight: true, underglow: true, wheelLights: true, decal: '1250RR', spinLights: true, raceScreen: true, aero: true, unicorn: true, twinExhaust: true, raceFace: true },
];
const plateCache = new Map();
function plateTex(text, color) {
  const key = text + color;
  if (plateCache.has(key)) return plateCache.get(key);
  const c = document.createElement('canvas'); c.width = 128; c.height = 72;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, 128, 72);
  g.fillStyle = color; g.fillRect(0, 0, 128, 14); g.fillRect(0, 58, 128, 14);
  g.fillStyle = '#111111'; g.font = '900 40px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 64, 37);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  plateCache.set(key, t);
  return t;
}
export const TIER_COUNT = TIER.length;

export function makeBikeGLB(look) {
  const tier = look.tier === undefined ? null : TIER[Math.max(0, Math.min(TIER.length - 1, look.tier))];
  let kind = tier ? tier.kind : look.variant === 'cafe' ? 'cafe' : 'superbike';
  if (!M[kind]) kind = 'superbike';                        // a big bike still loading: ride the superbike meanwhile
  const fit = FIT[kind];
  const g = new THREE.Group(), lean = new THREE.Group(), model = new THREE.Group();
  g.add(lean); lean.add(model); model.rotation.y = Math.PI;

  // bike, with a per-rider paint colour and its own tail lamp for brake glow
  const bike = M[kind].clone(true);
  const swap = new Map();
  let tail = null;
  const tint = (m, color, o = {}) => { const r = m.clone(); r.color.set(color); Object.assign(r, o); return r; };
  bike.traverse(o => {
    if (!o.isMesh) return;
    let onWheel = false;
    for (let p = o; p; p = p.parent) if (/^Wheel_/.test(p.name)) { onWheel = true; break; }
    const pick = m => {
      const key = (onWheel ? 'w:' : '') + m.uuid;
      if (swap.has(key)) return swap.get(key);
      let r = m;
      if (m.name === fit.paint && onWheel && tier && tier.wheel) r = tint(m, tier.wheel, { metalness: 1, roughness: 0.25 });
      else if (m.name === fit.paint) r = tint(m, look.bike, tier && tier.gloss ? { metalness: 0.6, roughness: 0.18 } : {});
      else if (tier && tier.second && m.name === 'Paint_White') r = tint(m, tier.second, { metalness: 0.5, roughness: 0.3 });
      else if (m.name === 'Paint_Cream') r = tint(m, '#e9e2d0');
      else if (m.name === 'Lamp_Red') { r = m.clone(); r.emissive = new THREE.Color('#3a0000'); tail = r; }
      else if (m.name === 'Plate') { r = m.clone(); r.color.set('#ffffff'); }   // Nepali plate, fitted below
      else if (tier && m.name === 'Paint_Black') {
        if (onWheel && tier.wheel) r = tint(m, tier.wheel, tier.gloss ? { metalness: 1, roughness: 0.25 } : { metalness: 0.2, roughness: 0.35 });
        else if (!onWheel && tier.trim) r = tint(m, tier.trim, { metalness: 0.5, roughness: 0.3 });
      } else if (tier && m.name === 'Fork_Gold' && tier.fork) r = tint(m, tier.fork);
      else if (tier && (m.name === 'Caliper_Gold' || m.name === 'Caliper_Red') && tier.caliper) r = tint(m, tier.caliper, { metalness: 0.8, roughness: 0.3 });
      else if (tier && tier.headlight && m.name === 'Lamp_LED') { r = m.clone(); r.emissive = new THREE.Color('#d8ecff'); r.emissiveIntensity = 2.6; }
      else if (tier && m.name === 'Rim_Gold' && tier.hub) r = tint(m, tier.hub);
      else if (tier && tier.exhaust && m.name === 'Exhaust') r = tint(m, tier.exhaust, { metalness: 1, roughness: 0.18 });
      else if (tier && tier.smoke && (m.name === 'Glass' || m.name === 'Screen')) r = tint(m, '#2a2f36', { transparent: true, opacity: 0.85 });
      swap.set(key, r);
      return r;
    };
    o.material = Array.isArray(o.material) ? o.material.map(pick) : pick(o.material);
  });
  model.add(bike);
  // The model's plate uses only part of its texture sheet: fit a Nepali plate
  // exactly into the area its UVs cover.
  const plateTex = nepaliPlate(look.cop ? 'police' : 'bike', undefined, true);
  bike.traverse(o => {
    if (!o.isMesh || !o.material || o.material.name !== 'Plate' || !o.geometry.attributes.uv) return;
    const uv = o.geometry.attributes.uv;
    let u0 = 1e9, v0 = 1e9, u1 = -1e9, v1 = -1e9;
    for (let i = 0; i < uv.count; i++) { u0 = Math.min(u0, uv.getX(i)); u1 = Math.max(u1, uv.getX(i)); v0 = Math.min(v0, uv.getY(i)); v1 = Math.max(v1, uv.getY(i)); }
    const t = plateTex.clone(); t.needsUpdate = true;
    t.repeat.set(1 / Math.max(1e-3, u1 - u0), 1 / Math.max(1e-3, v1 - v0));
    t.offset.set(-u0 * t.repeat.x, -v0 * t.repeat.y);
    o.material.map = t; o.material.needsUpdate = true;
  });
  if (tier) addTierParts(model, tier, look, bike);   // after the body is attached, so rays onto it line up
  if (look.cop) {
    // black seat and dark pinstripes on the white police bike
    if (kind === 'cafe') bike.traverse(o => {
      if (!o.isMesh) return;
      const n = o.material.name;
      if (n === 'Seat_Brown') o.material = tint(o.material, '#151515', { roughness: 0.6 });
      else if (n === 'Paint_Gold' || n === 'Paint_Cream') o.material = tint(o.material, '#1d3f8f');
    });
    policeLivery(model, bike, kind);
  }
  const wheels = ['Wheel_Front', 'Wheel_Rear'].map(n => { const w = bike.getObjectByName(n); return { o: w, rest: w.rotation.x }; });
  const stand = bike.getObjectByName('Side_Stand');
  if (stand) stand.visible = false;
  let light = null;
  if (look.cop) {
    light = std('#ff2b2b', { emissive: '#ff2b2b', emissiveIntensity: 1.5 });
    if (kind === 'cafe') policeKit(model, light);
    else if (kind === 'touring') policeTourer(model, light);
    else {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.1), light);
      bar.position.set(0, 1.07, -0.62); model.add(bar);
    }
  }

  // rider
  const rider = skeletonClone(M.man);
  model.add(rider);
  const jacket = std(look.jacket, { roughness: 0.48, metalness: 0.05 });
  const boots = std('#151515', { roughness: 0.55 });
  const glove = std('#121212', { roughness: 0.5 });
  rider.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.frustumCulled = false;   // skinned bounds stay at the rest pose
    const n = o.material.name;
    if (n === 'Tee_Navy') { const m = o.material.clone(); m.color.set(look.jacket); m.roughness = 0.48; m.metalness = 0.05; o.material = m; }
    else if (n === 'Sneaker_White' || n === 'Sole_White') o.material = boots;
    else if (n === 'Denim' && look.pants) { const m = o.material.clone(); m.color.set(look.pants).lerp(new THREE.Color('#ffffff'), 0.55); o.material = m; }
  });
  const B = n => rider.getObjectByName(n);
  const bones = {};
  for (const n of BONES) bones[n] = B(n);
  const rest = new Map(BONES.map(n => [bones[n], bones[n].quaternion.clone()]));
  const hipsRest = bones.Hips.position.clone();
  // When the rider comes off, the body moves into this group, which follows
  // the bike's spot on the road but not its lean.
  const free = new THREE.Group(), pivot = new THREE.Group();
  free.rotation.y = Math.PI;
  g.add(free); free.add(pivot);
  // light thrown on the road stays flat on it: it turns with the bike but never leans
  const flat = new THREE.Group(); flat.rotation.y = Math.PI; g.add(flat);
  const grounded = []; model.traverse(o => { if (o.userData.ground) grounded.push(o); });
  for (const o of grounded) flat.add(o);
  const trails = grounded.filter(o => o.userData.trail);           // the game stretches these with speed

  // leather sleeves over the T-shirt arms, gloves, full-face helmet
  for (const s of ['L', 'R']) {
    attachAlong(bones['UpperArm_' + s], bones['LowerArm_' + s], CAP, jacket, 0.066);
    attachAlong(bones['LowerArm_' + s], bones['Hand_' + s], CAP, jacket, 0.056, 0.02);
    const h = bones['Hand_' + s], dir = h.position.clone().normalize();
    const gl = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), glove);
    gl.scale.set(0.048, 0.05, 0.048); gl.position.copy(dir).multiplyScalar(0.05); gl.castShadow = true;
    h.add(gl);
  }
  const head = bones.Head;
  buildHelmet(head, look);

  // weapons held in the swinging hand, pointing along the forearm
  const weapons = {};
  const mkWeapon = (geo, mat, len) => {
    const out = {};
    for (const s of ['L', 'R']) {
      const h = bones['Hand_' + s], dir = h.position.clone().normalize();
      const w = new THREE.Mesh(geo, mat);
      w.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      w.position.copy(dir).multiplyScalar(0.06 + len / 2);
      w.visible = false; w.castShadow = true;
      h.add(w);
      out[s] = w;
    }
    return out;
  };
  weapons.club = mkWeapon(new THREE.CylinderGeometry(0.032, 0.02, 0.66, 10), std('#7a4a22', { roughness: 0.7 }), 0.66);
  weapons.baton = mkWeapon(new THREE.CylinderGeometry(0.022, 0.022, 0.55, 10), std('#111111', { roughness: 0.4 }), 0.55);
  const chainGeo = (() => {
    const parts = [];
    for (let i = 0; i < 9; i++) {
      const t = new THREE.TorusGeometry(0.03, 0.009, 6, 10);
      if (i % 2) t.rotateY(Math.PI / 2);
      t.translate(0, -0.36 + i * 0.075, 0);
      parts.push(t);
    }
    return mergeSimple(parts);
  })();
  weapons.chain = mkWeapon(chainGeo, std('#b9bdc3', { roughness: 0.25, metalness: 1 }), 0.7);

  const u = { glb: true, lean, model, rider, bones, fit, wheels, tail, light, weapons, armK: -1, armSide: 0, rest, hipsRest, free, pivot, mode: 'bike', trails, flat };
  g.userData = u;
  poseStatic(u);
  poseArms(u, 0, 0);
  return g;
}

// A thin strip laid along the top of the bodywork at offset x, from z0 to z1
// (model space). Heights come from rays cast down onto the bike itself.
const _ray = new THREE.Raycaster(), _rf = new THREE.Vector3(), _rd = new THREE.Vector3(0, -1, 0), _sd = new THREE.Vector3(), _zAxis = new THREE.Vector3(0, 0, 1);
function bodyStrip(model, body, x, z0, z1, mat, width, steps = 12) {
  model.updateMatrixWorld(true);
  const inv = model.matrixWorld.clone().invert(), pts = [];
  const step = Math.abs(z1 - z0) / steps;
  for (let i = 0; i <= steps; i++) {
    const z = z0 + (z1 - z0) * i / steps;
    _rf.set(x, 3, z).applyMatrix4(model.matrixWorld);
    _ray.set(_rf, _rd.set(0, -1, 0).transformDirection(model.matrixWorld));
    const hit = _ray.intersectObject(body, true)[0];
    if (hit) pts.push(hit.point.clone().applyMatrix4(inv));
  }
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], len = a.distanceTo(b);
    const dz = Math.abs(a.z - b.z), dy = Math.abs(a.y - b.y);
    // skip steps that climb steeply (a light, a mirror, the seat edge) or bridge a missed sample
    if (len < 1e-3 || dz > step * 1.5 || dy > Math.max(0.02, dz * 0.6)) continue;
    const seg = new THREE.Mesh(new THREE.BoxGeometry(width, 0.006, len + 0.004), mat);
    seg.position.copy(a).add(b).multiplyScalar(0.5); seg.position.y += 0.004;
    seg.quaternion.setFromUnitVectors(_zAxis, _sd.subVectors(b, a).normalize());   // box length runs along z
    seg.userData.own = true;
    model.add(seg);
  }
}
// Where the nose's front surface is at x, y (found with a ray from ahead).
function frontSurface(model, body, x, y) {
  model.updateMatrixWorld(true);
  _rf.set(x, y, 2).applyMatrix4(model.matrixWorld);
  _ray.set(_rf, _rd.set(0, 0, -1).transformDirection(model.matrixWorld));
  const hit = _ray.intersectObject(body, true)[0];
  return hit ? model.worldToLocal(hit.point.clone()) : null;
}
// Where the bodywork's outer surface is at height y and position z, on one side.
function sideSurface(model, body, side, y, z) {
  model.updateMatrixWorld(true);
  _rf.set(side * 1, y, z).applyMatrix4(model.matrixWorld);
  _ray.set(_rf, _rd.set(-side, 0, 0).transformDirection(model.matrixWorld));
  const hit = _ray.intersectObject(body, true)[0];
  return hit ? model.worldToLocal(hit.point.clone()) : null;
}
// An original unicorn-head badge: arched neck, flowing mane and a spiral horn,
// facing left on the canvas.
function unicornTex(accent) {
  const key = 'unicorn' + accent;
  if (glowCache.has(key)) return glowCache.get(key);
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.lineJoin = 'round'; g.lineCap = 'round';
  const head = new Path2D();
  head.moveTo(180, 230);                                  // back of the neck
  head.bezierCurveTo(196, 170, 186, 120, 156, 92);        // crest of the neck
  head.bezierCurveTo(140, 78, 124, 72, 112, 70);          // poll, behind the ear
  head.lineTo(104, 46); head.lineTo(96, 74);              // ear
  head.bezierCurveTo(74, 80, 52, 98, 38, 124);            // forehead to nose
  head.bezierCurveTo(30, 138, 34, 152, 48, 152);          // muzzle
  head.bezierCurveTo(64, 152, 74, 144, 86, 140);          // jaw
  head.bezierCurveTo(98, 160, 96, 196, 92, 230);          // throat
  head.closePath();
  g.fillStyle = '#ffffff'; g.fill(head);
  g.lineWidth = 7; g.strokeStyle = '#121214'; g.stroke(head);
  // mane: three sweeping locks in the accent colour
  g.fillStyle = accent;
  for (const [x, y, dx] of [[150, 84, 46], [170, 120, 50], [184, 164, 44]]) {
    g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + dx, y + 6, x + dx * 0.8, y + 40);
    g.quadraticCurveTo(x + dx * 0.4, y + 22, x - 4, y + 26);
    g.closePath(); g.fill(); g.stroke();
  }
  // spiral horn, swept forward and up
  g.fillStyle = '#ffc83d';
  g.beginPath(); g.moveTo(90, 76); g.lineTo(46, 14); g.lineTo(108, 66); g.closePath(); g.fill(); g.stroke();
  g.lineWidth = 3;
  for (const t of [0.3, 0.5, 0.7]) { g.beginPath(); g.moveTo(90 - 44 * t + 4, 76 - 62 * t); g.lineTo(108 - 62 * t + 6, 66 - 52 * t); g.stroke(); }
  // eye
  g.fillStyle = '#121214'; g.beginPath(); g.arc(80, 104, 6, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  glowCache.set(key, t);
  return t;
}
// Nepal traffic police markings: blue stripe and ट्राफिक प्रहरी on both sides.
// Nepal traffic police fit-out on the classic standard bike: tall clear screen
// with a red number label, chrome crash bars carrying round red lamps, a siren
// speaker, and white side boxes on rails with red lamps at the back.
// Model space: +z is the front, the headlight is about 0.85 m up at z 0.65.
// Tourer 900 as a Nepal traffic police bike: its own screen, panniers and top
// box stay; it gets a red number label on the screen, chrome crash bars with
// round red lamps, a siren speaker, and red lamps on the top box.
// Model space: +z is the front; screen 1.09-1.50 m up leaning back ~28 degrees,
// headlight 0.9 m up at z 0.55-0.76, engine under the fairing.
function policeTourer(model, light) {
  const chrome = std('#d9dde2', { metalness: 1, roughness: 0.15 });
  const dark = std('#1a1a1a', { roughness: 0.6 });
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); model.add(m); return m; };
  const tube = (pts, r) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 24, r, 8), chrome, 0, 0, 0);
  const label = add(new THREE.PlaneGeometry(0.28, 0.052), new THREE.MeshStandardMaterial({ map: policeLabelTex(), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }), 0, 1.4, 0.452);
  label.rotation.x = -0.49;
  for (const sx of [-1, 1]) {
    // crash bar looping out round the front of the engine, under the fairing
    tube([[sx * 0.18, 0.64, 0.22], [sx * 0.38, 0.62, 0.34], [sx * 0.43, 0.45, 0.38], [sx * 0.38, 0.26, 0.32], [sx * 0.18, 0.2, 0.18]], 0.017);
    // round red lamp on top of the bar, chrome rim, facing forward
    add(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 6), chrome, sx * 0.4, 0.66, 0.36);
    const rim = add(new THREE.CylinderGeometry(0.058, 0.058, 0.05, 20), chrome, sx * 0.4, 0.73, 0.37);
    rim.rotation.x = Math.PI / 2;
    const lens = add(new THREE.SphereGeometry(0.052, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), light, sx * 0.4, 0.73, 0.395);
    lens.rotation.x = Math.PI / 2;
    // red lamps on the top box
    const rl = add(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 16), light, sx * 0.13, 1.25, -1.0);
  }
  // siren speaker on the right crash bar, facing forward
  const horn = add(new THREE.CylinderGeometry(0.065, 0.045, 0.08, 20, 1, true), chrome, -0.33, 0.4, 0.43);
  horn.rotation.x = Math.PI / 2;
  add(new THREE.CircleGeometry(0.058, 20), dark, -0.33, 0.4, 0.465);
  add(new THREE.CylinderGeometry(0.02, 0.02, 0.025, 10), chrome, -0.33, 0.4, 0.47).rotation.x = Math.PI / 2;
}
let policeLabel = null;
function policeLabelTex() {
  if (policeLabel) return policeLabel;
  const c = document.createElement('canvas'); c.width = 256; c.height = 48;
  const g = c.getContext('2d');
  g.fillStyle = '#c8141c'; g.fillRect(0, 0, 256, 48);
  g.fillStyle = '#fff'; g.font = '700 34px "Nirmala UI", "Noto Sans Devanagari", "Mangal", sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('नेपाल प्रहरी', 128, 26);
  policeLabel = new THREE.CanvasTexture(c); policeLabel.colorSpace = THREE.SRGBColorSpace;
  return policeLabel;
}
function policeKit(model, light) {
  const chrome = std('#d9dde2', { metalness: 1, roughness: 0.15 });
  const white = std('#f2f2ee', { roughness: 0.35, metalness: 0.1 });
  const dark = std('#1a1a1a', { roughness: 0.6 });
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); model.add(m); return m; };
  const tube = (pts, r = 0.014) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 24, r, 8), chrome, 0, 0, 0);
  // tall windscreen, leaning back a little
  const screen = add(new THREE.PlaneGeometry(0.46, 0.5), new THREE.MeshPhysicalMaterial({ color: '#d6e4f0', transparent: true, opacity: 0.42, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }), 0, 1.15, 0.5);
  screen.rotation.x = -0.32;
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(screen.geometry), new THREE.LineBasicMaterial({ color: '#2a2a2a' }));
  screen.add(edge);
  // red number label across the top of the screen
  const c = document.createElement('canvas'); c.width = 256; c.height = 48;
  const g = c.getContext('2d');
  g.fillStyle = '#c8141c'; g.fillRect(0, 0, 256, 48);
  g.fillStyle = '#fff'; g.font = '700 34px "Nirmala UI", "Noto Sans Devanagari", "Mangal", sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('नेपाल प्रहरी', 128, 26);
  const lt = new THREE.CanvasTexture(c); lt.colorSpace = THREE.SRGBColorSpace;
  const label = add(new THREE.PlaneGeometry(0.3, 0.056), new THREE.MeshStandardMaterial({ map: lt, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }), 0, 1.31, 0.455);
  label.rotation.x = -0.32;
  for (const sx of [-1, 1]) tube([[sx * 0.16, 0.92, 0.42], [sx * 0.17, 0.86, 0.5], [sx * 0.12, 0.84, 0.56]], 0.009);   // screen stays down to the headlight
  for (const sx of [-1, 1]) {
    // front crash bar: a loop out from the frame round the front of the engine
    tube([[sx * 0.1, 0.74, 0.22], [sx * 0.28, 0.72, 0.3], [sx * 0.32, 0.5, 0.33], [sx * 0.27, 0.28, 0.26], [sx * 0.12, 0.22, 0.16]], 0.016);
    // round red lamp on the bar, chrome rim
    const rim = add(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 20), chrome, sx * 0.3, 0.78, 0.33);
    rim.rotation.x = Math.PI / 2;
    const lens = add(new THREE.SphereGeometry(0.05, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), light, sx * 0.3, 0.78, 0.355);
    lens.rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.01, 0.01, 0.07, 6), chrome, sx * 0.3, 0.73, 0.32);   // stalk onto the bar
    // white side box on a chrome rail, red lamp at its back
    const boxX = sx * 0.29;
    const box = add(new THREE.BoxGeometry(0.17, 0.27, 0.42), white, boxX, 0.66, -0.58);
    add(new THREE.BoxGeometry(0.175, 0.02, 0.425), dark, boxX, 0.71, -0.58);            // lid seam
    add(new THREE.BoxGeometry(0.03, 0.04, 0.08), chrome, boxX + sx * 0.087, 0.62, -0.5);  // latch
    tube([[sx * 0.14, 0.5, -0.3], [sx * 0.39, 0.5, -0.32], [sx * 0.39, 0.5, -0.84], [sx * 0.14, 0.52, -0.86]], 0.012);
    const rl = add(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 16), light, boxX, 0.83, -0.72);
    rl.scale.y = 0.8;
  }
  // siren speaker on the right of the engine, facing forward
  const horn = add(new THREE.CylinderGeometry(0.065, 0.045, 0.07, 20, 1, true), chrome, -0.2, 0.47, 0.36);
  horn.rotation.x = Math.PI / 2; horn.material = chrome;
  const cone = add(new THREE.CircleGeometry(0.058, 20), dark, -0.2, 0.47, 0.385);
  add(new THREE.CylinderGeometry(0.02, 0.02, 0.025, 10), chrome, -0.2, 0.47, 0.39).rotation.x = Math.PI / 2;
  return { screen, cone };
}
function policeLivery(model, body, kind) {
  const key = 'police-livery';
  let tex = glowCache.get(key);
  if (!tex) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#1d3f8f'; g.fillRect(0, 86, 512, 18);
    g.fillStyle = '#c8141c'; g.fillRect(0, 106, 512, 8);
    g.fillStyle = '#1d3f8f'; g.font = '800 62px "Nirmala UI", "Noto Sans Devanagari", "Mangal", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ट्राफिक प्रहरी', 256, 44);
    tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    glowCache.set(key, tex);
  }
  // no racing numbers on a police bike
  body.traverse(o => { if (o.isMesh && o.material.name === 'Decal') o.visible = false; });
  const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.4, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 });
  for (const side of [-1, 1]) {
    // on the side fairing, below and ahead of the rider's knee
    const p = kind === 'cafe' ? sideSurface(model, body, side, 0.8, 0.02) : sideSurface(model, body, side, 0.68, -0.72);   // on the tank, or the flat side of the pannier
    if (!p) continue;
    const d = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.085), mat);
    d.position.set(p.x + side * 0.006, p.y, p.z); d.rotation.y = side * Math.PI / 2;
    model.add(d);                                                    // text, so never mirrored
  }
}
// Model name in slanted racing letters with an accent slash, on a clear background.
function decalTex(text, accent) {
  const key = 'decal' + text + accent;
  if (glowCache.has(key)) return glowCache.get(key);
  const c = document.createElement('canvas'); c.width = 320; c.height = 100;
  const g = c.getContext('2d');
  g.fillStyle = accent; g.beginPath(); g.moveTo(10, 92); g.lineTo(70, 92); g.lineTo(110, 60); g.lineTo(50, 60); g.closePath(); g.fill();
  g.font = 'italic 900 64px Arial, sans-serif'; g.textBaseline = 'middle';
  g.lineWidth = 6; g.strokeStyle = '#ffffff'; g.strokeText(text, 96, 46);
  g.fillStyle = '#121214'; g.fillText(text, 96, 46);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  glowCache.set(key, t);
  return t;
}
// Light from an underglow, painted onto the road under the bike: a soft oval,
// or a pair of little wings. Additive, so it reads as light, not as an object.
const glowCache = new Map();
function groundGlowTex(shape, color) {
  const key = shape + color;
  if (glowCache.has(key)) return glowCache.get(key);
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  if (shape === 'wings') {
    // two swept wings, feathered at the trailing edge, glowing outwards
    g.shadowColor = color; g.shadowBlur = 26;
    for (const side of [-1, 1]) {
      g.save(); g.translate(256, 120); g.scale(side, 1);
      const grad = g.createLinearGradient(10, 0, 230, 0);
      grad.addColorStop(0, color); grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(12, -8);
      g.bezierCurveTo(70, -70, 160, -90, 236, -60);           // leading edge sweeps up and out
      g.bezierCurveTo(200, -40, 210, -20, 190, -8);           // wing tip
      for (let f = 0; f < 4; f++) {                            // feathered trailing edge
        const x0 = 190 - f * 42, x1 = x0 - 42;
        g.quadraticCurveTo((x0 + x1) / 2, 34 - f * 4, x1, 6 + f * 3);
      }
      g.lineTo(12, 10);
      g.closePath(); g.fill();
      g.restore();
    }
  } else if (shape === 'star') {
    // five-pointed star with a soft glow around it
    g.shadowColor = color; g.shadowBlur = 30; g.fillStyle = color;
    const cx = 256, cy = 128, R = 118, r = 50;
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r : R;
      g.lineTo(cx + Math.cos(a) * rad * 2, cy + Math.sin(a) * rad);     // the canvas is 2:1 but lies on a square patch, so stretch x
    }
    g.closePath(); g.fill();
  } else {
    const grad = g.createRadialGradient(256, 128, 8, 256, 128, 128);
    grad.addColorStop(0, color); grad.addColorStop(0.55, color + 'bb'); grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad; g.save(); g.translate(256, 128); g.scale(1, 1); g.translate(-256, -128);
    g.fillRect(0, 0, 512, 256); g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  glowCache.set(key, t);
  return t;
}
// One projected wing, like the LED "angel wing" lights sold for sport bikes:
// separate feather stripes fanning out from a projector beside the bike.
// u runs outwards from the bike, v from the front (projector) to the back.
function wingTex(color) {
  const key = 'wingp2' + color;
  if (glowCache.has(key)) return glowCache.get(key);
  const W = 256, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = color; g.shadowColor = color; g.shadowBlur = 8;
  // Feathers grow from the wing's leading edge beside the bike: short and
  // nearly sideways at the front, longer and swept back further down, the
  // last ones running straight back to form the wing tip at the tail.
  const N = 15, feathers = [];
  for (let k = 0; k < N; k++) {
    const t = k / (N - 1);
    const bx = 8 + t * 6, by = (0.05 + 0.46 * t) * H;        // root on the leading edge
    const ang = (14 + 70 * Math.pow(t, 1.15)) * Math.PI / 180;
    let len = W * (0.5 + 0.75 * t);
    const tipY = by + Math.sin(ang) * len;
    if (tipY > H * 0.97) len *= (H * 0.97 - by) / (tipY - by);
    const tipX = bx + Math.cos(ang) * len;
    if (tipX > W * 0.97) len *= (W * 0.97 - bx) / (tipX - bx);
    feathers.push({ bx, by, ang, len, wid: H * (0.028 + 0.01 * t) });
  }
  for (const f of feathers.reverse()) {
    const ca = Math.cos(f.ang), sa = Math.sin(f.ang), nx = -sa, ny = ca;   // along and across the feather
    const at = d => [f.bx + ca * d, f.by + sa * d];
    const [x1, y1] = at(f.len * 0.72), [xt, yt] = at(f.len);
    g.beginPath();
    g.moveTo(f.bx - nx * f.wid * 0.35, f.by - ny * f.wid * 0.35);
    g.lineTo(x1 - nx * f.wid * 0.5, y1 - ny * f.wid * 0.5);         // full width most of the way
    g.lineTo(xt, yt);                                                 // pointed tip
    g.lineTo(x1 + nx * f.wid * 0.5, y1 + ny * f.wid * 0.5);
    g.lineTo(f.bx + nx * f.wid * 0.35, f.by + ny * f.wid * 0.35);
    g.closePath(); g.fill();
  }
  // the beam from the projector to the first feathers
  const beam = g.createRadialGradient(6, 8, 2, 6, 8, 60);
  beam.addColorStop(0, color); beam.addColorStop(1, 'rgba(0,0,0,0)');
  g.shadowBlur = 0; g.fillStyle = beam; g.fillRect(0, 0, 80, 80);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  glowCache.set(key, tx);
  return tx;
}
function wingProjectors(model, color) {
  const mat = new THREE.MeshBasicMaterial({ map: wingTex(color), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 });
  const led = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 3 });
  for (const side of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 2.4).rotateX(-Math.PI / 2), mat);
    // inner edge beside the bike, projector end at the front (model +z is forward)
    w.position.set(side * (0.22 + 0.675), 0.02, 0.5 - 2.4 / 2);
    w.scale.set(side, 1, -1);
    w.renderOrder = 2; w.userData.own = true; w.userData.ground = true;
    model.add(w);
    // the little projector lamp low on the side, just behind the front wheel
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), led);
    p.position.set(side * 0.2, 0.32, 0.42); p.userData.own = true;
    model.add(p);
  }
}
// Hyper underglow: two crisp neon rails on the road beside the bike, between the wheels.
function railTex(color) {
  const key = 'rail' + color;
  if (glowCache.has(key)) return glowCache.get(key);
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 64, 0);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.4, color); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(0.6, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  const fade = g.createLinearGradient(0, 0, 0, 256);                 // soft ends
  fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(0.15, 'rgba(0,0,0,0)'); fade.addColorStop(0.85, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = fade; g.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  glowCache.set(key, t);
  return t;
}
// A light streak along the road, bright at its front end and fading away behind.
function trailTex(color) {
  const key = 'trail' + color;
  if (glowCache.has(key)) return glowCache.get(key);
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const g = c.getContext('2d');
  const across = g.createLinearGradient(0, 0, 64, 0);
  across.addColorStop(0, 'rgba(0,0,0,0)'); across.addColorStop(0.42, color); across.addColorStop(0.5, '#ffffff'); across.addColorStop(0.58, color); across.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = across; g.fillRect(0, 0, 64, 256);
  const along = g.createLinearGradient(0, 0, 0, 256);            // canvas bottom lies next to the bike, top at the far end
  along.addColorStop(0, 'rgba(0,0,0,1)'); along.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = along; g.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  glowCache.set(key, t);
  return t;
}
function neonRails(model, color) {
  const glowMat = map => new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  const flat = (w, d, mat, x, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), mat);
    m.position.set(x, 0.022, z); m.renderOrder = 3; m.userData.own = true; m.userData.ground = true;
    model.add(m);
    return m;
  };
  const rail = glowMat(railTex(color));
  for (const x of [-0.52, 0.52]) {
    const r = flat(0.1, 1.0, rail, x, -0.08);
    // the rails breathe, slowly brighter and dimmer
    r.onBeforeRender = () => { rail.opacity = 0.72 + 0.28 * Math.sin(performance.now() / 230); };
    // light trails running back from the rails; the game sets their length from the speed
    const geo = new THREE.PlaneGeometry(0.08, 1).rotateX(-Math.PI / 2).translate(0, 0, -0.5);
    const tr = new THREE.Mesh(geo, glowMat(trailTex(color)));
    tr.position.set(x, 0.021, -0.58); tr.scale.set(1, 1, 0.01); tr.visible = false;
    tr.renderOrder = 3; tr.userData.own = true; tr.userData.ground = true; tr.userData.trail = true;
    model.add(tr);
  }
}
// Glowing arcs on both sides of each wheel; they turn with the wheel, so they streak.
function wheelArcs(body, color, count = 2, radius = 0.2) {
  const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.6 });
  for (const name of ['Wheel_Front', 'Wheel_Rear']) {
    const w = body.getObjectByName(name);
    if (!w) continue;
    const off = name === 'Wheel_Rear' ? 0.097 : 0.072;
    for (const x of [-off, off]) for (let i = 0; i < count; i++) {
      const a0 = i * Math.PI * 2 / count;
      const arc = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.009, 6, 20, Math.PI / (count + 1)).rotateZ(a0).rotateY(Math.PI / 2), mat);
      arc.position.x = x; arc.userData.own = true;
      w.add(arc);
    }
  }
}
function groundGlow(model, shape, color, w, d) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: groundGlowTex(shape, color), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
  m.position.y = 0.02; m.renderOrder = 2; m.userData.own = true; m.userData.ground = true;
  model.add(m);
  return m;
}
// Extra parts that make the bigger bikes look the part.
function addTierParts(model, tier, look, body) {
  // lights take the bike's colour; a near-black bike glows blue, as black light would not show
  const k = new THREE.Color(look.bike), lightCol = k.r * 0.3 + k.g * 0.59 + k.b * 0.11 < 0.04 ? '#21e6ff' : look.bike;
  if (tier.stripes) {
    // twin racing stripes over the nose, tank and tail
    const white = std(tier.stripes, { roughness: 0.3 });
    for (const x of [-0.045, 0.045]) { bodyStrip(model, body, x, 0.84, 0.05, white, 0.03); bodyStrip(model, body, x, -0.5, -0.97, white, 0.03); }
  }
  if (tier.neon) {
    // glowing pinstripes along the fairing and tail edges
    const glow = new THREE.MeshStandardMaterial({ color: tier.neon, emissive: tier.neon, emissiveIntensity: 2.5 });
    for (const x of [-0.13, 0.13]) { bodyStrip(model, body, x, 0.8, 0.2, glow, 0.014); bodyStrip(model, body, x * 0.8, -0.45, -0.96, glow, 0.014); }
  }
  if (tier.fatRear) {
    // a fat rear tyre, the first thing you see from behind
    const rear = body.getObjectByName('Wheel_Rear');
    if (rear) rear.scale.x = 1.55;
  }
  const part = (geo, mat, x, y, z, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = true; m.userData.own = true; model.add(m); return m; };
  const back = { cafe: -1.02, superbike: -1.0, sport: -0.94, touring: -1.22 }[tier.kind];   // just behind the tail
  const fitsSuper = tier.kind === 'superbike';
  if (tier.ducktail) {
    // raised tail spoiler in the bike's colour
    const duck = part(new THREE.BoxGeometry(0.24, 0.025, 0.17), std(look.bike, { roughness: 0.3, metalness: 0.3 }), 0, 0.97, -0.9, 0.45);
    duck.castShadow = true;
  }
  if (tier.decal) {
    const tex = decalTex(tier.decal, lightCol);
    for (const side of [-1, 1]) {
      model.updateMatrixWorld(true);
      _rf.set(side * 1, 0.66, 0.26).applyMatrix4(model.matrixWorld);
      _ray.set(_rf, _rd.set(-side, 0, 0).transformDirection(model.matrixWorld));
      const hit = _ray.intersectObject(body, true)[0];
      if (!hit) continue;
      const p = model.worldToLocal(hit.point.clone());
      const d = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.075), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -4 }));
      d.position.set(p.x + side * 0.004, p.y, p.z); d.rotation.y = side * Math.PI / 2; d.userData.own = true;
      model.add(d);
    }
  }
  if (tier.twinExhaust) {
    // a matching silencer on the right: mirror the model's own exhaust pipes,
    // can and carbon end cap, so the new can is plumbed into the engine too
    const parts = [];
    body.traverse(o => { if (o.isMesh && !o.userData.own && ['Exhaust', 'Titanium', 'Carbon'].includes(o.material.name)) parts.push(o); });
    for (const o of parts) {
      if (o.parent && /Swingarm/.test(o.parent.name)) continue;            // the swingarm's carbon guard is already symmetric
      const m = o.clone();
      m.material = o.material.clone(); m.material.side = THREE.DoubleSide;  // mirroring turns the faces inside out
      m.scale.x *= -1; m.userData.own = true;
      o.parent.add(m);
    }
  }
  if (tier.raceScreen) {
    // a taller screen: the bike's own windscreen stretched up and back from its
    // lower front edge, so it still meets the nose of the fairing naturally
    body.traverse(o => {
      if (!o.isMesh || o.material.name !== 'Screen') return;
      const g = o.geometry.clone();
      g.translate(0, -0.961, -0.744); g.scale(1.04, 1.32, 1.32); g.translate(0, 0.961, 0.744);
      o.geometry = g; o.userData.own = true;
    });
  }
  if (tier.noNumbers) {
    // hide the model's race-number decals ("9" on the nose and sides)
    body.traverse(o => { if (o.isMesh && o.material.name === 'Decal') o.visible = false; });
  }
  if (tier.headlamp) {
    // an ordinary twin-lamp headlight in a smoked housing, flush on the nose
    const p = frontSurface(model, body, 0, 0.8);
    if (p) {
      const shape = new THREE.Shape();
      shape.moveTo(-0.1, -0.022); shape.lineTo(0.1, -0.022); shape.lineTo(0.085, 0.024); shape.lineTo(-0.085, 0.024); shape.closePath();
      const housing = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshPhysicalMaterial({ color: '#1c232d', metalness: 0.5, roughness: 0.08, clearcoat: 1 }));
      housing.position.set(0, p.y, p.z + 0.006); housing.userData.own = true; model.add(housing);
      const bulb = new THREE.MeshStandardMaterial({ color: '#f4f8ff', emissive: '#e6f0ff', emissiveIntensity: 2.6 });
      for (const sx of [-1, 1]) {
        const l = new THREE.Mesh(new THREE.CircleGeometry(0.017, 18), bulb);
        l.scale.x = 1.5; l.position.set(sx * 0.045, p.y, p.z + 0.008); l.userData.own = true; model.add(l);
      }
    }
  }
  if (tier.raceFace) {
    // its own face: angled LED eyes and a central ram-air intake
    const drl = new THREE.MeshStandardMaterial({ color: lightCol, emissive: lightCol, emissiveIntensity: 3 });
    for (const sx of [-1, 1]) for (const [x, y, len, tilt] of [[0.12, 0.9, 0.11, 0.42], [0.155, 0.85, 0.07, 0.2]]) {
      const p = frontSurface(model, body, sx * x, y);
      if (!p) continue;
      const e = new THREE.Mesh(new THREE.BoxGeometry(len, 0.012, 0.012), drl);
      e.position.set(p.x, p.y, p.z + 0.006); e.rotation.z = sx * tilt; e.userData.own = true;
      model.add(e);
    }
    const intake = frontSurface(model, body, 0, 0.8);
    if (intake) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.03), std('#0b0b0c', { roughness: 0.8 }));
      r.position.set(0, intake.y, intake.z - 0.005); r.userData.own = true;
      model.add(r);
      const rim = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.06, 0.02), std(lightCol, { metalness: 0.5, roughness: 0.3 }));
      rim.position.set(0, intake.y, intake.z - 0.012); rim.userData.own = true;
      model.add(rim);
    }
  }
  if (tier.aero) {
    // two carbon winglets per side, set flush onto the fairing
    const carbon = std('#141517', { roughness: 0.3, metalness: 0.4 });
    for (const side of [-1, 1]) for (const [y, z, sz] of [[0.74, 0.5, 1], [0.64, 0.46, 0.8]]) {
      const p = sideSurface(model, body, side, y, z);
      if (!p) continue;
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.16 * sz, 0.014, 0.19 * sz), carbon);
      w.position.set(p.x + side * 0.075 * sz, y, z); w.rotation.z = side * 0.28; w.castShadow = true; w.userData.own = true;
      model.add(w);
    }
  }
  if (tier.unicorn) {
    // unicorn badge on each tail side panel, facing forward on both sides
    const mat = new THREE.MeshStandardMaterial({ map: unicornTex(lightCol), transparent: true, roughness: 0.4, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 });
    for (const side of [-1, 1]) {
      const p = sideSurface(model, body, side, 0.83, -0.52);
      if (!p) continue;
      const d = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.15), mat);
      d.position.set(p.x + side * 0.004, p.y, p.z); d.rotation.y = side * Math.PI / 2;
      if (side < 0) d.scale.x = -1;
      d.userData.own = true;
      model.add(d);
    }
  }
  if (tier.underglow) {
    // a slim light under the belly, spreading on the road as a pair of wings
    const led = new THREE.MeshStandardMaterial({ color: lightCol, emissive: lightCol, emissiveIntensity: 2.6 });
    part(new THREE.BoxGeometry(0.03, 0.01, 0.6), led, 0, 0.17, 0.02).castShadow = false;
    wingProjectors(model, lightCol);
  }
  if (tier.spinLights) wheelArcs(body, lightCol, 4, 0.226);
  if (tier.wheelLights) {
    // LED rings on both sides of each wheel; they sit on the wheels, so they spin with them
    const ring = new THREE.MeshStandardMaterial({ color: lightCol, emissive: lightCol, emissiveIntensity: 1.4 });
    for (const name of ['Wheel_Front', 'Wheel_Rear']) {
      const w = body.getObjectByName(name);
      if (!w) continue;
      const off = name === 'Wheel_Rear' ? 0.095 : 0.07;              // the rear rim is wider: sit outside it
      for (const x of [-off, off]) {
        const r = new THREE.Mesh(new THREE.TorusGeometry(0.212, 0.0055, 6, 48).rotateY(Math.PI / 2), ring);
        r.position.x = x; r.userData.own = true;
        w.add(r);
      }
    }
  }
  if (tier.screen) {
    // tall touring windscreen above the stock one
    part(new THREE.BoxGeometry(0.34, 0.3, 0.012), new THREE.MeshStandardMaterial({ color: '#9fb4c4', transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.2 }), 0, 1.13, 0.58, -0.55);
  }
  if (tier.luggage) {
    // hard side cases and a top box, lids in the bike's colour
    const shell = std('#1b1c1f', { roughness: 0.45 }), lid = std(look.bike, { roughness: 0.35, metalness: 0.2 });
    for (const x of [-0.29, 0.29]) {
      part(new THREE.BoxGeometry(0.17, 0.3, 0.46), shell, x, 0.6, -0.5);
      part(new THREE.BoxGeometry(0.175, 0.05, 0.465), lid, x, 0.77, -0.5);
    }
    part(new THREE.BoxGeometry(0.38, 0.24, 0.34), shell, 0, 1.0, -0.78);
    part(new THREE.BoxGeometry(0.385, 0.05, 0.345), lid, 0, 1.13, -0.78);
  }
  if (tier.wings && fitsSuper) {
    // carbon winglets on the fairing
    const carbon = std('#141517', { roughness: 0.3, metalness: 0.4 });
    for (const x of [-0.25, 0.25]) for (const [y, z, s] of [[0.76, 0.56, 1], [0.66, 0.5, 0.8]]) {
      const w = part(new THREE.BoxGeometry(0.17 * s, 0.016, 0.2 * s), carbon, x + Math.sign(x) * 0.02 * s, y, z);
      w.rotation.z = Math.sign(x) * 0.3;
    }
  }
  if (tier.glow) {
    // wide neon strip underneath, a full-width LED tail bar and twin glowing exhausts
    // a slim blue light under the belly and its soft pool of light on the road
    const neon = new THREE.MeshStandardMaterial({ color: lightCol, emissive: lightCol, emissiveIntensity: 2.2 });
    part(new THREE.BoxGeometry(0.03, 0.01, 0.8), neon, 0, 0.18, -0.05).castShadow = false;
    // between the wheels only: the wheelbase runs from about z -0.6 (rear) to +0.45 (front)
    // a star whose points stop just inside the side rails, and small stars in the gaps
    groundGlow(model, 'star', lightCol, 0.9, 0.9).position.z = -0.08;
    for (const x of [-0.36, 0.36]) for (const z of [-0.36, 0.2]) groundGlow(model, 'star', lightCol, 0.2, 0.2).position.set(x, 0.021, z);
    neonRails(model, lightCol);
    wheelArcs(body, lightCol);
    if (fitsSuper) {
      const pipe = std('#2a2b2e', { metalness: 0.9, roughness: 0.25 });
      part(new THREE.CylinderGeometry(0.045, 0.05, 0.42, 14), pipe, 0.17, 0.28, -0.6, Math.PI / 2 + 0.15);
      const fire = new THREE.MeshStandardMaterial({ color: '#ff7a1a', emissive: '#ff5a10', emissiveIntensity: 3 });
      for (const x of [-0.17, 0.17]) part(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 14), fire, x, x > 0 ? 0.31 : 0.24, x > 0 ? -0.81 : -0.775, Math.PI / 2).castShadow = false;
    }
  }
}

function mergeSimple(geos) {
  let n = 0;
  const list = geos.map(g => { const c = g.index ? g.toNonIndexed() : g; n += c.attributes.position.count; return c; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  let o = 0;
  for (const c of list) { pos.set(c.attributes.position.array, o * 3); nor.set(c.attributes.normal.array, o * 3); o += c.attributes.position.count; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return g;
}

const _S = new THREE.Vector3(), _E = new THREE.Vector3(), _H = new THREE.Vector3(), _T = new THREE.Vector3(), _hint = new THREE.Vector3();
function toWorld(u, v, out) { return u.model.localToWorld(out.copy(v)); }
function dirWorld(u, v, out) { u.model.getWorldQuaternion(_mq); return out.copy(v).applyQuaternion(_mq); }

// Seat the rider: hips on the seat, back bent over the tank, feet on the pegs.
function poseStatic(u) {
  const { bones: b, fit } = u;
  u.lean.updateWorldMatrix(true, true);
  b.Hips.position.copy(fit.hips);
  b.Hips.updateWorldMatrix(true, true);
  const torso = dirWorld(u, fit.torso, new THREE.Vector3());
  worldPos(b.Spine, _S);
  aimBone(b.Spine, b.Chest, _T.copy(_S).add(torso));
  worldPos(b.Chest, _S);
  aimBone(b.Chest, b.Neck, _T.copy(_S).add(torso));
  worldPos(b.Neck, _S);
  aimBone(b.Neck, b.Head, _T.copy(_S).add(dirWorld(u, fit.neck, _t3)));
  for (const [s, sx] of [['L', 1], ['R', -1]]) {
    const up = b['UpperLeg_' + s], lo = b['LowerLeg_' + s], ft = b['Foot_' + s];
    worldPos(up, _S);
    const peg = toWorld(u, _t3.set(fit.peg.x * sx, fit.peg.y, fit.peg.z), new THREE.Vector3());
    const hint = dirWorld(u, _t3.set(fit.kneeHint.x * sx, fit.kneeHint.y, fit.kneeHint.z), _hint);
    solve(_S, peg, lo.position.length(), ft.position.length(), hint, _E, _H);
    aimBone(up, lo, _E);
    aimBone(lo, ft, _H);
  }
}

// Hands on the grips; the swinging arm reaches out to the side.
// to: optional point in the model's space for the moving hand to reach
// instead of the usual raised swing (and elbow: which way its elbow points).
export function poseArms(u, swingSide, k, to, elbow) {
  const key = swingSide * 10 + Math.round(k * 20);
  if (to) u.armKey = null;
  else if (key === u.armKey) return;
  else u.armKey = key;
  const { bones: b, fit } = u;
  u.lean.updateWorldMatrix(true, false);
  u.model.updateWorldMatrix(false, false);
  for (const [s, sx, side] of [['L', 1, -1], ['R', -1, 1]]) {
    // model +x is the rider's left hand; after the PI turn that is the game's left side (-1)
    const up = b['UpperArm_' + s], lo = b['LowerArm_' + s], hd = b['Hand_' + s];
    up.parent.updateWorldMatrix(true, false);
    up.updateWorldMatrix(false, false);
    worldPos(up, _S);
    const grip = _t3.set(fit.grip.x * sx, fit.grip.y, fit.grip.z);
    let hintV = _hint.set(fit.elbowHint.x * sx, fit.elbowHint.y, fit.elbowHint.z);
    if (side === swingSide && k > 0) {
      grip.lerp(to ? _t2.set(to.x * sx, to.y, to.z) : _t2.set(0.9 * sx, 1.32, 0.05), k);
      hintV = elbow ? _hint.set(elbow.x * sx, elbow.y, elbow.z) : _hint.set(0.3 * sx, 1, -0.6);
    }
    const target = toWorld(u, grip, new THREE.Vector3());
    const hint = dirWorld(u, hintV, new THREE.Vector3());
    solve(_S, target, lo.position.length(), hd.position.length(), hint, _E, _H);
    aimBone(up, lo, _E);
    aimBone(lo, hd, _H);
  }
}

// Head down (droop 0..1) and turned to the side (turn, -1..1), for a rider
// who just lost. poseHead(u, 0, 0) puts it back.
const _down = new THREE.Vector3(0, -0.25, 1).normalize();
export function poseHead(u, droop, turn) {
  const { bones: b, fit } = u;
  if (!b || !b.Neck || !b.Head) return;
  u.lean.updateWorldMatrix(true, true);
  const dir = _t3.copy(fit.neck).lerp(_down, droop);
  dir.x += turn * 0.55;
  dir.normalize();
  worldPos(b.Neck, _S);
  aimBone(b.Neck, b.Head, _T.copy(_S).add(dirWorld(u, dir, _t2)));
}

// ---------- off the bike: crash falls and pedestrians ----------
// Take the rider off the bike into the free group (pose with poseFallen).
export function detachRider(u) {
  if (u.mode === 'free') return;
  u.mode = 'free';
  u.model.remove(u.rider);
  u.pivot.add(u.rider);
  u.rider.position.set(0, -u.hipsRest.y, 0);
  for (const kind in u.weapons) for (const sd of ['L', 'R']) u.weapons[kind][sd].visible = false;
}
// Put the rider back in the saddle.
export function attachRider(u) {
  if (u.mode !== 'free' || u.ped) return;
  u.mode = 'bike';
  u.pivot.remove(u.rider);
  u.model.add(u.rider);
  u.rider.position.set(0, 0, 0);
  for (const [b, q] of u.rest) b.quaternion.copy(q);
  poseStatic(u);
  u.armKey = null;
  poseArms(u, 0, 0);
}

const _q2 = new THREE.Quaternion(), _hv = new THREE.Vector3(), _tv = new THREE.Vector3(), _sv = new THREE.Vector3();
const _eh = new THREE.Vector3(), _kh = new THREE.Vector3();
const HANDS = [new THREE.Vector3(), new THREE.Vector3()], FEET = [new THREE.Vector3(), new THREE.Vector3()];
// Rest pose for the spine and head, then hands and feet onto targets (in the
// body's own space: +x its left, +z its front, feet on y = 0 when standing).
function poseBody(u, elbow, knee) {
  const { bones: b, rider } = u;
  for (const [bone, q] of u.rest) bone.quaternion.copy(q);
  b.Hips.position.copy(u.hipsRest);
  rider.updateWorldMatrix(true, true);
  rider.getWorldQuaternion(_q2);
  const limb = (up, lo, end, target, hint) => {
    up.updateWorldMatrix(true, false);
    worldPos(up, _sv);
    const T = rider.localToWorld(_tv.copy(target));
    solve(_sv, T, lo.position.length(), end.position.length(), _hv.copy(hint).applyQuaternion(_q2), _E, _H);
    aimBone(up, lo, _E);
    aimBone(lo, end, _H);
  };
  [['L', 1], ['R', -1]].forEach(([s, sx], i) => {
    limb(b['UpperArm_' + s], b['LowerArm_' + s], b['Hand_' + s], HANDS[i], _eh.set(elbow.x * sx, elbow.y, elbow.z));
    limb(b['UpperLeg_' + s], b['LowerLeg_' + s], b['Foot_' + s], FEET[i], _kh.set(knee.x * sx, knee.y, knee.z));
  });
}
const ELBOW_OUT = new THREE.Vector3(0.6, -0.2, -1), ELBOW_DOWN = new THREE.Vector3(0.25, 0, -1), KNEE = new THREE.Vector3(0.1, 0, 1);
const smooth = k => k * k * (3 - 2 * k);
const mix = (a, b, k) => a + (b - a) * k;

// Pose a body off the bike. st.stage is one of
//   tumble (thrown, k 0..1), lie, getup (k), walk (st.walk = stride phase),
//   lift (bending to pick the bike up, k), stand.
// st.x / st.z place it in the bike's free space (+z ahead, +x to the left),
// st.yaw turns it (0 = facing ahead), st.dir is the side it was thrown to.
export function poseFallen(u, st) {
  detachRider(u);
  const hy = u.hipsRest.y, k = Math.min(1, Math.max(0, st.k || 0));
  let y = hy, pitch = 0, roll = 0, elbow = ELBOW_DOWN;
  const spread = () => {
    for (let i = 0; i < 2; i++) { const sx = i ? -1 : 1; HANDS[i].set(sx * 0.78, hy + 0.5, 0.05); FEET[i].set(sx * 0.2, 0.02, 0.12); }
    elbow = ELBOW_OUT;
  };
  const stand = (ground, w, stride) => {
    for (let i = 0; i < 2; i++) {
      const sx = i ? -1 : 1, s = i ? -1 : 1;
      FEET[i].set(sx * 0.11, ground + 0.08 + Math.max(0, s * Math.cos(w)) * 0.09 * stride, s * Math.sin(w) * 0.3 * stride);
      HANDS[i].set(sx * 0.21, hy - 0.1, -s * Math.sin(w) * 0.24 * stride);
    }
  };
  switch (st.stage) {
    case 'tumble': {
      // st.flips: whole somersaults before landing on the back (riders 1, people on foot 0)
      const flips = st.flips ?? 1, hop = st.hop ?? 0.7;
      pitch = -(0.5 + 2 * flips) * Math.PI * smooth(k);
      roll = Math.sin(k * Math.PI) * 0.5 * (st.dir || 1);
      y = mix(hy * 0.8, 0.15, k) + Math.sin(k * Math.PI) * hop;
      spread();
      break;
    }
    case 'lie':
      pitch = -Math.PI / 2; y = 0.15;
      spread();
      break;
    case 'getup': {
      const e = smooth(k);
      pitch = -Math.PI / 2 * (1 - Math.min(1, e * 1.7));
      y = mix(0.15, hy, e);
      const ground = hy - y;
      for (let i = 0; i < 2; i++) { const sx = i ? -1 : 1; FEET[i].set(sx * 0.13, ground + 0.08, 0.18 * (1 - e)); HANDS[i].set(sx * 0.3, ground + 0.2 + e * 0.6, 0.3 * (1 - e)); }
      break;
    }
    case 'walk':
      y = hy - 0.03 + Math.abs(Math.sin(st.walk || 0)) * 0.04;
      stand(hy - y, st.walk || 0, 1);
      break;
    case 'handsup':
      // arrested: standing, hands raised beside the head
      stand(0, 0, 0);
      for (let i = 0; i < 2; i++) HANDS[i].set((i ? -1 : 1) * 0.3, hy + 0.78, 0.06);
      elbow = ELBOW_OUT;
      break;
    case 'lift':
      y = hy - 0.14 * (1 - k);
      stand(hy - y, 0, 0);
      for (let i = 0; i < 2; i++) HANDS[i].set((i ? -1 : 1) * 0.22, 0.78 + 0.22 * k, 0.42);
      break;
    default:
      stand(0, 0, 0);
  }
  u.pivot.position.set(st.x || 0, y, st.z || 0);
  u.pivot.rotation.set(pitch, st.yaw || 0, roll, 'YXZ');
  poseBody(u, elbow, KNEE);
}

// ---------- pedestrians ----------
let topi = null;
function topiTex() {
  if (topi) return topi;
  const c = document.createElement('canvas'); c.width = 128; c.height = 32;
  const g = c.getContext('2d'), cols = ['#b3261e', '#1f5fd1', '#1f9d4c', '#f6c623', '#f4f4f4', '#6e2c00'];
  g.fillStyle = '#2a2a2a'; g.fillRect(0, 0, 128, 32);
  for (let i = 0; i < 40; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect((i * 37) % 128, (i * 13) % 28, 6, 4); }
  topi = new THREE.CanvasTexture(c); topi.colorSpace = THREE.SRGBColorSpace;
  return topi;
}
// A person on foot, built from the same model: own shirt and trousers, and a
// dhaka topi for some. Pose it with poseFallen(u, { stage: 'walk' | 'stand' }).
export function makePedestrian(look) {
  const g = new THREE.Group(), free = new THREE.Group(), pivot = new THREE.Group();
  free.rotation.y = Math.PI;
  g.add(free); free.add(pivot);
  const rider = skeletonClone(M.man);
  rider.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true; o.frustumCulled = false;
    const n = o.material.name;
    if (n === 'Tee_Navy') { const m = o.material.clone(); m.color.set(look.shirt); o.material = m; }
    else if (n === 'Denim') { const m = o.material.clone(); m.color.set(look.pants); o.material = m; }
  });
  pivot.add(rider);
  const bones = {};
  for (const n of BONES) bones[n] = rider.getObjectByName(n);
  const rest = new Map(BONES.map(n => [bones[n], bones[n].quaternion.clone()]));
  const hipsRest = bones.Hips.position.clone();
  rider.position.y = -hipsRest.y;
  if (look.topi) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.096, 0.1, 16), new THREE.MeshStandardMaterial({ map: topiTex(), roughness: 0.8 }));
    cap.position.set(0, 0.155, -0.005); cap.rotation.x = -0.12; cap.scale.z = 1.12;
    bones.Head.add(cap);
  }
  g.userData = { ped: true, rider, bones, rest, hipsRest, free, pivot, mode: 'free', weapons: {} };
  return g;
}
