// Asphalt Brawl: motorbike combat racing across Nepal.
// Real 3D (Three.js) with procedurally generated textures. All art is made in code.
import * as THREE from './vendor/three.module.min.js';
import { loadModels, modelsReady, makeBikeGLB, poseArms, poseHead, poseFallen, attachRider, makePedestrian, ensureBike, tierKind, bikeLoaded } from './riders.js';
import { Net, defaultServer, serverUrl, scanLanGames, isNative } from './net.js';
import { createPhoneHost, roomHostPlugin } from './hostroom.js';
import { setPlateZone } from './plates.js';
import { RHINO_GEOS, DEER_GEOS } from './rhino.js';
import { POKHARA_SPR, POKHARA_BOARDS, POKHARA_GEO, makeAnnapurna, placePokharaLandmarks, pokharaPiece, makeLakeLife } from './pokhara.js';
import { RING_SPR, RING_HIT, RING_BOARDS, RING_GEOM, ringStraights, ringCurves, ringSlopes, ringGrades, placeRingLandmarks, ringSigns, buildRingStreet, buildRingGrade, buildRingRivers, buildRingCity, makeRingLife, makeValleyRim, ringPiece } from './ringroad.js';
import { TERAI_SPR, TERAI_BRIDGE, placeTeraiLandmarks, teraiPiece, makeRhinos, stepRhino, makeDeer, stepDeer } from './terai.js';
import { MUSTANG_SPR, MUSTANG_HIT, MUSTANG_BOARDS, placeMustangLandmarks, MU_F, kagRise, mustangProfile, profileAt, buildKaliGandaki, buildMustangWalls, valleyNormals, makeMustangLife, makeMustangRange, mustangPiece } from './mustang.js';
import { ILAM_GEO, ILAM_FOOT, ILAM_SPR, placeIlamLandmarks, ilamKanyamAt, ilamCurves, teaHedges, teaRowsDraw, teaBushDraw, ilamPiece, hillPieces } from './ilam.js';
import { loadVehicles, vehiclesReady, makeVehicleGLB, pickModel } from './vehicles.js';
import { createMusic } from './music.js';

// ---------- logic constants (game units) ----------
const SEG = 200, STEP = 1 / 60;
const BASE_MAX = 7600;
const SAVE_KEY = 'asphalt-brawl-save-v1';
// game units -> metres
const MZ = 0.006;   // along the road (1 segment = 1.2 m, top speed ~45 m/s)
const MX = 7;       // lateral: x = +-1 is the road edge, road is 14 m wide
const MY = 0.004;   // height
const KH = 0.0045;  // heading change (radians) per segment per unit of curve
const SEGM = SEG * MZ;

const BIKES = [
  { name: 'Street 250', top: 1.00, acc: 1.00, cost: 0 },
  { name: 'Sport 600', top: 1.10, acc: 1.12, cost: 1500 },
  { name: 'Tourer 900', top: 1.20, acc: 1.24, cost: 3500 },
  { name: 'Star 1110', top: 1.31, acc: 1.36, cost: 7000 },
  { name: 'Supersport 1250RR', top: 1.42, acc: 1.48, cost: 12000 },
];
const WEAPONS = {
  fists: { name: 'Fists', reach: 0.30, dmg: 9 },
  club: { name: 'Club', reach: 0.40, dmg: 16 },
  chain: { name: 'Chain', reach: 0.48, dmg: 14 },
  baton: { name: 'Baton', reach: 0.38, dmg: 8 },
};
const RIVALS = [
  { name: 'Kale', jacket: '#1f1f24', helmet: '#e23b2e', bike: '#2a2a30', pants: '#30303a', weapon: 'club', variant: 'cafe' },
  { name: 'Saili', jacket: '#8a2be2', helmet: '#f5f5f5', bike: '#5b1d99', pants: '#2b2140', weapon: null },
  { name: 'Dawa', jacket: '#c0392b', helmet: '#ffd23f', bike: '#7d1a12', pants: '#2a2a2a', weapon: 'chain' },
  { name: 'Pemba', jacket: '#1e7d4f', helmet: '#111111', bike: '#155f3b', pants: '#1d2a22', weapon: null },
  { name: 'Maila', jacket: '#5a3a22', helmet: '#2f6fd6', bike: '#8a4b0c', pants: '#3a2b1c', weapon: 'club', variant: 'cafe' },
  { name: 'Bhote', jacket: '#4a5a6a', helmet: '#9be15d', bike: '#2c3742', pants: '#222222', weapon: null },
  { name: 'Rocky', jacket: '#d8d8d8', helmet: '#c0392b', bike: '#b8b8b8', pants: '#2c3e50', weapon: 'chain', variant: 'cafe' },
];
const PLAYER_LOOK = { jacket: '#c4361c', helmet: '#f4f4f2', helmetA: '#d6262b', helmetB: '#1f3f9f', bike: '#c41e24', pants: '#3b4a66' };
// Paints the player can pick in the garage.
const PAINTS = [['#c41e24', 'Red'], ['#1f5fd1', 'Blue'], ['#1f9d4c', 'Green'], ['#f6c623', 'Yellow'], ['#ff6a1a', 'Orange'], ['#7d3c98', 'Purple'], ['#f2f2f2', 'White'], ['#1e1e1e', 'Black']];
// Helmet designs and riding outfits the player can pick in the garage.
const HELMETS = [
  { name: 'Nepal', helmet: '#f4f4f2', helmetA: '#d6262b', helmetB: '#1f3f9f' },
  { name: 'Blaze', helmet: '#d62a1e', helmetA: '#ffb020', helmetB: '#1a1a1a' },
  { name: 'Ice', helmet: '#e8f6ff', helmetA: '#21b6e6', helmetB: '#0f3a6b' },
  { name: 'Stealth', helmet: '#1b1c1f', helmetA: '#5b6069', helmetB: '#c0392b' },
  { name: 'Gold', helmet: '#c9a227', helmetA: '#111111', helmetB: '#f4f4f2' },
  { name: 'Jungle', helmet: '#2f7a3a', helmetA: '#f6c623', helmetB: '#111111' },
];
const OUTFITS = [
  { name: 'Red leather', jacket: '#c4361c', pants: '#3b4a66' },
  { name: 'Black leather', jacket: '#1f1f24', pants: '#23232a' },
  { name: 'Blue racing', jacket: '#1f5fd1', pants: '#22305a' },
  { name: 'Brown jacket', jacket: '#6b4226', pants: '#3a2b1c' },
  { name: 'White', jacket: '#e8e6e0', pants: '#2c3e50' },
  { name: 'Green', jacket: '#2f6b3a', pants: '#2a3324' },
];
// The player's bike as it looks now: the bike owned and the paint chosen.
// In a room the rider keeps the room's look, the same one the other players
// build for them, so everybody sees the same bike.
function playerLook() {
  if (mp.look) return mp.look;
  return gearLook({ tier: save.bike });
}
// The player's chosen paint, helmet and outfit, with any overrides.
function gearLook(extra) {
  const h = HELMETS[save.helmet || 0] || HELMETS[0], o = OUTFITS[save.outfit || 0] || OUTFITS[0];
  return Object.assign({}, PLAYER_LOOK, { bike: save.paint || PLAYER_LOOK.bike, helmet: h.helmet, helmetA: h.helmetA, helmetB: h.helmetB, jacket: o.jacket, pants: o.pants }, extra);
}
// One look per multiplayer slot, so every rider in a room looks different.
const MP_LOOKS = [
  { jacket: '#c4361c', helmet: '#f4f4f2', helmetA: '#d6262b', helmetB: '#1f3f9f', bike: '#c41e24', pants: '#3b4a66' },
  { jacket: '#1f1f24', helmet: '#e23b2e', bike: '#2a2a30', pants: '#30303a', variant: 'cafe' },
  { jacket: '#8a2be2', helmet: '#f5f5f5', bike: '#5b1d99', pants: '#2b2140' },
  { jacket: '#c0392b', helmet: '#ffd23f', bike: '#7d1a12', pants: '#2a2a2a' },
  { jacket: '#1e7d4f', helmet: '#111111', bike: '#155f3b', pants: '#1d2a22' },
  { jacket: '#5a3a22', helmet: '#2f6fd6', bike: '#8a4b0c', pants: '#3a2b1c', variant: 'cafe' },
  { jacket: '#4a5a6a', helmet: '#9be15d', bike: '#2c3742', pants: '#222222' },
  { jacket: '#d8d8d8', helmet: '#c0392b', bike: '#b8b8b8', pants: '#2c3e50', variant: 'cafe' },
];
// Nepal traffic police: white uniform, black helmet, a classic white standard
// Tourer 900 fitted out with crash bars, red lamps and a siren
const COP_LOOK = { name: 'Traffic Police', jacket: '#eeeee8', helmet: '#141414', helmetA: '#f2f2f2', helmetB: '#141414', bike: '#f4f4f4', pants: '#1a2a55', cop: true, tier: 2 };
const FLAG_COLS = ['#1f5fd1', '#f4f4f4', '#d6262b', '#1f9d4c', '#f6c623'];

// Roads of Nepal. Point-to-point runs.
// Billboard slogans, shared by every road.
const CHIYA_BOARDS = ['CHIYA CONNECT', 'CHIYA KHANU BHO TA?', 'EK CUP CHIYA?', 'TATO TATO CHIYA', 'DUDH CHIYA', 'CHIYA BREAK', 'CHIYA KHAERA JANUS'];
const TRACKS = [
  {
    id: 'kanyam', name: 'Kanyam Tea Hills', place: 'Ilam, Koshi',
    blurb: 'Misty switchbacks through the tea gardens. Light traffic, slow police.',
    segs: 3200, seed: 7, curve: 4.5, hill: 45, straight: 0.15,
    skill: 0.88, cars: 22, oncoming: 10, copAfter: 55, prize: [1000, 600, 400, 200],
    sky: ['#7f9db6', '#dfe7ec'], fog: '#cfdcd6', fogNear: 40, fogFar: 480, peaks: 0.8, sun: 0.85,
    ground: 'tea', grass: ['#5c9a48', '#4a8a3c'], road: 'asphalt', lane: '#eeeeee', rumble: ['#f0f0f0', '#c8322d'],
    hills: 'tea', near: ['shade', 'shade', 'dhupi', 'ilamhouse', 'rhodo', 'flags', 'billboard', 'dhupi'], far: ['dhupi', 'dhupi', 'shade', 'ilamhouse', 'dhupi'],
    density: 0.5, milestone: 'ILAM', boards: CHIYA_BOARDS, ilam: true,
  },
  {
    id: 'mahendra', name: 'Chitwan Jungle Road', place: 'Chitwan, Terai',
    blurb: 'Deep sal forest, a Tharu village, the Narayani bridge and Bharatpur. Rhinos and deer on the verges.',
    segs: 3800, seed: 21, curve: 2.5, hill: 10, straight: 0.45,
    skill: 0.97, cars: 40, oncoming: 18, copAfter: 35, prize: [1500, 900, 600, 300],
    sky: ['#4f93d6', '#f2e4b8'], fog: '#eadfbf', fogNear: 80, fogFar: 750, peaks: 0.7, sun: 1.1,
    ground: 'grass', grass: ['#7f9c3c', '#6d8c34'], road: 'asphalt', lane: '#f2f2f2', rumble: ['#f2f2f2', '#2a2a2a'],
    hills: 'grass', near: ['sal', 'sal', 'sal', 'banana', 'field', 'haystack', 'pole', 'billboard', 'dhaba'], far: ['sal', 'sal', 'field', 'banana', 'sal', 'sal'],
    density: 0.5, milestone: 'BHARATPUR', boards: CHIYA_BOARDS, terai: true,
  },
  {
    // the id stays 'prithvi' so saved best times and unlocks carry over
    id: 'prithvi', name: 'Pokhara Lakeside', place: 'Phewa Lake, Pokhara',
    blurb: 'Damside to Khapaudi along Phewa Lake: Lakeside cafes, boats, Tal Barahi, the Peace Pagoda and paragliders under Machhapuchhre.',
    segs: 3700, seed: 33, curve: 3.6, hill: 0, straight: 0.25, river: true, lake: true,
    skill: 1.04, cars: 40, oncoming: 20, copAfter: 25, prize: [2000, 1200, 800, 400],
    sky: ['#3c84d2', '#d3e6f2'], fog: '#c2d6e4', fogNear: 140, fogFar: 1100, peaks: 1.6, sun: 1.05,
    ground: 'grass', grass: ['#5f9a44', '#4f8a3a'], road: 'asphalt', lane: '#f0f0f0', rumble: ['#f0f0f0', '#c8322d'],
    hills: 'grass', near: ['banana', 'house', 'sal', 'billboard', 'pole', 'banana'], far: ['sal', 'house', 'sal', 'banana'],
    density: 0.45, milestone: 'POKHARA', boards: POKHARA_BOARDS,
  },
  {
    id: 'ringroad', name: 'Kathmandu Ring Road', place: 'Kathmandu Valley',
    blurb: 'Kalanki round to Kalanki: the eight-lane southern arc, then the old road past the airport, Chabahil, the bus park and Swayambhu. Heavy traffic, police everywhere.',
    segs: 3600, seed: 48, curve: 2.6, hill: 0, straight: 0.4, ring: true,
    skill: 1.10, cars: 64, oncoming: 26, copAfter: 12, prize: [2600, 1500, 1000, 500],
    sky: ['#7fa6cc', '#e2ddd0'], fog: '#d8d3c7', fogNear: 120, fogFar: 900, carView: 420, peaks: 0.9, sun: 1.0,
    ground: 'pave', grass: ['#8d8470', '#7d7462'], road: 'asphalt', lane: '#eeeeee', edge: '#e2b62a', rumble: ['#c9c6be', '#b9b6ae'],
    hills: 'grass', near: [], far: [],
    density: 0, milestone: 'KTM', boards: RING_BOARDS,
  },
  {
    id: 'mustang', name: 'Mustang Trail', place: 'Jomsom to Kagbeni, Mustang',
    blurb: 'Up the Kali Gandaki from Jomsom airport: Twin Otters on the runway, the river bridge, the gravel riverbed, Kagbeni and its red monastery, then the climb towards Muktinath. The toughest riders race here.',
    segs: 4200, seed: 64, curve: 2.6, hill: 9, straight: 0.35, mustang: true,
    skill: 1.14, cars: 14, oncoming: 10, copAfter: 40, prize: [3500, 2000, 1300, 600],
    sky: ['#2a5bb0', '#b9d0e8'], fog: '#c9d2da', fogNear: 500, fogFar: 3000, peaks: 1.4, sun: 1.25,
    ground: 'dirt', grass: ['#a8967c', '#978670'], road: 'dirt', lane: null, rumble: ['#9a7c5c', '#8a6e50'],
    hills: 'dirt', near: ['rock', 'shrub', 'shrub', 'rock', 'flags', 'billboard'], far: ['rock', 'cliff', 'shrub', 'cliff'],
    density: 0.4, milestone: 'MUKTINATH', boards: MUSTANG_BOARDS,
  },
];

// ---------- utils ----------
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeIn = (a, b, p) => a + (b - a) * p * p;
const easeInOut = (a, b, p) => a + (b - a) * ((-Math.cos(p * Math.PI) / 2) + 0.5);
const mod = (a, m) => ((a % m) + m) % m;
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const money = n => 'Rs ' + Math.round(n).toLocaleString('en-US');
const ordinal = n => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
const fmtTime = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;

// ---------- save ----------
function loadSave() {
  const def = { cash: 0, bike: 0, unlocked: 0, best: {}, sound: true, music: true };
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && typeof s.cash === 'number') return Object.assign(def, s);
  } catch (e) { /* storage unavailable */ }
  return def;
}
const save = loadSave();
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } }

// ---------- renderer ----------
const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
const cvs = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: !isTouch, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouch ? 1.25 : 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = isTouch ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const MAX_ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(66, 1, 0.1, 6000);
const hud = document.getElementById('hud');
const hctx = hud.getContext('2d');
let W = 0, H = 0;
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  const r = Math.min(window.devicePixelRatio || 1, 2);
  W = hud.width = Math.round(w * r); H = hud.height = Math.round(h * r);
}
addEventListener('resize', resize);
resize();

const hemi = new THREE.HemisphereLight(0xdfefff, 0x4a4030, 0.9);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d8, 1.2);
sun.castShadow = true;
sun.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 200 });
sun.shadow.bias = -0.0006;
scene.add(sun, sun.target);

// ---------- procedural textures ----------
function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (opts.repeat !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = MAX_ANISO;
  return t;
}
const R0 = rng(1234);
function speckle(g, w, h, n, cols, minS, maxS, alpha) {
  for (let i = 0; i < n; i++) {
    g.globalAlpha = alpha * (0.4 + R0() * 0.6);
    g.fillStyle = cols[(R0() * cols.length) | 0];
    const s = minS + R0() * (maxS - minS);
    g.fillRect(R0() * w, R0() * h, s, s);
  }
  g.globalAlpha = 1;
}
function shade(hex, f) {
  const c = new THREE.Color(hex);
  if (f > 0) c.lerp(new THREE.Color(1, 1, 1), f); else c.lerp(new THREE.Color(0, 0, 0), -f);
  return '#' + c.getHexString();
}
const texCache = new Map();
function tex(key, make) { if (!texCache.has(key)) texCache.set(key, make()); return texCache.get(key); }

// Road: u across the width (rumble at both edges), v along 12 m.
function roadTexture(t) {
  return tex('road-' + t.id, () => canvasTex(512, 512, (g, w, h) => {
    const dirt = t.road === 'dirt';
    const base = dirt ? '#9c8162' : '#55575c';
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    speckle(g, w, h, 14000, dirt ? ['#8a7052', '#b09474', '#7a6248', '#c2a684'] : ['#4a4c50', '#62646a', '#3e4044', '#6e7076', '#58504a'], 1, 3, 0.55);
    for (let i = 0; i < 10; i++) {
      g.globalAlpha = 0.25; g.fillStyle = dirt ? '#7d6448' : '#3a3c40';
      g.beginPath(); g.ellipse(60 + R0() * (w - 120), R0() * h, 20 + R0() * 50, 10 + R0() * 40, R0() * 3, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 0.5; g.strokeStyle = dirt ? '#6d5640' : '#2c2d30'; g.lineWidth = 1.5;
    for (let i = 0; i < 14; i++) {
      g.beginPath(); let x = R0() * w, y = R0() * h; g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (R0() - 0.5) * 30; y += R0() * 18; g.lineTo(x, y); }
      g.stroke();
    }
    if (dirt) {
      g.globalAlpha = 0.25; g.fillStyle = '#6f5a42';
      for (const u of [0.3, 0.37, 0.63, 0.7]) g.fillRect(u * w, 0, w * 0.035, h);
    }
    g.globalAlpha = 1;
    const rw = w * 0.054;
    for (let i = 0; i < 10; i++) {
      g.fillStyle = t.rumble[i % 2];
      g.fillRect(0, i * h / 10, rw, h / 10); g.fillRect(w - rw, i * h / 10, rw, h / 10);
    }
    if (t.lane) {
      g.fillStyle = t.lane;
      g.fillStyle = t.edge || t.lane;
      g.fillRect(rw + 6, 0, 7, h); g.fillRect(w - rw - 13, 0, 7, h);
      g.fillStyle = t.lane;
      for (const u of [1 / 3, 2 / 3]) { const x = rw + (w - 2 * rw) * u; g.fillRect(x - 4, 0, 8, h * 0.3); }
    }
    // wear on paint and rumble
    speckle(g, w, h, 5000, [base, shade(base, -0.2)], 1, 3, 0.35);
  }));
}
function groundTexture(kind, cols) {
  return tex('ground-' + kind + cols.join(), () => canvasTex(512, 512, (g, w, h) => {
    if (kind === 'tea') {
      g.fillStyle = '#5b4630'; g.fillRect(0, 0, w, h);
      const rows = 8;
      for (let r = 0; r < rows; r++) {
        const y = (r + 0.5) * h / rows;
        for (let x = -10; x < w + 10; x += 6) {
          g.fillStyle = R0() < 0.5 ? '#2f6e2e' : '#3a7f35';
          g.beginPath(); g.ellipse(x, y + (R0() - 0.5) * 4, 10, 22, 0, 0, Math.PI * 2); g.fill();
        }
        for (let k = 0; k < 140; k++) { g.fillStyle = R0() < 0.5 ? '#78bf5c' : '#5aa046'; g.fillRect(R0() * w, y - 18 + R0() * 30, 3, 3); }
      }
    } else if (kind === 'dirt') {
      g.fillStyle = cols[0]; g.fillRect(0, 0, w, h);
      speckle(g, w, h, 16000, [cols[1], shade(cols[0], 0.15), shade(cols[0], -0.15), '#c9b08c'], 1, 4, 0.5);
      for (let i = 0; i < 90; i++) { g.fillStyle = R0() < 0.5 ? '#8a7a6a' : '#6f6254'; g.beginPath(); g.ellipse(R0() * w, R0() * h, 2 + R0() * 6, 2 + R0() * 4, R0() * 3, 0, Math.PI * 2); g.fill(); }
    } else if (kind === 'pave') {
      g.fillStyle = cols[0]; g.fillRect(0, 0, w, h);
      speckle(g, w, h, 15000, [cols[1], shade(cols[0], 0.12), shade(cols[0], -0.2), '#6d6a5c'], 1, 3, 0.55);
      g.strokeStyle = 'rgba(40,36,30,0.35)'; g.lineWidth = 2;
      for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(90,120,60,0.5)'; g.fillRect(R0() * w, R0() * h, 6 + R0() * 18, 3 + R0() * 6); }
    } else {
      g.fillStyle = cols[0]; g.fillRect(0, 0, w, h);
      const pal = [cols[1], shade(cols[0], 0.18), shade(cols[0], -0.18), shade(cols[1], 0.1)];
      g.lineWidth = 1.2; g.globalAlpha = 0.7;
      for (let i = 0; i < 9000; i++) {
        g.strokeStyle = pal[(R0() * 4) | 0];
        const x = R0() * w, y = R0() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R0() - 0.5) * 3, y - 3 - R0() * 6); g.stroke();
      }
      g.globalAlpha = 1;
      for (let i = 0; i < 60; i++) { g.fillStyle = ['#e8d34a', '#f2f2f2', '#c94a6a'][(R0() * 3) | 0]; g.fillRect(R0() * w, R0() * h, 2, 2); }
    }
  }));
}
const brickTex = () => tex('brick', () => canvasTex(256, 288, (g, w, h) => {
  g.fillStyle = '#9b4a32'; g.fillRect(0, 0, w, h);
  for (let y = 0, row = 0; y < h; y += 8, row++) {
    for (let x = (row % 2) * -8; x < w; x += 16) { g.fillStyle = shade('#a4472c', (R0() - 0.5) * 0.25); g.fillRect(x + 1, y + 1, 14, 6); }
  }
  for (let f = 0; f < 3; f++) {
    const y0 = f * 96;
    g.fillStyle = '#d8cfc0'; g.fillRect(0, y0 + 92, w, 4);
    for (const x of [28, 108, 188]) {
      if (f === 2 && x === 108) {
        g.fillStyle = '#6c7a86'; g.fillRect(x - 14, y0 + 30, 68, 62);
        g.fillStyle = '#56626c'; for (let yy = y0 + 32; yy < y0 + 92; yy += 5) g.fillRect(x - 14, yy, 68, 1.5);
        continue;
      }
      g.fillStyle = '#3a2214'; g.fillRect(x - 4, y0 + 20, 48, 62);
      g.fillStyle = '#5c3a22'; g.fillRect(x, y0 + 24, 40, 54);
      g.fillStyle = '#1b232c'; g.fillRect(x + 5, y0 + 30, 13, 42); g.fillRect(x + 22, y0 + 30, 13, 42);
      g.fillStyle = '#7a5232'; for (let k = 0; k < 6; k++) g.fillRect(x - 4 + k * 9, y0 + 14, 5, 6);
    }
  }
}));
const stoneTex = () => tex('stone', () => canvasTex(256, 64, (g, w, h) => {
  g.fillStyle = '#857b6e'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) { g.fillStyle = shade('#8c8375', (R0() - 0.5) * 0.4); g.fillRect(R0() * w, R0() * h, 10 + R0() * 22, 6 + R0() * 10); }
  for (let x = 10; x < w; x += 26) { g.fillStyle = '#d7cdb9'; g.fillRect(x, 20, 18, 14); g.fillStyle = '#6a5f52'; g.font = 'bold 10px serif'; g.fillText('om', x + 2, 31); }
}));
const waterTex = () => tex('water', () => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#3f8c93'; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 3000, ['#4c9ca2', '#357c84', '#5aa9ad'], 2, 6, 0.6);
  g.strokeStyle = 'rgba(235,250,250,0.55)'; g.lineWidth = 1.5;
  for (let i = 0; i < 90; i++) { const x = R0() * w, y = R0() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 6, y - 3, x + 14, y); g.stroke(); }
}));
function textTex(key, text, opts) {
  return tex('txt-' + key + text, () => canvasTex(opts.w || 256, opts.h || 128, (g, w, h) => {
    g.fillStyle = opts.bg; g.fillRect(0, 0, w, h);
    if (opts.border) { g.strokeStyle = opts.border; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); }
    if (opts.top) { g.fillStyle = opts.top; g.fillRect(0, 0, w, h * 0.45); }
    g.fillStyle = opts.fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = opts.size || 56; g.font = `900 ${size}px Arial, sans-serif`;
    while (g.measureText(text).width > w * 0.88 && size > 10) { size -= 2; g.font = `900 ${size}px Arial, sans-serif`; }
    g.fillText(text, w / 2, opts.ty ? h * opts.ty : h / 2);
    if (opts.sub) { g.font = `900 ${opts.subSize || 30}px Arial, sans-serif`; g.fillText(opts.sub, w / 2, h * 0.72); }
  }, { repeat: false }));
}
const chevTex = dir => tex('chev' + dir, () => canvasTex(256, 128, (g, w, h) => {
  g.fillStyle = '#f6c623'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#222'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
  g.fillStyle = '#151515';
  for (const x of [56, 128, 200]) {
    const s = dir;
    g.beginPath();
    g.moveTo(x - 22 * s, 22); g.lineTo(x + 14 * s, 64); g.lineTo(x - 22 * s, 106); g.lineTo(x - 6 * s, 106); g.lineTo(x + 30 * s, 64); g.lineTo(x - 6 * s, 22);
    g.fill();
  }
}, { repeat: false }));
const truckRearTex = col => tex('truck' + col, () => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = col; g.fillRect(0, 0, w, h);
  g.fillStyle = '#f4e7c5'; g.fillRect(14, 14, w - 28, h - 28);
  for (let i = 0; i < 16; i++) { g.fillStyle = FLAG_COLS[i % 5]; g.beginPath(); g.moveTo(14 + i * 14.25, 14); g.lineTo(21 + i * 14.25, 30); g.lineTo(28 + i * 14.25, 14); g.fill(); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 44px Arial'; g.fillStyle = '#b3261e'; g.fillText('HORN', w / 2, 88);
  g.fillStyle = '#1f5fd1'; g.fillText('PLEASE', w / 2, 138);
  g.font = '900 17px Arial'; g.fillStyle = '#1f9d4c'; g.fillText('USE DIPPER AT NIGHT', w / 2, 186);
  g.fillStyle = '#e74c3c'; g.beginPath(); g.arc(50, 215, 12, 0, 7); g.fill(); g.beginPath(); g.arc(w - 50, 215, 12, 0, 7); g.fill();
  speckle(g, w, h, 1500, ['#5a4a3a'], 1, 3, 0.25);
}, { repeat: false }));
const busSideTex = col => tex('bus' + col, () => canvasTex(512, 128, (g, w, h) => {
  g.fillStyle = col; g.fillRect(0, 0, w, h);
  g.fillStyle = '#f2f2f2'; g.fillRect(0, 76, w, 8);
  for (let x = 16; x < w - 20; x += 50) { g.fillStyle = '#1e2a35'; g.fillRect(x, 16, 42, 50); g.fillStyle = 'rgba(160,200,230,0.3)'; g.fillRect(x + 3, 18, 12, 46); }
  speckle(g, w, h, 1200, ['#3a3026'], 1, 3, 0.3);
}, { repeat: false }));
const checkerTex = () => tex('checker', () => canvasTex(512, 64, (g, w, h) => {
  g.fillStyle = '#c0392b'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 16) for (let y = 40; y < h; y += 12) { g.fillStyle = ((x / 16 + y / 12) | 0) % 2 ? '#111' : '#fff'; g.fillRect(x, y, 16, 12); }
  g.fillStyle = '#fff'; g.font = '900 30px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('START  /  FINISH', w / 2, 21);
}, { repeat: false }));

// ---------- materials and shared geometry ----------
const matCache = new Map();
function lam(color, opts = {}) {
  const key = color + JSON.stringify(opts, (k, v) => (v && v.isTexture ? v.uuid : v));
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshLambertMaterial(Object.assign({ color }, opts)));
  return matCache.get(key);
}
const G = {
  box: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
  boxC: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 10).translate(0, 0.5, 0),
  cone: new THREE.ConeGeometry(0.5, 1, 9).translate(0, 0.5, 0),
  roof: new THREE.ConeGeometry(0.7071, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0),
  sph: new THREE.IcosahedronGeometry(0.5, 1),
  sph0: new THREE.IcosahedronGeometry(0.5, 0),
  rock: new THREE.DodecahedronGeometry(0.5, 0),
  plane: new THREE.PlaneGeometry(1, 1),
  wheel: new THREE.CylinderGeometry(0.33, 0.33, 0.14, 14).rotateZ(Math.PI / 2),
  tyre: new THREE.TorusGeometry(0.27, 0.075, 8, 18).rotateY(Math.PI / 2),
};
const SHARED_GEOS = new Set([...Object.values(G), ...Object.values(ILAM_GEO), ...RHINO_GEOS(), ...DEER_GEOS(), ...Object.values(POKHARA_GEO)]);

class Batch {
  constructor(geo, mat, shadow = true) { this.geo = geo; this.mat = mat; this.m = []; this.c = []; this.shadow = shadow; }
  add(m, col) { this.m.push(m.clone()); this.c.push(col || null); }
  build(group, list) {
    if (!this.m.length) return;
    const im = new THREE.InstancedMesh(this.geo, this.mat, this.m.length);
    const anyCol = this.c.some(Boolean), white = new THREE.Color(1, 1, 1);
    this.m.forEach((m, i) => { im.setMatrixAt(i, m); if (anyCol) im.setColorAt(i, this.c[i] || white); });
    im.castShadow = this.shadow; im.receiveShadow = true;
    im.computeBoundingSphere();
    group.add(im);
    if (list) list.push(im);
  }
}
const CHUNK = 200;
let chunks = [];
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _m = new THREE.Matrix4();
// base point, yaw, local offset, scale, extra rotation
function M(b, ry, lx, ly, lz, sx, sy, sz, rx = 0, rz = 0, ry2 = 0) {
  const c = Math.cos(ry), s = Math.sin(ry);
  _v.set(b.x + lx * c + lz * s, b.y + ly, b.z - lx * s + lz * c);
  _e.set(rx, ry + ry2, rz, 'YXZ'); _q.setFromEuler(_e); _s.set(sx, sy, sz);
  return _m.compose(_v, _q, _s);
}

// ---------- track ----------
let segs = [], N = 0, L = 0, T = TRACKS[0], startD = 0, finishD = 0;
let cx, cy, cz, hd, minY = 0, maxY = 0, groundY = 0;
// the street beside the road: the same as the road, except where the Ring Road dips under Kalanki or climbs over Gwarko
let cyS, ringGrade = null;
let world = null, sky = null, mountains = null, water = null;
const lastY = () => (segs.length ? segs[segs.length - 1].y2 : 0);
function addSeg(curve, y) { const n = segs.length; segs.push({ i: n, curve, y1: lastY(), y2: y, sprites: [] }); }
function addRoad(enter, hold, leave, curve, dy) {
  const sy = lastY(), ey = sy + dy * SEG, tot = enter + hold + leave;
  for (let i = 0; i < enter; i++) addSeg(easeIn(0, curve, i / enter), easeInOut(sy, ey, i / tot));
  for (let i = 0; i < hold; i++) addSeg(curve, easeInOut(sy, ey, (enter + i) / tot));
  for (let i = 0; i < leave; i++) addSeg(easeInOut(curve, 0, i / leave), easeInOut(sy, ey, (enter + hold + i) / tot));
}
const segAt = d => segs[clamp(Math.floor(d / SEG), 0, N - 1)];
function wrapDz(a, b) { let d = mod(a - b, L); if (d > L / 2) d -= L; return d; }
const _tp = { x: 0, y: 0, z: 0, h: 0 }, _cl = { x: 0, y: 0, z: 0, h: 0 };
const RW_M = 1.12 * 7;   // the Ring Road's half width, metres
// game coords (d along road, x across) -> world metres
function trackPos(d, x, out = _tp) {
  const s = clamp(d / SEG, 0, N - 0.001), i = Math.floor(s), f = s - i;
  const h = lerp(hd[i], hd[i + 1], f);
  const px = lerp(cx[i], cx[i + 1], f), pz = lerp(cz[i], cz[i + 1], f);
  out.x = px + Math.cos(h) * x * MX; out.z = pz + Math.sin(h) * x * MX;
  out.y = lerp(cy[i], cy[i + 1], f); out.h = h;
  // the Ring Road: left of the wall at Kalanki and Gwarko is the street (and the Gwarko service road)
  if (ring && x < -1.16) out.y = lerp(cyS[i], cyS[i + 1], f);
  return out;
}

// Height of the ground at road segment i, `off` road half-widths from the
// centre line. Matches the terrain strips in buildWorld: a flat shoulder at
// road height, then an embankment down to the valley floor (or the river bank).
const ROAD_W = 1.12 * MX;
// Ground height under any point: road, shoulder or embankment, blended along the road.
function groundUnder(d, x) {
  const s = clamp(d / SEG, 0, N - 1.001), i = Math.floor(s);
  return lerp(groundAt(i, x), groundAt(i + 1, x), s - i);
}
// the far edge of what rides with the road: the other carriageway on the widened Ring Road
const IN1W = ROAD_W + 2.6 + 11.2;
function groundAt(i, off) {
  const ic = clamp(i, 0, N), w = Math.abs(off) * MX;
  if (w <= (ring && off > 0 && ic < ring.divEnd ? IN1W : ROAD_W)) return cy[ic];
  const y = cyS[ic];
  if (dip && dip[ic] > 0) return lerp(groundNat(ic, y, w, off), riverBed, dip[ic]);
  return groundNat(ic, y, w, off);
}
function groundNat(i, y, w, off) {
  // Pokhara: a paved promenade at road level, then the stone wall down into Phewa Lake
  if (T.lake && off < 0) return w <= ROAD_W + 7 ? y : lerp(y, lakeY - 1.2, Math.min(1, (w - ROAD_W - 7) / 4));
  if (T.river && off < 0) return y - 5 * Math.min(1, (w - ROAD_W) / 9);
  if (mu) return profileAt(mustangProfile(mu, i, Math.sign(off), y, muBed[i]), w);
  const fl = T.ring ? 60 : 26, sl = T.ring ? 70 : 64;
  if (w <= ROAD_W + fl) return y;
  return y + (groundY - y) * Math.min(1, (w - ROAD_W - fl) / sl);
}
// Height of the terrain surface actually drawn at world (x, z), near ring iHint.
// On the inside of tight bends the embankment strips fold over each other, and
// groundAt's straight-out model can sit metres above the real slope there.
// This walks the strip triangles and returns the highest one under the point.
let stripPts = [];
function surfaceAt(x, z, iHint) {
  let best = -Infinity;
  const j0 = Math.max(0, iHint - 90), j1 = Math.min(N - 1, iHint + 90), reach = (ROAD_W + 100) ** 2;
  for (const { p, K } of stripPts) {
    for (let j = j0; j <= j1; j++) {
      const dx = cx[j] - x, dz = cz[j] - z;
      if (dx * dx + dz * dz > reach) continue;
      for (let k = 0; k < K - 1; k++) {
        const a = (j * K + k) * 3, b = a + 3, c = a + K * 3, d = c + 3;
        for (const [u, v, w] of [[a, b, c], [b, d, c]]) {
          const x1 = p[u], z1 = p[u + 2], x2 = p[v], z2 = p[v + 2], x3 = p[w], z3 = p[w + 2];
          const den = (z2 - z3) * (x1 - x3) + (x3 - x2) * (z1 - z3);
          if (Math.abs(den) < 1e-9) continue;
          const l1 = ((z2 - z3) * (x - x3) + (x3 - x2) * (z - z3)) / den, l2 = ((z3 - z1) * (x - x3) + (x1 - x3) * (z - z3)) / den, l3 = 1 - l1 - l2;
          if (l1 < -1e-4 || l2 < -1e-4 || l3 < -1e-4) continue;
          const y = l1 * p[u + 1] + l2 * p[v + 1] + l3 * p[w + 1];
          if (y > best) best = y;
        }
      }
    }
  }
  return best === -Infinity ? groundY : Math.max(best, groundY);
}
// Footprint of each kind of roadside object in metres: [along the road, across].
// The ground under a big object is not level, so a single height at its
// centre leaves corners hanging over the slope.
const FOOT = { tea: [7.5, 8.5], pine: [3, 3], sal: [6, 6], rhodo: [3, 3], banana: [2, 2], flags: [15, 1], chorten: [3.8, 3.8], pagoda: [9.5, 9.5], house: [8.9, 7.4], rock: [3, 3], cliff: [20, 16], mani: [11, 1.6], billboard: [7, 1.2] };
const BUILT = new Set(['house', 'pagoda', 'chorten']);   // these carry stone foundations
// Height to stand a roadside object on. Natural things settle to the lowest
// ground under them; buildings sit on the highest point and their foundations
// fill in below.
const _sb = { x: 0, y: 0, z: 0, h: 0 };
function sceneryBase(i, s) {
  const fp = FOOT[s.type];
  if (!fp) return groundAt(i, s.off);
  const da = Math.max(1, Math.round(fp[0] / 2 / SEGM)), dw = fp[1] / 2 / MX;
  let lo = Infinity, hi = -Infinity;
  for (const a of [-da, 0, da]) for (const b of [-dw, 0, dw]) {
    const g = (T.ilam || T.terai) && Math.abs(s.off + b) * MX > ROAD_W + 25 ? (trackPos((i + a) * SEG, s.off + b, _sb), surfaceAt(_sb.x, _sb.z, i + a)) : groundAt(i + a, s.off + b);
    if (g < lo) lo = g;
    if (g > hi) hi = g;
  }
  // on tight bends the real slope can fall further than these samples show, so
  // natural things sink a little deeper the steeper their patch of ground is
  return BUILT.has(s.type) ? hi : lo - (hi - lo) * 0.35 - (s.type === 'cliff' ? 3 : 0);
}
// Nose-up angle of the road at d, for tilting vehicles to match the slope.
const _p1 = { x: 0, y: 0, z: 0, h: 0 }, _p2 = { x: 0, y: 0, z: 0, h: 0 };
function roadPitch(d) {
  const a = trackPos(d - 250, 0, _p1).y, b = trackPos(d + 250, 0, _p2).y;
  return Math.atan2(b - a, 500 * MZ);
}

const SPR = {
  tea: { col: 0, min: 1.45, len: 8 }, pine: { col: 0.07, min: 1.4, len: 6 }, sal: { col: 0.09, min: 1.5, len: 9 },
  rhodo: { col: 0, min: 1.35, len: 5 }, banana: { col: 0.04, min: 1.35, len: 4 }, flags: { col: 0, min: 1.3, len: 15 },
  chorten: { col: 0.25, min: 1.55, len: 7 }, pagoda: { col: 0.7, min: 2.0, len: 13 }, house: { col: 0.55, min: 1.75, len: 9.5 },
  pole: { col: 0.04, min: 1.25, len: 28 }, rock: { col: 0.25, min: 1.4, len: 6 }, cliff: { col: 1.6, min: 3.4, len: 32 },
  mani: { col: 0.12, min: 1.35, len: 12 }, billboard: { col: 0, min: 1.8, len: 14 },
  chev: { col: 0.02 }, milestone: { col: 0.04 }, banner: { col: 0 },
  ...ILAM_SPR,
  ...TERAI_SPR,
  ...POKHARA_SPR,
  ...RING_SPR,
  ...MUSTANG_SPR,
};
// Length along the road that a rider crashes into, for things longer than a segment or two
const HIT_LEN = { ...RING_HIT, ...MUSTANG_HIT, lhotel: 9.4, chautari: 5, bcity: 9.4, airport: 44, tharu: 8, house: 8.5, ilamhouse: 8, pagoda: 9.5, parkgate: 11, rhinochowk: 9, afence: 12, dhaba: 6, cliff: 20, mani: 11 };
// Footprints that keep the Ilam tea rows clear of whatever stands beside the road.
const HEDGE_FOOT = { ...FOOT, ...ILAM_FOOT, billboard: [9, 2], flags: [15, 2], milestone: [1, 1], chev: [1, 1] };
let ilamBazaar = null, ilamHills = [];
// Chitwan: the river under the Narayani bridge. dip[i] lowers the ground beside
// the road towards the river bed (1 on the bridge, easing off at the banks).
let terai = null, dip = null, riverBed = 0, waterY = 0, rhinos = [], deer = [], riverFlow = null, riverAt = null;
// Pokhara: the lake surface, the terrain height under any world point, and what moves on and over the lake
let lakeY = 0, terrainH = null, pokhara = null, lakeLife = null;
// Kathmandu: where the junctions, bridges and landmarks of the Ring Road fall, and the planes over the airport
let ring = null, ringLife = null;
// Mustang: the river side terrace and gravel bed, the airport, and the planes
let mu = null, muBed = null, muLife = null;

function buildTrack(t) {
  segs = [];
  const R = rng(t.seed);
  const marks = [];
  let heading = 0;
  addRoad(10, 60, 10, 0, 0);
  while (segs.length < t.segs) {
    const k = R();
    const h = (R() * 2 - 1) * t.hill;
    let sign = R() < 0.5 ? -1 : 1;
    if (heading > 0.8) sign = -1; else if (heading < -0.8) sign = 1;   // keep the road from looping back over itself
    const c = sign * (1 + R() * (t.curve - 1));
    const e = 15 + (R() * 25 | 0), ho = 20 + (R() * 60 | 0), l = 15 + (R() * 25 | 0);
    const n0 = segs.length;
    if (k < t.straight) addRoad(10, 20 + (R() * 60 | 0), 10, 0, h);
    else if (k < 0.82) { marks.push({ i: segs.length, dir: Math.sign(c) }); addRoad(e, ho, l, c, h); }
    else {
      marks.push({ i: segs.length, dir: Math.sign(c) }); addRoad(e, ho * 0.6 | 0, l, c, h * 0.5);
      marks.push({ i: segs.length, dir: -Math.sign(c) }); addRoad(e, ho * 0.6 | 0, l, -c, -h * 0.5);
    }
    for (let i = n0; i < segs.length; i++) heading += segs[i].curve * KH;
  }
  addRoad(30, 120, 30, 0, 0);
  N = segs.length; L = N * SEG;
  startD = SEG * 14;
  finishD = (N - 120) * SEG;
  // Kathmandu: the bends that matter, and the long climbs and falls of the lap
  if (t.ring) {
    for (const [a, b, c] of ringCurves(N)) for (let i = a; i <= b; i++) segs[i].curve = c * Math.sin(Math.PI * (i - a + 0.5) / (b - a + 1));
    const sl = ringSlopes(N);
    for (let i = 0; i < N; i++) { segs[i].y1 += sl[i] / MY; segs[i].y2 += sl[i + 1] / MY; }
  }
  // Mustang: past Kagbeni the road climbs the dry valley towards Muktinath
  if (t.mustang) {
    const c0 = Math.floor(N * MU_F.climb);
    const rise = i => { const k = Math.max(0, i - c0) * SEGM; return k < 120 ? k * k / 240 * 0.075 : (k - 60) * 0.075; };
    for (let i = 0; i < N; i++) { segs[i].y1 += (rise(i) + kagRise(N, i)) / MY; segs[i].y2 += (rise(i + 1) + kagRise(N, i + 1)) / MY; }
  }
  // Ilam: the bend in front of the Kanyam viewpoint
  if (t.ilam) {
    segs.kanyamI = ilamKanyamAt(segs, N);
    for (const [a, b, c] of ilamCurves(segs.kanyamI)) for (let i = a; i <= b; i++) segs[i].curve = c * Math.sin(Math.PI * (i - a + 0.5) / (b - a + 1));
  }
  // the Narayani bridge, and the Ring Road's bridges and airport fence, run dead
  // straight and evenly graded, with a run-up at each end
  const straights = t.ring ? ringStraights(N) : t.mustang ? [[18, 690], [Math.floor(N * MU_F.bridge) - 60, Math.floor(N * MU_F.bridge) + 60], [Math.floor(finishD / SEG) - 520, N - 1], [Math.floor(N * MU_F.kag) - 200, Math.floor(N * MU_F.kag) + 140]] : [];
  if (t.terai) {
    const bc = Math.floor(finishD / SEG) - TERAI_BRIDGE.back;
    straights.push([bc - TERAI_BRIDGE.half - 30, bc + TERAI_BRIDGE.half + 30]);
  }
  for (const [a, b] of straights) {
    const ya = segs[a].y1, yb = segs[b].y2, n = b - a + 1;
    for (let i = a; i <= b; i++) {
      segs[i].curve = 0;
      segs[i].y1 = ya + (yb - ya) * (i - a) / n;
      segs[i].y2 = ya + (yb - ya) * (i - a + 1) / n;
    }
  }

  // and then the underpass and the flyover, which part the road from the street beside it
  ringGrade = t.ring ? ringGrades(N).g : null;
  if (ringGrade) for (let i = 0; i < N; i++) { segs[i].y1 += ringGrade[i] / MY; segs[i].y2 += ringGrade[i + 1] / MY; }
  cx = new Float32Array(N + 1); cy = new Float32Array(N + 1); cz = new Float32Array(N + 1); hd = new Float32Array(N + 1);
  cyS = new Float32Array(N + 1);
  minY = Infinity; maxY = -Infinity;
  for (let i = 0; i <= N; i++) {
    if (i > 0) {
      const h = hd[i - 1];
      cx[i] = cx[i - 1] + Math.sin(h) * SEGM; cz[i] = cz[i - 1] - Math.cos(h) * SEGM;
      hd[i] = h + segs[i - 1].curve * KH;
    }
    cy[i] = (i < N ? segs[i].y1 : segs[N - 1].y2) * MY;
    cyS[i] = cy[i] - (ringGrade ? ringGrade[i] : 0);
    minY = Math.min(minY, cyS[i]); maxY = Math.max(maxY, cyS[i]);
  }
  groundY = minY - (t.lake ? 0.6 : t.river ? 9 : 4);
  // Mustang: the gravel bed of the Kali Gandaki, a few metres under the road, smoothed along the valley
  muBed = null;
  if (t.mustang) {
    muBed = new Float32Array(N + 1);
    const pre = new Float64Array(N + 2);
    // the riverbed does not climb onto the Kagbeni terrace with the road
    for (let i = 0; i <= N; i++) pre[i + 1] = pre[i] + cy[i] - kagRise(N, i);
    for (let i = 0; i <= N; i++) {
      const a = Math.max(0, i - 160), b = Math.min(N, i + 160);
      muBed[i] = (pre[b + 1] - pre[a]) / (b - a + 1) - 4.5;
    }
    // beyond Kagbeni the river carries on north at its own level while the road climbs away
    // and at the Jomsom bridge the river has cut deeper, so the girders clear the water
    const ke = Math.floor(N * (MU_F.kag + 0.03)), bi = Math.floor(N * MU_F.bridge);
    for (let i = 0; i <= N; i++) {
      if (i > ke) muBed[i] = muBed[ke] - (i - ke) * 0.004;
      const u = Math.max(0, 1 - Math.abs(i - bi) / 160);
      muBed[i] -= 4.5 * u * u * (3 - 2 * u);
      muBed[i] = Math.min(muBed[i], cy[i] - 3.2);
      groundY = Math.min(groundY, muBed[i] - 1);
    }
  }
  // the valley floor stays under the bottom of the Kalanki cutting, or it covers the road there
  if (t.ring) for (let i = 0; i <= N; i++) groundY = Math.min(groundY, cy[i] - 1.5);
  // Phewa sits just below the Lakeside promenade: a few steps down to the boats
  lakeY = t.lake ? minY - 1.3 : groundY - 0.9;

  for (const side of [-1, 1]) {
    if (t.river && side < 0) continue;
    for (const layer of ['near', 'far']) {
      let free = 30;
      const list = t[layer];
      for (let i = 24; i < N - 2; i++) {
        const m = i * SEGM;
        if (m < free || R() > t.density) continue;
        const type = list[(R() * list.length) | 0], def = SPR[type];
        const off = side * (layer === 'near' ? def.min + R() * 0.6 : def.min + 1.2 + R() * 4.5);
        const s = { type, off, r: R() };
        if (type === 'billboard') s.txt = t.boards[(R() * t.boards.length) | 0];
        segs[i].sprites.push(s);
        free = m + def.len * (1 + R() * 0.6);
      }
    }
  }
  for (const mk of marks) for (const k of [-12, 4]) {
    const i = mk.i + k;
    if (i > 20 && i < N) segs[i].sprites.push({ type: 'chev', off: (t.river ? 1 : -mk.dir) * 1.22, dir: mk.dir });
  }
  for (let i = 60, km = Math.round(N * SEGM / 1000) + 3; i < N; i += 420, km--) {
    segs[i].sprites.push({ type: 'milestone', off: t.river ? 1.2 : -1.2, txt: t.milestone, km: Math.max(1, km) });
  }
  for (const i of [16, Math.floor(finishD / SEG)]) {
    segs[i].sprites = segs[i].sprites.filter(s => Math.abs(s.off) > 2);
    segs[i].sprites.push({ type: 'banner', off: 0 });
  }
  ilamBazaar = t.ilam ? placeIlamLandmarks(segs, N, Math.floor(finishD / SEG), R) : null;
  terai = t.terai ? placeTeraiLandmarks(segs, N, Math.floor(finishD / SEG), R) : null;
  pokhara = t.lake ? placePokharaLandmarks(segs, N, Math.floor(finishD / SEG), R) : null;
  ring = t.ring ? placeRingLandmarks(segs, N, Math.floor(finishD / SEG), R, trackPos) : null;
  mu = t.mustang ? placeMustangLandmarks(segs, N, Math.floor(finishD / SEG), R) : null;
  // what a rider can hit off the road, per segment: buildings block their whole frontage
  for (const sg of segs) sg.hit = [];
  for (const sg of segs) for (const s of sg.sprites) {
    if (!(SPR[s.type] && SPR[s.type].col > 0)) continue;
    const h = Math.max(1, Math.round((HIT_LEN[s.type] || 0) / 2 / SEGM));
    for (let j = Math.max(0, sg.i - h); j <= Math.min(N - 1, sg.i + h); j++) segs[j].hit.push(s);
  }
  dip = null;
  const spans = terai ? [terai.bridge] : ring ? ring.bridges.map(b => [b.b0, b.b1]) : [];
  if (spans.length) {
    dip = new Float32Array(N + 1);
    for (let i = 0; i <= N; i++) {
      let v = 0;
      for (const [b0, b1] of spans) v = Math.max(v, i >= b0 && i <= b1 ? 1 : clamp(1 - Math.min(Math.abs(i - b0), Math.abs(i - b1)) / 14, 0, 1) * 0.999);
      dip[i] = v;
    }
    riverBed = groundY - 1.4; waterY = groundY + 0.3;
  }
  buildWorld(t);
  const old = oldRoots; oldRoots = null;
  if (old) freeUnused(old);
}

// Each build makes fresh canvas and cloned textures, lam() caches a material
// per texture, and the bikes and crossings are rebuilt every race, so without
// this every race start would keep the last race's geometry, textures and
// materials alive for good. Once the new scene is up, whatever the old groups
// used that the scene no longer does is freed. three.js re-uploads a disposed
// texture, material or geometry if it is used again, so freeing a shared one
// only costs a re-upload.
let oldRoots = null;
const TEX_KEYS = ['map', 'alphaMap', 'emissiveMap', 'normalMap', 'bumpMap', 'aoMap'];
function freeUnused(roots) {
  const mats = new Set(), geos = new Set(), skels = new Set();
  for (const r of roots) if (r) r.traverse(o => {
    if (o.geometry) geos.add(o.geometry);
    if (o.skeleton) skels.add(o.skeleton);              // riders' bone textures
    if (o.material) for (const m of [].concat(o.material)) mats.add(m);
  });
  const usedM = new Set(), usedG = new Set(), usedT = new Set(), usedS = new Set();
  scene.traverse(o => {
    if (o.geometry) usedG.add(o.geometry);
    if (o.skeleton) usedS.add(o.skeleton);
    if (o.material) for (const m of [].concat(o.material)) usedM.add(m);
  });
  for (const m of usedM) for (const k of TEX_KEYS) if (m[k]) usedT.add(m[k]);
  for (const g of geos) if (!usedG.has(g) && !SHARED_GEOS.has(g)) g.dispose();
  for (const k of skels) if (!usedS.has(k)) k.dispose();
  const cached = new Map();
  for (const [k, m] of matCache) cached.set(m, k);
  for (const m of mats) {
    if (usedM.has(m)) continue;
    const stale = TEX_KEYS.map(k => m[k]).filter(x => x && !usedT.has(x));
    if (cached.has(m) && !stale.length) continue;     // a shared cached colour material: keep it
    if (cached.has(m)) matCache.delete(cached.get(m));
    for (const x of stale) x.dispose();
    m.dispose();
  }
}

function disposeGroup(g) {
  g.traverse(o => { if (o.geometry && !SHARED_GEOS.has(o.geometry)) o.geometry.dispose(); });
  scene.remove(g);
}
function ribbon(points, uvs, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function buildWorld(t) {
  if (world) oldRoots = [world, sky, mountains];
  if (world) disposeGroup(world);
  world = new THREE.Group();
  scene.add(world);
  scene.fog = new THREE.Fog(t.fog, t.fogNear, t.fogFar);
  scene.background = new THREE.Color(t.fog);
  hemi.color.set(t.sky[1]); hemi.groundColor.set(t.grass[1]); hemi.intensity = 0.75;
  sun.intensity = 1.3 * t.sun;

  // road ribbon
  const RW = 1.12 * MX;
  {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const h = hd[i], c = Math.cos(h), s = Math.sin(h), y = cy[i] + 0.03;
      pos.push(cx[i] - c * RW, y, cz[i] - s * RW, cx[i] + c * RW, y, cz[i] + s * RW);
      uv.push(0, i * SEGM / 12, 1, i * SEGM / 12);
      if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const road = new THREE.Mesh(ribbon(pos, uv, idx), lam('#ffffff', { map: roadTexture(t) }));
    road.receiveShadow = true;
    world.add(road);
  }

  // side terrain strips: flat shoulder then embankment down to the valley floor
  const gtex = groundTexture(t.ground, t.grass);
  const gmat = lam('#ffffff', { map: gtex });
  stripPts = [];
  // Mustang: the wide slopes turn from the road's own crosswise direction to the
  // smoothed valley's as they reach out, so they never fold over on a bend
  const vn = mu ? valleyNormals(N, cx, cz) : null;
  for (const side of [-1, 1]) {
    const river = t.river && side < 0, shore = t.lake && side < 0;
    const cols = shore ? [[RW, 0], [RW + 7, 0], [RW + 11, 'L']] : river ? [[RW, 0], [RW + 9, -5]] : t.ring ? [[RW, 0], [RW + 60, 0], [RW + 130, null]] : [[RW, 0], [RW + 26, 0], [RW + 90, null]];
    const K = mu ? 5 : cols.length, p = [], u = [], ix = [];
    for (let i = 0; i <= N; i++) {
      const h = hd[i], c = Math.cos(h), s = Math.sin(h);
      for (const [w0, dy] of mu ? mustangProfile(mu, i, side, 0, muBed[i] - cy[i]) : cols) {
        // the Ring Road: beside the cutting and the flyover the ground keeps to the street, outside the far carriageway
        const w = t.ring && side > 0 && w0 === RW && i < ring.divEnd && Math.abs(ringGrade[i]) > 0.02 ? IN1W : w0;
        let x = cx[i] + c * w * side, z = cz[i] + s * w * side;
        if (vn && w > RW + 8) {
          const t = Math.min(1, (w - RW - 8) / 50);
          let dx = c + (-vn.lx[i] - c) * t, dz = s + (-vn.lz[i] - s) * t;
          const l = Math.hypot(dx, dz) || 1;
          const w0 = RW + 8;
          x = cx[i] + c * w0 * side + dx / l * (w - w0) * side; z = cz[i] + s * w0 * side + dz / l * (w - w0) * side;
        }
        let gy = dy === null ? groundY : dy === 'L' ? lakeY - 1.2 : (t.ring ? cyS[i] : cy[i]) + dy;
        // under the bridge the banks fall to the river bed; the road edge drops only on the bridge itself
        if (dip && dip[i] > 0 && (w > RW || dip[i] >= 1)) gy = lerp(gy, riverBed, dip[i]);
        p.push(x, gy, z);
        if (t.ilam) u.push((w - RW - 2.6) / 2.7 + 0.5, i * SEGM / 9); else if (shore) u.push(x / 2.4, z / 2.4); else u.push(x / 9, z / 9);
      }
      if (i < N) for (let k = 0; k < K - 1; k++) {
        const a = i * K + k, b = a + K;
        if (side > 0) ix.push(a, a + 1, b, a + 1, b + 1, b); else ix.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    stripPts.push({ p, K });
    const m = new THREE.Mesh(ribbon(p, u, ix), shore ? lam('#c9c2b4', { map: stoneTex() }) : river ? lam('#ffffff', { map: groundTexture('dirt', ['#8f7f68', '#7c6d58']) })
      : t.ilam ? lam('#ffffff', { map: tex('tearows', () => canvasTex(128, 256, (g, w, h) => teaRowsDraw(g, w, h, R0))) }) : gmat);
    m.receiveShadow = true;
    world.add(m);
  }
  water = null;
  if (t.river && !t.lake) {
    const p = [], u = [], ix = [];
    for (let i = 0; i <= N; i++) {
      const h = hd[i], c = Math.cos(h), s = Math.sin(h);
      for (const w of [RW + 6, RW + 110]) { const x = cx[i] - c * w, z = cz[i] - s * w; p.push(x, cy[i] - 3.2, z); u.push(x / 14, z / 14); }
      if (i < N) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    water = new THREE.Mesh(ribbon(p, u, ix), new THREE.MeshPhongMaterial({ color: 0xffffff, map: waterTex(), shininess: 90, specular: 0x88aabb }));
    water.receiveShadow = true;
    world.add(water);
  }
  // The Narayani: a broad river running across the flat Terai under the bridge,
  // straight where it passes the road, then winding away into the haze, with
  // wide pale gravel and sand banks either side of the water. The texture drifts
  // downstream.
  riverFlow = null; riverAt = null;
  if (terai) {
    const [b0, b1] = terai.bridge, mi = (b0 + b1) >> 1, h = hd[mi], c = Math.cos(h), s = Math.sin(h);
    const fx = Math.sin(h), fz = -Math.cos(h);                    // along the road
    const span = (b1 - b0) / 2 * SEGM;                            // half the bridge, metres
    const ease = w => { const k = clamp((Math.abs(w) - 250) / 600, 0, 1); return k * k * (3 - 2 * k); };
    const mid = w => ease(w) * (190 * Math.sin(w / 560 + 0.7) + 60 * Math.sin(w / 210));   // channel centre, along the road
    const wet = w => (span - 50) * (1 + ease(w) * 0.12 * Math.sin(w / 330));               // half width of the water
    const dry = w => wet(w) + 42 + 14 * Math.sin(w / 190 + 1);                            // half width out to the banks
    riverAt = (x, z) => { const dx = x - cx[mi], dz = z - cz[mi], w = dx * c + dz * s, a = dx * fx + dz * fz; return { off: Math.abs(a - mid(w)), dry: dry(w) }; };
    const band = (half, y, mat, uw) => {
      const pts = [], uv = [], ix = [];
      let k = 0;
      for (let w = -2800; w <= 2800; w += 25, k++) {
        const m = mid(w), hw = half(w);
        for (const sd of [-1, 1]) {
          const a = m + sd * hw;
          pts.push(cx[mi] + fx * a + c * w, y, cz[mi] + fz * a + s * w);
          uv.push(sd > 0 ? uw : 0, w / 40);
        }
        if (w > -2800) { const q = (k - 1) * 2; ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
      }
      const mesh = new THREE.Mesh(ribbon(pts, uv, ix), mat);
      mesh.receiveShadow = true;
      world.add(mesh);
    };
    const sandTex = groundTexture('dirt', ['#cdbf9c', '#b9ab88']).clone(); sandTex.needsUpdate = true; sandTex.repeat.set(1, 1);
    band(dry, groundY + 0.1, lam('#ffffff', { map: sandTex, side: THREE.DoubleSide }), 30);
    const wt = waterTex().clone(); wt.needsUpdate = true; wt.repeat.set(1, 1);
    band(wet, waterY, new THREE.MeshPhongMaterial({ color: 0xa6c6bd, map: wt, shininess: 80, specular: 0x6688aa, side: THREE.DoubleSide }), 22);
    riverFlow = wt;
  }
  // valley floor
  let bx0 = Infinity, bx1 = -Infinity, bz0 = Infinity, bz1 = -Infinity;
  for (let i = 0; i <= N; i += 10) { bx0 = Math.min(bx0, cx[i]); bx1 = Math.max(bx1, cx[i]); bz0 = Math.min(bz0, cz[i]); bz1 = Math.max(bz1, cz[i]); }
  const gw = bx1 - bx0 + 4000, gd = bz1 - bz0 + 4000;
  terrainH = null;
  if (t.lake) buildLake(t, gtex, bx0, bx1, bz0, bz1);
  else {
  const floorTex = (t.river ? waterTex() : gtex).clone();
  floorTex.needsUpdate = true; floorTex.repeat.set(gw / (t.river ? 14 : 9), gd / (t.river ? 14 : 9));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(gw, gd), t.river
    ? new THREE.MeshPhongMaterial({ color: 0xffffff, map: floorTex, shininess: 80, specular: 0x6688aa })
    : new THREE.MeshLambertMaterial({ color: 0xffffff, map: floorTex }));
  floor.rotation.x = -Math.PI / 2; floor.position.set((bx0 + bx1) / 2, groundY - 0.05, (bz0 + bz1) / 2);
  floor.receiveShadow = true;
  world.add(floor);
  }

  if (mu) {
    const gravelTex = groundTexture('dirt', ['#acaba6', '#92918c']).clone(); gravelTex.needsUpdate = true; gravelTex.repeat.set(1, 1);
    const dirtTex = groundTexture('dirt', ['#9c8a72', '#8a7a64']).clone(); dirtTex.needsUpdate = true; dirtTex.repeat.set(1, 1);
    const kg = buildKaliGandaki(mu, { N, cx, cz, hd, cy, bed: muBed, lam, gravelTex, dirtTex, waterTex: waterTex(), ribbon, trackPos, SEG });
    world.add(kg.g);
    world.add(buildMustangWalls(mu, { N, cx, cz, cy, bed: muBed }));
    riverFlow = kg.flow;
  }
  if (ring) {
    const api = { trackPos, SEG, lam, canvasTex, N, groundUnder, groundY, waterY, waterTex, lite: isTouch, streetY: i => cyS[clamp(i, 0, N)] };
    world.add(buildRingStreet(ring, api));
    world.add(buildRingGrade(ring, api));
    const rv = buildRingRivers(ring, api);
    world.add(rv.g);
    riverFlow = rv.g.children.length ? rv.g.children[1].material.map : null;
    world.add(buildRingCity(ring, api, rng(t.seed * 5 + 3), rv.riverOff));
  }
  // rolling hills between the bends
  const R = rng(t.seed * 3 + 11);
  const hillMat = lam('#ffffff', { map: groundTexture(t.hills, t.grass) });
  const hillGeo = new THREE.SphereGeometry(1, 36, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  ilamHills = [];
  for (let i = 40; i < N; i += 70) {
    for (const side of [-1, 1]) {
      if (t.river && side < 0) continue;
      if (t.terai && side < 0) continue;              // the Terai is flat; the Siwalik hills rise only on the right, well back
      if (t.lake && R() < 0.5) continue;              // the Pokhara valley floor is broad and flat; the terrain grid carries the ridges
      if (t.ring) continue;                           // Kathmandu: the valley floor is all city; the rim hills are part of the skyline
      if (t.mustang) continue;                        // Mustang: the valley walls are their own terrain (buildMustangWalls)
      const rad = 60 + R() * 140, dist = RW + 110 + rad * 0.8 + R() * 200 + (t.terai ? 450 : t.lake ? 220 : 0);
      const h = hd[i], hx = cx[i] + Math.cos(h) * dist * side, hz = cz[i] + Math.sin(h) * dist * side;
      let ok = true;
      for (let j = 0; j <= N; j += 15) { const dx = cx[j] - hx, dz = cz[j] - hz; if (dx * dx + dz * dz < (rad + 40) * (rad + 40)) { ok = false; break; } }
      if (ok && riverAt) { const q = riverAt(hx, hz); if (q.off < q.dry + rad * 1.1 + 60) ok = false; }   // the Terai is flat along the river
      if (!ok) continue;
      const m = new THREE.Mesh(hillGeo, hillMat);
      m.position.set(hx, groundY - 0.5, hz);
      m.scale.set(rad, rad * (0.25 + R() * 0.35) + Math.max(0, maxY - groundY) * 0.3, rad * (0.8 + R() * 0.5));
      if (t.ilam) ilamHills.push({ i, x: hx, z: hz, y: groundY - 0.5, sx: m.scale.x, sy: m.scale.y, sz: m.scale.z });
      m.receiveShadow = true;
      world.add(m);
    }
  }
  buildScenery();
  buildSky(t);
}

// Pokhara: one terrain grid for everything beyond the roadside strips. Left of
// the road lies Phewa Lake out to the far shore, where the forested Raniban
// ridge rises steeply; right of it the flat valley floor climbs toward
// Sarangkot further back. A single water plane covers the lake.
function buildLake(t, gtex, bx0, bx1, bz0, bz1) {
  const PAD = 1900, SP = 30;
  const x0 = bx0 - PAD, z0 = bz0 - PAD;
  const nx = Math.ceil((bx1 - bx0 + PAD * 2) / SP), nz = Math.ceil((bz1 - bz0 + PAD * 2) / SP);
  // nearest road point: a coarse pass every 40 segments, then a fine one around the best
  const nearest = (x, z) => {
    let bj = 0, bd = Infinity;
    for (let j = 0; j <= N; j += 40) { const dx = x - cx[j], dz = z - cz[j], d = dx * dx + dz * dz; if (d < bd) { bd = d; bj = j; } }
    const c0 = Math.max(0, bj - 60), c1 = Math.min(N, bj + 60);
    for (let j = c0; j <= c1; j += 2) { const dx = x - cx[j], dz = z - cz[j], d = dx * dx + dz * dz; if (d < bd) { bd = d; bj = j; } }
    return [bj, Math.sqrt(bd)];
  };
  const shoreAt = a => 310 + 110 * Math.sin(a / 640 + 1.3) + 40 * Math.sin(a / 230);
  const sstep = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  // height and kind of ground: 0 lake bed, 1 valley floor, 2 forested slope
  const _k = { kind: 0, e: 0 };
  const H = (x, z, out = _k) => {
    const [j, d] = nearest(x, z), h = hd[j];
    const side = (x - cx[j]) * Math.cos(h) + (z - cz[j]) * Math.sin(h);
    const n = Math.sin(x / 97 + z / 131) * Math.sin(x / 61 - z / 83);
    if (side >= 0) {
      out.kind = 1; out.e = Math.max(0, d - 520);
      if (d < 50) return lakeY - 3;
      return lerp(lakeY - 3, groundY, sstep((d - 50) / 35)) + Math.min(240, out.e * (0.3 + 0.1 * n));
    }
    const e = d - shoreAt(j * SEGM);
    out.e = e;
    if (e < 0) { out.kind = 0; return lakeY - 3 - Math.min(8, d / 25); }
    out.kind = 2;
    return lakeY + 0.6 + 85 * sstep(e / 300) + n * Math.min(18, e * 0.1);
  };
  terrainH = (x, z) => H(x, z, { kind: 0, e: 0 });
  const pos = new Float32Array((nx + 1) * (nz + 1) * 3), uv = new Float32Array((nx + 1) * (nz + 1) * 2), colr = new Float32Array((nx + 1) * (nz + 1) * 3);
  const sand = new THREE.Color('#e8dcb8'), forest = new THREE.Color('#5d7d52'), field = new THREE.Color('#ffffff'), c = new THREE.Color();
  for (let iz = 0, v = 0; iz <= nz; iz++) for (let ix = 0; ix <= nx; ix++, v++) {
    const x = x0 + ix * SP, z = z0 + iz * SP, y = H(x, z);
    pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z;
    uv[v * 2] = x / 9; uv[v * 2 + 1] = z / 9;
    if (_k.kind === 2) c.copy(_k.e < 14 ? sand : forest).multiplyScalar(0.9 + 0.2 * Math.sin(x / 37 + z / 53));
    else if (_k.kind === 1) c.copy(field).lerp(forest, sstep(_k.e / 160));
    else c.set('#8a9a78');
    colr[v * 3] = c.r; colr[v * 3 + 1] = c.g; colr[v * 3 + 2] = c.b;
  }
  const idx = [];
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    const a = iz * (nx + 1) + ix, b = a + 1, d = a + nx + 1, e = d + 1;
    idx.push(a, d, b, b, d, e);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const land = new THREE.Mesh(g, lam('#ffffff', { map: gtex, vertexColors: true }));
  land.receiveShadow = true;
  world.add(land);
  // Phewa Lake
  const wt = waterTex().clone(); wt.needsUpdate = true; wt.repeat.set(nx * SP / 16, nz * SP / 16);
  water = new THREE.Mesh(new THREE.PlaneGeometry(nx * SP, nz * SP), new THREE.MeshPhongMaterial({ color: 0xb4d4d2, map: wt, shininess: 90, specular: 0x7799aa }));
  water.rotation.x = -Math.PI / 2; water.position.set(x0 + nx * SP / 2, lakeY, z0 + nz * SP / 2);
  water.receiveShadow = true;
  world.add(water);
  // forest on the far shore and on the slopes toward Sarangkot: big crowns that read from across the lake
  const R = rng(t.seed * 7 + 1), trees = [];
  for (let k = 0; k < 9000 && trees.length < 1100; k++) {
    const x = x0 + R() * nx * SP, z = z0 + R() * nz * SP, y = H(x, z);
    if (_k.kind === 2 ? _k.e < 18 || _k.e > 700 : _k.kind !== 1 || _k.e < 30 || _k.e > 650) continue;
    trees.push([x, y, z, 9 + R() * 7, R()]);
  }
  const im = new THREE.InstancedMesh(G.sph, lam('#ffffff', { flatShading: true }), trees.length);
  const m4 = new THREE.Matrix4(), tc = ['#2f5a2a', '#36652f', '#2a4f27', '#3f6e34'];
  trees.forEach(([x, y, z, s, r], i) => {
    m4.compose(_v.set(x, y + s * 0.35, z), _q.identity(), _s.set(s, s * (0.8 + r * 0.5), s));
    im.setMatrixAt(i, m4); im.setColorAt(i, new THREE.Color(tc[(r * 4) | 0]));
  });
  im.computeBoundingSphere();
  world.add(im);
}

function buildScenery() {
  const B = {};
  let ci = 0;
  const b = (key, geo, mat, shadow = true) => { const k = key + '|' + ci; return B[k] || (B[k] = Object.assign(new Batch(geo, mat, shadow), { ci })); };
  chunks = [];
  const wood = lam('#5a3b22'), white = lam('#f1ece2'), gold = lam('#d9a92e'), red = lam('#a33a22'), roofWood = lam('#3b2a22');
  const tint = lam('#ffffff'), stone = lam('#ffffff', { map: stoneTex() });
  const rockMat = lam('#ffffff', { flatShading: true });
  const brick = lam('#ffffff', { map: brickTex() });
  const flagMat = lam('#ffffff', { side: THREE.DoubleSide });
  const P = { x: 0, y: 0, z: 0, h: 0 };
  const col = c => new THREE.Color(c);
  const mats = new Map();
  const texMat = (key, mk) => { if (!mats.has(key)) mats.set(key, lam('#ffffff', { map: mk() })); return mats.get(key); };
  const IA = (T.ilam || T.terai || T.lake || T.ring || T.mustang) && {
    lam, groundY, riverBed, waterY, lakeY, terrainH, chunkOf: d => Math.floor(d / SEG / CHUNK), SEG, trackPos, rhinoMat: lam('#ffffff', { vertexColors: true }),
    b, M, G, col, tint, stone, texMat, textTex, canvasTex, groundUnder, MX, MZ, ROAD_W, surfaceAt, setChunk: c => { ci = c; },
    waterMat: new THREE.MeshPhongMaterial({ color: 0x9fc4b8, map: waterTex(), shininess: 90, specular: 0x88aabb }),
    letterMat: lam('#ffb020', { emissive: '#8a4a00' }), signs: T.ring ? [] : null,
  };

  for (const seg of segs) {
    ci = Math.floor(seg.i / CHUNK);
    for (const s of seg.sprites) {
      trackPos(seg.i * SEG, s.off, P);
      P.y = sceneryBase(seg.i, s);
      const ry = -P.h, r = s.r === undefined ? 0.5 : s.r, sc = 0.8 + r * 0.6;
      if (T.mustang && mustangPiece(s, seg.i * SEG, P, ry, IA)) continue;
      switch (s.type) {
        case 'tea':
          for (let k = -2; k <= 2; k++) b('tea', G.sph0, tint).add(M(P, ry, k * 1.7, 0.35, 0, 1.25, 1.1, 7.5), col(k % 2 ? '#2f7a30' : '#3c8c38'));
          break;
        case 'pine':
          b('trunk', G.cyl, wood).add(M(P, ry, 0, 0, 0, 0.4 * sc, 2.2 * sc, 0.4 * sc));
          b('cone', G.cone, tint).add(M(P, ry, 0, 1.4 * sc, 0, 4.4 * sc, 4.6 * sc, 4.4 * sc), col('#1f5a35'));
          b('cone', G.cone, tint).add(M(P, ry, 0, 3.4 * sc, 0, 3.5 * sc, 4.2 * sc, 3.5 * sc), col('#24683c'));
          b('cone', G.cone, tint).add(M(P, ry, 0, 5.5 * sc, 0, 2.5 * sc, 3.8 * sc, 2.5 * sc), col('#2d7a46'));
          break;
        case 'sal':
          b('trunk', G.cyl, wood).add(M(P, ry, 0, 0, 0, 0.6 * sc, 8 * sc, 0.6 * sc));
          b('blob', G.sph, tint).add(M(P, ry, 0, 9 * sc, 0, 6.5 * sc, 4.6 * sc, 6.5 * sc), col('#2e6b2a'));
          b('blob', G.sph, tint).add(M(P, ry, 1.6 * sc, 11 * sc, 0.5, 4.4 * sc, 3.6 * sc, 4.4 * sc), col('#3c8a36'));
          b('blob', G.sph, tint).add(M(P, ry, -2.2 * sc, 8 * sc, -0.8, 4 * sc, 3.2 * sc, 4 * sc), col('#2a6326'));
          break;
        case 'rhodo':
          b('blob', G.sph, tint).add(M(P, ry, 0, 1.1, 0, 3.2, 2.6, 3.2), col('#2e5d2a'));
          for (let k = 0; k < 7; k++) {
            const a = k * 0.9 + r * 6, e = 0.3 + (k % 3) * 0.25;
            b('flower', G.sph0, tint, false).add(M(P, ry, Math.cos(a) * 1.5 * Math.cos(e), 1.1 + Math.sin(e) * 1.25, Math.sin(a) * 1.5 * Math.cos(e), 0.45, 0.45, 0.45), col('#d81e3c'));
          }
          break;
        case 'banana':
          b('btrunk', G.cyl, lam('#6c7a3a')).add(M(P, ry, 0, 0, 0, 0.32, 2.6 * sc, 0.32));
          for (let k = 0; k < 5; k++) {
            const a = k * 1.256 + r;
            b('leaf', G.boxC, tint).add(M(P, ry, Math.sin(a) * 1.0, 2.6 * sc, Math.cos(a) * 1.0, 0.7, 0.05, 2.4, -0.45, 0, a), col(k % 2 ? '#4f9a3a' : '#5aa844'));
          }
          break;
        case 'flags':
          b('pole', G.cyl, wood).add(M(P, ry, 0, 0, -6.5, 0.14, 5.2, 0.14));
          b('pole', G.cyl, wood).add(M(P, ry, 0, 0, 6.5, 0.14, 5.2, 0.14));
          for (let k = 0; k < 14; k++) {
            const tt = (k + 0.5) / 14, z = lerp(-6.5, 6.5, tt), y = 4.95 - 4 * tt * (1 - tt) * 1.3;
            b('flag', G.plane, flagMat, false).add(M(P, ry, 0, y - 0.3, z, 0.42, 0.55, 1, 0, 0, Math.PI / 2), col(FLAG_COLS[k % 5]));
          }
          break;
        case 'chorten':
          b('plinth', G.box, stone).add(M(P, ry, 0, -20, 0, 3.8, 20.1, 3.8));
          b('white', G.box, white).add(M(P, ry, 0, 0, 0, 3.4, 1.0, 3.4));
          b('red', G.box, red).add(M(P, ry, 0, 0.9, 0, 3.45, 0.14, 3.45));
          b('white', G.box, white).add(M(P, ry, 0, 1.0, 0, 2.7, 0.8, 2.7));
          b('white', G.box, white).add(M(P, ry, 0, 1.8, 0, 2.1, 0.6, 2.1));
          b('whiteS', G.sph, white).add(M(P, ry, 0, 2.9, 0, 2.2, 1.9, 2.2));
          b('white', G.box, white).add(M(P, ry, 0, 3.7, 0, 0.9, 0.6, 0.9));
          b('gold', G.cone, gold).add(M(P, ry, 0, 4.3, 0, 0.7, 2.4, 0.7));
          break;
        case 'pagoda':
          b('stoneB', G.box, lam('#9b8a72')).add(M(P, ry, 0, -18, 0, 9.5, 18.9, 9.5));
          b('brickB', G.box, brick).add(M(P, ry, 0, 0.9, 0, 6, 3.2, 6), col('#c86a55'));
          b('roof', G.roof, roofWood).add(M(P, ry, 0, 4.0, 0, 10.5, 2.3, 10.5));
          b('brickB', G.box, brick).add(M(P, ry, 0, 6.2, 0, 4.2, 2.2, 4.2), col('#c86a55'));
          b('roof', G.roof, roofWood).add(M(P, ry, 0, 8.3, 0, 7.6, 1.9, 7.6));
          b('brickB', G.box, brick).add(M(P, ry, 0, 10.1, 0, 2.8, 1.6, 2.8), col('#c86a55'));
          b('roof', G.roof, roofWood).add(M(P, ry, 0, 11.6, 0, 5.2, 2.4, 5.2));
          b('gold', G.cone, gold).add(M(P, ry, 0, 13.9, 0, 0.6, 2.0, 0.6));
          break;
        case 'house': {
          const floors = 2 + ((r * 3) | 0), hh = floors * 3;
          const tc = ['#ffffff', '#ffffff', '#f0d8c8', '#ffe4b8', '#dfe8f0'][(r * 5) | 0];
          b('plinth', G.box, stone).add(M(P, ry, 0, -18, 0, 7.4, 18.2, 8.9));   // stone base into the slope
          b('brickB', G.box, brick).add(M(P, ry, 0, 0, 0, 7, hh, 8.5), col(tc));
          b('white', G.box, white).add(M(P, ry, 0, hh, 0, 7.3, 0.45, 8.8));
          b('tank', G.cyl, lam('#1f1f1f')).add(M(P, ry, 1.5, hh + 0.45, 2, 1.3, 1.5, 1.3));
          break;
        }
        case 'pole':
          b('epole', G.cyl, lam('#6b6b6b')).add(M(P, ry, 0, 0, 0, 0.25, 9, 0.25));
          b('ebar', G.boxC, lam('#6b6b6b')).add(M(P, ry, 0, 8.4, 0, 0.15, 0.15, 2.6));
          break;
        case 'rock':
          b('rock', G.rock, rockMat).add(M(P, ry, 0, 0.6 * sc, 0, 3.2 * sc, 2.2 * sc, 2.8 * sc, r * 3, r * 2, r * 5), col(shade('#8a8174', (r - 0.5) * 0.3)));
          break;
        case 'cliff':
          b('rock', G.rock, rockMat).add(M(P, ry, 0, 4, 0, 16 * sc, 30 * sc, 20 * sc, r, r * 2, r * 4), col(shade('#8c7c66', (r - 0.5) * 0.3)));
          break;
        case 'mani':
          b('mani', G.box, stone).add(M(P, ry, 0, 0, 0, 1.6, 1.4, 11));
          b('manitop', G.box, lam('#6e6559')).add(M(P, ry, 0, 1.4, 0, 1.9, 0.25, 11.4));
          break;
        case 'chev':
          b('spole', G.cyl, lam('#7a7a7a')).add(M(P, ry, 0, 0, 0, 0.12, 1.7, 0.12));
          b('chev' + s.dir, G.plane, texMat('chev' + s.dir, () => chevTex(s.dir)), false).add(M(P, ry, 0, 1.9, 0.08, 2.2, 1.1, 1));
          break;
        case 'milestone':
          b('white', G.box, white).add(M(P, ry, 0, 0, 0, 0.6, 0.8, 0.3));
          b('ms' + s.km, G.plane, texMat('ms' + s.txt + s.km, () => textTex('ms', s.txt + s.km, { w: 128, h: 160, bg: '#f4f4f4', top: '#f6c623', fg: '#1a1a1a', size: 30, ty: 0.22, sub: String(s.km), subSize: 54 })), false)
            .add(M(P, ry, 0, 0.05, 0.16, 0.58, 0.78, 1));
          break;
        case 'billboard': {
          const face = Math.sign(s.off) * 0.35;
          b('bpole', G.cyl, lam('#555555')).add(M(P, ry, 0, 0, -3, 0.25, 4.5, 0.25, 0, 0, face));
          b('bpole', G.cyl, lam('#555555')).add(M(P, ry, 0, 0, 3, 0.25, 4.5, 0.25, 0, 0, face));
          b('bb' + s.txt, G.plane, texMat('bb' + s.txt, () => textTex('bb', s.txt, { w: 512, h: 256, bg: '#f4f1e8', border: '#2b2b2b', fg: '#b3261e', size: 90 })), false)
            .add(M(P, ry, 0, 6.2, 0, 8.5, 4.2, 1, 0, 0, -face));
          break;
        }
        case 'banner':
          for (const x of [-8.6, 8.6]) b('apole', G.cyl, lam('#444444')).add(M(P, ry, x, 0, 0, 0.35, 6.4, 0.35));
          b('banner', G.plane, lam('#ffffff', { map: checkerTex(), side: THREE.DoubleSide }), false).add(M(P, ry, 0, 5.6, 0, 17.4, 2.1, 1));
          break;
        default:
          if (IA && !(T.terai && teraiPiece(s, seg.i * SEG, P, ry, IA)) && !(T.lake && pokharaPiece(s, seg.i * SEG, P, ry, IA)) && !(T.ring && ringPiece(s, seg.i * SEG, P, ry, IA))) ilamPiece(s, seg.i * SEG, P, ry, IA);
      }
    }
  }
  rhinos = []; deer = [];
  if (terai) {
    rhinos = makeRhinos(terai.herds, rng(T.seed + 5));
    for (const rh of rhinos) world.add(rh.g);
    deer = makeDeer(terai.deer, rng(T.seed + 6));
    for (const dr of deer) world.add(dr.g);
  }
  if (lakeLife) { world.remove(lakeLife.g); lakeLife = null; }
  if (pokhara) { lakeLife = makeLakeLife(pokhara, IA, rng(T.seed + 7)); world.add(lakeLife.g); }
  ringLife = null;
  if (ring) { ringLife = makeRingLife(ring, IA); world.add(ringLife.g); }
  muLife = null;
  if (mu) { muLife = makeMustangLife(mu, IA); world.add(muLife.g); }
  if (IA && T.ilam) {
    hillPieces(ilamHills, IA, i => Math.floor(i / CHUNK));
    // keep the tea rows out from under buildings, trees and signs, and out of the bazaar
    const occ = new Map();
    for (const seg of segs) for (const s of seg.sprites) {
      const fp = HEDGE_FOOT[s.type], side = Math.sign(s.off);
      if (!fp || !side) continue;
      const da = Math.ceil(fp[0] / 2 / SEGM) + 1, wc = Math.abs(s.off) * MX, hw = fp[1] / 2 + 1;
      for (let i = seg.i - da; i <= seg.i + da; i++) {
        if (!occ.has(i)) occ.set(i, []);
        occ.get(i).push([side, wc - hw, wc + hw]);
      }
    }
    const blocked = (i, side, w) => (ilamBazaar && i >= ilamBazaar[0] - 12 && i <= ilamBazaar[1]) || (occ.get(i) || []).some(o => o[0] === side && w > o[1] - 0.8 && w < o[2] + 0.8);
    teaHedges({
      N, cx, cz, hd, groundAt, MX, RW: ROAD_W, blocked, CHUNK, mat: lam('#ffffff', { vertexColors: true, map: tex('teabush', () => canvasTex(128, 128, (g, w, h) => teaBushDraw(g, w, h, R0))) }),
      add: (m, c) => { world.add(m); (chunks[c] || (chunks[c] = [])).push(m); },
    });
  }
  for (const k in B) { const bt = B[k]; bt.build(world, chunks[bt.ci] || (chunks[bt.ci] = [])); }
  if (IA && T.ring) world.add(ringSigns(IA));
}

function buildSky(t) {
  if (sky) { scene.remove(sky); sky.geometry.dispose(); }
  const g = new THREE.SphereGeometry(3500, 32, 16);
  const top = new THREE.Color(t.sky[0]), bot = new THREE.Color(t.sky[1]), colors = [];
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = clamp(p.getY(i) / 1400, 0, 1); const c = bot.clone().lerp(top, Math.pow(k, 0.55)); colors.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -10;
  scene.add(sky);

  // Himalaya ring: rugged low-poly peaks with snow caps, hazed toward the sky colour
  if (mountains) { scene.remove(mountains); mountains.traverse(o => o.geometry && o.geometry.dispose()); }
  mountains = new THREE.Group();
  const R = rng(t.seed * 13 + 3), haze = new THREE.Color(t.sky[1]);
  const rockC = new THREE.Color(t.id === 'mustang' ? '#8c7a6a' : '#6e7884'), snow = new THREE.Color('#f5f8fc');
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false });
  if (t.lake) mountains.add(makeAnnapurna(haze));
  if (t.ring) mountains.add(makeValleyRim(haze));
  if (t.mustang) {
    mountains.add(makeMustangRange(haze, new THREE.Color(t.fog)));
    // anchored at the middle of the route, not on the camera
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < cx.length; i++) { x0 = Math.min(x0, cx[i]); x1 = Math.max(x1, cx[i]); z0 = Math.min(z0, cz[i]); z1 = Math.max(z1, cz[i]); }
    mountains.userData.anchor = { x: (x0 + x1) / 2, z: (z0 + z1) / 2 };
  }
  camera.far = t.mustang ? 11000 : 6000; camera.updateProjectionMatrix();
  for (let i = 0; i < (t.ring || t.mustang ? 0 : t.lake ? 20 : 46); i++) {
    let a = (i / 46) * Math.PI * 2 + R() * 0.1, dist = 1900 + R() * 900;
    // Chitwan: flat plains to the left, the Mahabharat range far off to the right only
    if (t.terai) { a = -Math.PI * 0.42 + (i / 46) * Math.PI * 0.84 + R() * 0.05; dist += 900; }
    // Pokhara: the Annapurna range is its own mesh to the north; low green hills close the ring to the south
    if (t.lake) a = 0.35 + (i / 20) * (Math.PI - 0.7) + R() * 0.05;
    const hgt = (180 + R() * 520) * (t.lake ? 0.4 : t.peaks), rad = hgt * (0.9 + R() * 0.7) * (t.lake ? 2 : 1);
    const geo = new THREE.ConeGeometry(rad, hgt, 7, 5).toNonIndexed();
    const pp = geo.attributes.position, cols = [];
    const jit = new Map();
    for (let k = 0; k < pp.count; k++) {
      const key = `${pp.getX(k).toFixed(2)},${pp.getY(k).toFixed(2)},${pp.getZ(k).toFixed(2)}`;
      if (!jit.has(key)) jit.set(key, [0.8 + R() * 0.4, (R() - 0.5) * hgt * 0.06, R()]);
      const [js, jy, jr] = jit.get(key);
      const y = pp.getY(k) + hgt / 2;
      if (y < hgt * 0.98) { pp.setX(k, pp.getX(k) * js); pp.setZ(k, pp.getZ(k) * js); pp.setY(k, pp.getY(k) + jy); }
      const sn = !t.lake && y > hgt * (0.55 + jr * 0.12) && hgt > 220;
      const c = (sn ? snow.clone() : (t.lake ? new THREE.Color('#4e6e56') : rockC.clone()).multiplyScalar(0.8 + jr * 0.4)).lerp(haze, 0.35 + (dist - 1900) / 3000);
      cols.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.position.set(Math.cos(a) * dist, hgt / 2 - 60, Math.sin(a) * dist);
    m.rotation.y = R() * 3;
    mountains.add(m);
  }
  scene.add(mountains);
  buildEnv(t);
}

// Image-based lighting so metal, paint and visors reflect the sky.
const pmrem = new THREE.PMREMGenerator(renderer);
let envRT = null;
function buildEnv(t) {
  const es = new THREE.Scene();
  es.add(new THREE.Mesh(sky.geometry, sky.material));
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(220, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.95, 0.85).multiplyScalar(6) }));
  sunBall.position.set(-1400, 2200, 900);
  es.add(sunBall);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(3400, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(t.grass[1]).multiplyScalar(0.6) }));
  ground.position.y = -40;
  es.add(ground);
  if (envRT) envRT.dispose();
  envRT = pmrem.fromScene(es, 0.03, 1, 5000);
  scene.environment = envRT.texture;
  sunBall.geometry.dispose(); ground.geometry.dispose();
}

// ---------- vehicle models ----------
function makeBike(look) {
  const g = new THREE.Group(), lean = new THREE.Group();
  g.add(lean);
  const body = new THREE.MeshPhongMaterial({ color: look.bike, shininess: 70, specular: 0x555555 });
  const dark = lam('#161616'), chrome = new THREE.MeshPhongMaterial({ color: '#c4c8ce', shininess: 120, specular: 0xffffff });
  const jacket = lam(look.jacket), pants = lam(look.pants), helmet = new THREE.MeshPhongMaterial({ color: look.helmet, shininess: 90, specular: 0x666666 });
  const add = (geo, mat, x, y, z, sx, sy, sz, rx = 0, parent = lean) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.x = rx; m.castShadow = true; parent.add(m); return m;
  };
  const wheels = [];
  for (const z of [-0.72, 0.68]) {
    const w = new THREE.Group(); w.position.set(0, 0.34, z); lean.add(w);
    add(G.tyre, dark, 0, 0, 0, 1, 1, 1, 0, w);
    add(G.wheel, chrome, 0, 0, 0, 0.6, 0.6, 0.6, 0, w);
    add(G.boxC, dark, 0, 0, 0, 0.05, 0.5, 0.06, 0, w);
    wheels.push(w);
  }
  add(G.boxC, body, 0, 0.62, -0.05, 0.3, 0.32, 1.05);
  add(G.boxC, dark, 0, 0.45, 0, 0.36, 0.26, 0.5);
  add(G.boxC, body, 0, 0.88, -0.25, 0.38, 0.24, 0.55);
  add(G.boxC, dark, 0, 0.9, 0.28, 0.3, 0.1, 0.55);
  add(G.boxC, body, 0, 0.86, 0.66, 0.26, 0.16, 0.34);
  const tail = add(G.boxC, new THREE.MeshLambertMaterial({ color: '#a01010', emissive: '#300000' }), 0, 0.86, 0.84, 0.2, 0.07, 0.03);
  add(G.cyl, chrome, 0.2, 0.42, 0.3, 0.1, 0.7, 0.1, Math.PI / 2 - 0.15);
  add(G.boxC, chrome, 0, 0.72, -0.72, 0.06, 0.62, 0.06, -0.35);
  add(G.boxC, dark, 0, 1.08, -0.6, 0.78, 0.05, 0.05);
  add(G.boxC, new THREE.MeshLambertMaterial({ color: '#fff7c2', emissive: '#665e30' }), 0, 0.95, -0.82, 0.18, 0.14, 0.05);
  let light = null;
  if (look.cop) light = add(G.boxC, new THREE.MeshLambertMaterial({ color: '#ff2b2b', emissive: '#ff2b2b' }), 0, 1.12, 0.78, 0.3, 0.1, 0.12);
  for (const s of [-1, 1]) {
    add(G.boxC, pants, 0.17 * s, 1.0, 0.05, 0.17, 0.17, 0.55, 0.25);
    add(G.boxC, pants, 0.22 * s, 0.68, -0.15, 0.15, 0.5, 0.15, 0.45);
    add(G.boxC, dark, 0.22 * s, 0.42, -0.25, 0.16, 0.14, 0.3);
  }
  add(G.boxC, jacket, 0, 1.42, 0.02, 0.48, 0.62, 0.3, -0.45);
  add(G.boxC, lam('#000000', { transparent: true, opacity: 0.2 }), 0, 1.43, 0.11, 0.08, 0.6, 0.14, -0.45);
  add(G.sph, helmet, 0, 1.86, -0.18, 0.36, 0.36, 0.38);
  add(G.boxC, lam('#141a22'), 0, 1.86, -0.37, 0.24, 0.1, 0.05);
  const arms = {};
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(0.27 * s, 1.62, -0.12); lean.add(pivot);
    add(G.boxC, jacket, 0, -0.18, -0.24, 0.13, 0.13, 0.6, 0.62, pivot);
    add(G.sph, dark, 0, -0.36, -0.5, 0.13, 0.13, 0.13, 0, pivot);
    const club = add(G.cyl, lam('#7a4a22'), 0, -0.36, -0.5, 0.07, 0.75, 0.07, -0.6, pivot);
    const chain = add(G.cyl, chrome, 0, -0.36, -0.5, 0.04, 0.9, 0.04, -0.9, pivot);
    const baton = add(G.cyl, dark, 0, -0.36, -0.5, 0.06, 0.6, 0.06, -0.6, pivot);
    club.visible = chain.visible = baton.visible = false;
    arms[s] = { pivot, club, chain, baton };
  }
  g.userData = { lean, wheels, tail, light, arms };
  return g;
}
// Traffic: realistic GLB vehicles once loaded, built-in boxes before that.
function makeTraffic(c) {
  if (!vehiclesReady()) return makeCar(c);
  const g = makeVehicleGLB(c), m = g.userData.model;
  if (c.model === 'boxtruck') {
    // Painted Nepali truck rear: HORN PLEASE art and bunting.
    const art = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.15), new THREE.MeshLambertMaterial({ map: truckRearTex(c.color) }));
    art.position.set(0, 2.27, -3.53); art.rotation.y = Math.PI; m.add(art);   // just outside the door handles
    for (let i = 0; i < 9; i++) {
      const f = new THREE.Mesh(G.boxC, lam(FLAG_COLS[i % 5]));
      f.position.set(-1.0 + i * 0.25, 3.28, 1.17); f.scale.set(0.2, 0.18, 0.02); m.add(f);
    }
  } else if (c.model === 'bus') {
    // Roof rack with luggage, like a Nepali long-route bus.
    const rack = lam('#3a3a3a');
    for (const x of [-0.95, 0.95]) { const r = new THREE.Mesh(G.boxC, rack); r.position.set(x, 3.45, -0.5); r.scale.set(0.06, 0.12, 7.5); m.add(r); }
    const bagCols = ['#2c5aa0', '#c0392b', '#7f8c8d', '#d68910', '#1e8449', '#6e2c00'];
    for (let i = 0; i < 7; i++) {
      const b = new THREE.Mesh(G.boxC, lam(bagCols[(i * 5 + (c.seed || 0)) % bagCols.length]));
      b.position.set(((i * 37) % 3 - 1) * 0.5, 3.6, -3.5 + i * 0.95); b.scale.set(0.7, 0.35 + (i % 3) * 0.1, 0.8); b.castShadow = true; m.add(b);
    }
  }
  return g;
}
function makeCar(c) {
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  const paint = new THREE.MeshPhongMaterial({ color: c.color, shininess: 60, specular: 0x444444 });
  const glass = new THREE.MeshPhongMaterial({ color: '#1d2833', shininess: 100, specular: 0x8899aa });
  const tyre = lam('#151515'), tl = new THREE.MeshLambertMaterial({ color: '#c41d14', emissive: '#4a0805' }), hl = new THREE.MeshLambertMaterial({ color: '#fff7c2', emissive: '#7a7450' });
  if (c.kind === 'car') {
    add(G.box, paint, 0, 0.3, 0, 1.8, 0.7, 4.2);
    add(G.box, paint, 0, 1.0, 0.25, 1.6, 0.6, 2.2);
    add(G.box, glass, 0, 1.03, 0.25, 1.64, 0.5, 2.0);
    for (const x of [-0.82, 0.82]) for (const z of [-1.35, 1.35]) add(G.wheel, tyre, x, 0.33, z, 1, 1, 1);
    for (const x of [-0.65, 0.65]) { add(G.boxC, tl, x, 0.78, 2.11, 0.35, 0.14, 0.03); add(G.boxC, hl, x, 0.75, -2.11, 0.32, 0.14, 0.03); }
    add(G.boxC, lam('#2a2a2a'), 0, 0.42, 2.12, 1.82, 0.16, 0.06);
  } else if (c.kind === 'truck') {
    add(G.box, paint, 0, 0.6, -2.9, 2.3, 2.0, 1.9);
    add(G.boxC, glass, 0, 2.05, -3.86, 2.0, 0.7, 0.03);
    for (let i = 0; i < 9; i++) add(G.boxC, lam(FLAG_COLS[i % 5]), -1.0 + i * 0.25, 2.75, -3.87, 0.2, 0.18, 0.02);
    const art = new THREE.MeshLambertMaterial({ map: truckRearTex(c.color) }), side = new THREE.MeshLambertMaterial({ color: c.color });
    const cargo = new THREE.Mesh(G.box, [side, side, side, side, art, side]);
    cargo.position.set(0, 0.7, 0.9); cargo.scale.set(2.45, 2.8, 5.2); cargo.castShadow = true; g.add(cargo);
    for (const x of [-1.05, 1.05]) for (const z of [-2.9, 0.3, 1.9]) add(G.wheel, tyre, x, 0.45, z, 1.35, 1.35, 1.35);
    for (const x of [-0.95, 0.95]) { add(G.boxC, tl, x, 0.55, 3.52, 0.3, 0.2, 0.03); add(G.boxC, hl, x, 0.9, -3.86, 0.3, 0.2, 0.03); }
  } else {
    const sideT = new THREE.MeshLambertMaterial({ map: busSideTex(c.color) }), plain = new THREE.MeshLambertMaterial({ color: c.color });
    const bus = new THREE.Mesh(G.box, [sideT, sideT, plain, plain, plain, glass]);
    bus.position.set(0, 0.45, 0); bus.scale.set(2.5, 2.7, 10); bus.castShadow = true; g.add(bus);
    add(G.box, lam('#555555'), 0, 3.15, 1, 1.9, 0.35, 5);
    for (const x of [-1.1, 1.1]) for (const z of [-3.4, 3.2]) add(G.wheel, tyre, x, 0.45, z, 1.35, 1.35, 1.35);
    for (const x of [-1.0, 1.0]) { add(G.boxC, tl, x, 0.9, 5.02, 0.3, 0.3, 0.03); add(G.boxC, hl, x, 0.9, -5.02, 0.3, 0.25, 0.03); }
  }
  return g;
}

// ---------- audio ----------
// One engine voice per bike class: base pitch and rev range, the two waveforms,
// how open the exhaust sounds (filter), and the thump of the firing pulses.
const ENGINES = [
  { base: 30, range: 120, t1: 'square', t2: 'sawtooth', r2: 0.5, cut: 520, cutR: 600, am: 0.55, amR: 0.5, vol: 0.05 },    // Street 250: a single, thumping
  { base: 52, range: 250, t1: 'sawtooth', t2: 'sawtooth', r2: 2.01, cut: 900, cutR: 1500, am: 0.08, amR: 1, vol: 0.042 }, // Sport 600: an inline four, revvy
  { base: 40, range: 165, t1: 'sawtooth', t2: 'triangle', r2: 1.5, cut: 700, cutR: 900, am: 0.18, amR: 0.75, vol: 0.046 }, // Tourer 900: a smooth triple
  { base: 22, range: 95, t1: 'sawtooth', t2: 'square', r2: 0.5, cut: 420, cutR: 420, am: 0.6, amR: 0.25, vol: 0.055 },    // Star 1110: a lumpy V-twin cruiser
  { base: 64, range: 330, t1: 'sawtooth', t2: 'square', r2: 2, cut: 1300, cutR: 2600, am: 0.06, amR: 1, vol: 0.04 },      // Supersport 1250RR: a screamer
];
const Snd = {
  ac: null, eng: null, noiseBuf: null, prof: ENGINES[0], siren: null, music: null,
  init() {
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      this.ac = ac;
      const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), am = ac.createGain(), g = ac.createGain();
      const lfo = ac.createOscillator(), lg = ac.createGain();
      f.type = 'lowpass'; g.gain.value = 0;
      o.connect(f); o2.connect(f); f.connect(am); am.connect(g); g.connect(ac.destination);
      lfo.connect(lg); lg.connect(am.gain);
      o.start(); o2.start(); lfo.start();
      this.eng = { o, o2, f, am, lfo, lg, g };
      this.setBike(save.bike);
      // the police siren: a quiet wail that runs while they chase
      const so = ac.createOscillator(), sl = ac.createOscillator(), sg = ac.createGain(), sv = ac.createGain();
      so.type = 'sine'; so.frequency.value = 760; sl.frequency.value = 0.4; sg.gain.value = 230; sv.gain.value = 0;
      sl.connect(sg); sg.connect(so.frequency); so.connect(sv); sv.connect(ac.destination); so.start(); sl.start();
      this.siren = { g: sv, level: 0 };
      this.music = createMusic(ac);
      const len = ac.sampleRate * 0.6, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
    } catch (e) { this.ac = null; }
  },
  setBike(i) {
    this.prof = ENGINES[Math.max(0, Math.min(ENGINES.length - 1, i | 0))];
    if (!this.eng) return;
    const e = this.eng, p = this.prof;
    e.o.type = p.t1; e.o2.type = p.t2;
    e.am.gain.value = 1 - p.am / 2; e.lg.gain.value = p.am / 2;
  },
  engine(pct, on) {
    if (!this.eng) return;
    const t = this.ac.currentTime, e = this.eng, p = this.prof, f = p.base + pct * p.range;
    e.o.frequency.setTargetAtTime(f, t, 0.06);
    e.o2.frequency.setTargetAtTime(f * p.r2, t, 0.06);
    e.lfo.frequency.setTargetAtTime(f * p.amR, t, 0.06);
    e.f.frequency.setTargetAtTime(p.cut + pct * p.cutR, t, 0.08);
    e.g.gain.setTargetAtTime(save.sound && on ? p.vol * (0.85 + pct * 0.6) : 0, t, 0.08);
  },
  // v: 0..1 how close the police are; the siren stays very soft
  sirenLevel(v) {
    if (!this.siren) return;
    const target = save.sound && v > 0 ? 0.014 * Math.min(v, 1) : 0;   // never a NaN into the AudioParam, which would throw every frame
    if (Math.abs(target - this.siren.level) < 0.0005) return;
    this.siren.level = target;
    this.siren.g.gain.setTargetAtTime(target, this.ac.currentTime, 0.25);
  },
  // the road's music; vol 0..1
  tune(id, vol) { if (this.music) this.music.want(save.sound && save.music !== false ? id : null, vol); },   // Sound off silences everything, Music off only the music
  noise(dur, vol, freq) {
    if (!this.ac || !save.sound) return;
    const ac = this.ac, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
    s.buffer = this.noiseBuf; f.type = 'lowpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(ac.destination); s.start(t); s.stop(t + dur);
  },
  tone(freq, dur, vol, type) {
    if (!this.ac || !save.sound) return;
    const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = type || 'square'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur);
  },
  hit() { this.noise(0.15, 0.5, 1200); this.tone(90, 0.12, 0.25, 'triangle'); },
  whoosh() { this.noise(0.12, 0.15, 2500); },
  crash() { this.noise(0.6, 0.7, 900); this.tone(60, 0.4, 0.3, 'sawtooth'); },
  sirenBurst() { if (!this.ac || !save.sound) return; for (let i = 0; i < 4; i++) setTimeout(() => this.tone(i % 2 ? 660 : 880, 0.28, 0.07, 'sine'), i * 300); },
  beep(hi) { this.tone(hi ? 880 : 440, 0.25, 0.15, 'square'); },
};

// ---------- state ----------
let state = 'attract', trackIdx = 0, raceTime = 0, count = 0, raceOver = false, raceBonus = 0, copNext = 0;
let shake = 0, flash = 0, frame = 0, targetEnt = null, targetT = 0, lastBeep = 4, camX = 0;
const msgs = [];
const player = {};
let rivals = [], cars = [];
const EMPTY_ROAD = /[?&]empty(&|=|$)/.test(location.search);
const cop = { active: false };
let actors = new THREE.Group();
scene.add(actors);
const mp = { active: false, net: new Net(), room: null, players: [], look: null, slot: 0, sendT: 0, url: '', myStatus: null, host: null, hostIps: [], games: [] };
function msg(text) { msgs.push({ text, t: 2.2 }); if (msgs.length > 3) msgs.shift(); }

function resetPlayer() {
  const b = BIKES[save.bike];
  Object.assign(player, playerLook(), {
    d: startD, x: 0, speed: 0, max: BASE_MAX * b.top, acc: (BASE_MAX / 4.2) * b.acc, hp: 100,
    crash: 0, ang: 0, crashDir: 1, swing: 0, side: 1, hit: false, weapon: 'fists', lean: 0, steer: 0, inv: 0, ko: 0, name: 'You', fall: null, hop: 0,
  });
}
function spawnActors() {
  const oldActors = actors;
  scene.remove(actors);
  actors = new THREE.Group();
  scene.add(actors);
  queueMicrotask(() => freeUnused([oldActors]));   // once the new bikes are in
  const mk = look => (modelsReady() ? makeBikeGLB(look) : makeBike(look));
  player.mesh = mk(playerLook()); actors.add(player.mesh);
  for (const r of rivals) { r.mesh = mk(r); actors.add(r.mesh); }
  cop.mesh = mk(COP_LOOK); cop.mesh.visible = false; actors.add(cop.mesh);
  if (modelsReady() && !bikeLoaded(tierKind(COP_LOOK.tier))) ensureBike(tierKind(COP_LOOK.tier)).then(ok => { if (ok) refreshCopBike(); });
  for (const c of cars) { c.mesh = makeTraffic(c); actors.add(c.mesh); }
  for (const q of peds) { q.mesh = modelsReady() ? makePedestrian(q.look) : null; if (q.mesh) actors.add(q.mesh); }
}
// Vehicle size in metres from its centre: [front, back, half width].
const EXT = { hatchback: [2.05, 2.05, 0.89], sedan: [2.35, 2.35, 0.92], taxi: [2.35, 2.35, 0.92], suv: [2.4, 2.4, 0.98], pickup: [2.7, 2.7, 1.02], van: [2.7, 2.7, 1.04], boxtruck: [3.45, 3.45, 1.2], bus: [5.55, 5.55, 1.4], tractor: [2.5, 7.45, 1.1] };
const BIKE_HALF_L = 0.4, BIKE_HALF_W = 0.35;              // a bike's own reach, in metres
const LANE_W = 0.4;   // two vehicles closer than this sideways share a lane
// Metres from vehicle c's centre to point d along its direction of travel (positive = ahead of it).
const alongCar = (c, d) => wrapDz(d, c.d) * (c.on ? -1 : 1) * MZ;
// Does a rider at road position (d, x) touch vehicle c? Slightly forgiving at the bumpers.
const hitsCar = (c, d, x) => { const a = alongCar(c, d); return a < c.f + BIKE_HALF_L && a > -c.b - BIKE_HALF_L && Math.abs(c.x - x) * MX < c.w + BIKE_HALF_W; };
// Is lane x free for c to move into, with room in front and behind?
function laneFree(c, x) {
  for (const o of cars) {
    if (o === c || o.on !== c.on || Math.abs(o.x - x) > LANE_W) continue;
    const a = alongCar(c, o.d);
    if (a > -(c.b + o.f + 10) && a < c.f + o.b + 14) return false;
  }
  return true;
}
// Traffic keeps its distance: each vehicle follows the one ahead in its lane,
// overtakes on the free lane when it can, and never drives into it.
function updateTraffic(dt) {
  for (const c of cars) {
    let lead = null, gap = Infinity;
    for (const o of cars) {
      if (o === c || o.on !== c.on || Math.abs(o.x - c.x) > LANE_W) continue;
      const a = alongCar(c, o.d);
      if (a <= 0) continue;
      const g = a - c.f - o.b;
      if (g < gap) { gap = g; lead = o; }
    }
    let ped = false;
    for (const q of peds) {
      const toward = q.state === 'walk' && q.dir * (c.x - q.x) > 0 && Math.abs(c.x - q.x) < 1.3;
      if (!onRoad(q) || !(Math.abs(q.x - c.x) <= 0.55 || toward)) continue;
      const a = alongCar(c, q.cd);
      if (a <= c.f + 1) continue;                          // already on the crossing: drive on, the person waits
      const g = a - c.f - 3;                               // stop 3 m short of the person
      if (g < gap) { gap = g; lead = { speed: 0 }; ped = true; }
    }
    let want = c.v0;
    if (lead) {
      const lv = Math.abs(lead.speed);
      if (!ped && gap < 40 && lv < c.v0 * 0.9 && !c.on && c.x === c.tx) {
        const other = c.x < -0.3 ? 0 : -0.66;
        if (laneFree(c, other)) c.tx = other;
      }
      want = clamp(lv + (gap - 7) * 0.9 / MZ, 0, c.v0);
    }
    let v = Math.abs(c.speed);
    v += clamp(want - v, -9 / MZ * dt, 2.5 / MZ * dt);
    if (lead && gap < 1) v = Math.min(v, Math.abs(lead.speed));
    c.speed = (c.on ? -1 : 1) * v;
    if (c.x !== c.tx) { const step = 0.35 * dt; c.x = Math.abs(c.tx - c.x) <= step ? c.tx : c.x + Math.sign(c.tx - c.x) * step; }
    c.d = mod(c.d + c.speed * dt, L);
    if (ring && c.on) {
      const k = clamp((ring.divEnd * SEG - c.d) / (SEG * 30), 0, 1), lane = [1.86, 2.3, 2.74][c.seed % 3];
      c.x = c.tx = 0.66 + (lane - 0.66) * k * k * (3 - 2 * k);
    }
  }
}
// Zebra crossings with people walking across. Traffic stops for them, rivals
// steer round them, and riding into one knocks you off.
let crossings = [], peds = [], zebraG = new THREE.Group();
scene.add(zebraG);
const PED_V = 1.5 / MX;                                   // walking speed, lanes per second
const CURB = 1.3;
const SHIRTS = ['#e8e2d0', '#2f6fd6', '#c0392b', '#3d7a4a', '#f2c14e', '#7a4a8a', '#4a4a4a', '#d35400'];
const PANTS = ['#2b2b33', '#4a3b2a', '#3b4a66', '#6b6b6b', '#1f2a1f'];
const zebraTex = () => tex('zebra', () => canvasTex(512, 64, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = '#f2f2ee';
  for (let i = 0; i < 14; i++) g.fillRect(i * (w / 14) + 6, 0, w / 14 - 12, h);
}, { repeat: false }));
const pedSignTex = () => tex('pedsign', () => canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#1f5fd1'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10);
  g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(64, 16); g.lineTo(112, 108); g.lineTo(16, 108); g.closePath(); g.fill();
  g.fillStyle = '#111111';
  g.beginPath(); g.arc(66, 46, 7, 0, 7); g.fill();
  g.lineWidth = 7; g.lineCap = 'round'; g.strokeStyle = '#111111';
  g.beginPath(); g.moveTo(64, 56); g.lineTo(60, 78); g.lineTo(50, 98); g.moveTo(60, 78); g.lineTo(72, 98); g.moveTo(52, 64); g.lineTo(76, 70); g.stroke();
  g.fillStyle = '#111111'; g.fillRect(30, 100, 68, 5);
}, { repeat: false }));
function spawnPeds() {
  crossings = []; peds = [];
  const oldZebra = zebraG;
  scene.remove(zebraG);
  zebraG = new THREE.Group();
  scene.add(zebraG);
  queueMicrotask(() => freeUnused([oldZebra]));
  if (T.id === 'mustang') return;                        // no zebra crossings on the dirt trail
  const R = rng(T.seed * 13 + 5);
  const n = T.id === 'ringroad' ? 8 : 5;
  const a = startD + SEG * 160, b = finishD - SEG * 120;
  for (let k = 1; k <= n; k++) {
    let i = Math.floor((a + (b - a) * k / (n + 1)) / SEG);
    for (let j = 0; j < 60 && Math.abs(segs[clamp(i, 0, N - 1)].curve) > 0.6; j++) i++;
    const cd = (i + 0.5) * SEG;
    crossings.push({ d: cd });
    trackPos(cd, 0, _a);
    const zebra = new THREE.Mesh(new THREE.PlaneGeometry(2 * MX, 4).rotateX(-Math.PI / 2),
      new THREE.MeshLambertMaterial({ map: zebraTex(), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
    zebra.position.set(_a.x, _a.y + 0.03, _a.z); zebra.rotation.set(roadPitch(cd), -_a.h, 0, 'YXZ'); zebra.receiveShadow = true;
    zebraG.add(zebra);
    for (const side of [-1, 1]) {
      const post = new THREE.Group();
      trackPos(cd - SEG * 2.5, side * 1.22, _b);
      post.position.set(_b.x, _b.y, _b.z); post.rotation.y = -_b.h;
      const pole = new THREE.Mesh(G.cyl, lam('#8a8a8a')); pole.scale.set(0.08, 2.6, 0.08); post.add(pole);
      const sign = new THREE.Mesh(G.plane, new THREE.MeshLambertMaterial({ map: pedSignTex() }));
      sign.position.set(0, 2.9, 0.05); sign.scale.set(0.9, 0.9, 1); post.add(sign);
      zebraG.add(post);
    }
    const people = 2 + ((R() * 2) | 0);
    for (let q = 0; q < people; q++) {
      const x = (R() < 0.5 ? -1 : 1) * CURB;
      peds.push({
        cd: cd + (R() - 0.5) * 2.4 / MZ, x, dir: -Math.sign(x), state: 'wait', wait: R() * 6, phase: R() * 6,
        look: { shirt: SHIRTS[(R() * SHIRTS.length) | 0], pants: PANTS[(R() * PANTS.length) | 0], topi: R() < 0.4 },
      });
    }
  }
}
// People wait at the kerb until nothing is close, then walk across.
function roadClear(q) {
  for (const c of cars) { const a = alongCar(c, q.cd); if (a > -(c.b + 2) && a < 45) return false; }
  const pd = (q.cd - player.d) * MZ;
  return !(pd > 0 && pd < 30);
}
// A person hit by a bike: knocked a couple of metres along the road onto their
// back, lies there, gets up and carries on across.
const PED_FALL = { tumble: 0.6, lie: 2.0, getup: 2.7 };
function knockPed(q) {
  Object.assign(q, { state: 'down', t: 0, cd0: q.cd, x0: q.x, side: Math.random() < 0.5 ? -1 : 1 });
}
function pedDown(q, dt) {
  q.t += dt;
  const k = Math.min(1, q.t / PED_FALL.tumble), e = k * k * (3 - 2 * k);
  q.cd = q.cd0 + (2.2 / MZ) * e;
  q.x = q.x0 + q.side * (0.4 / MX) * e;
  if (q.t >= PED_FALL.getup) { q.state = 'walk'; if (q.x * q.dir >= CURB) q.dir = -q.dir; }
}
function updatePeds(dt) {
  for (const q of peds) {
    if (q.state === 'wait') {
      q.wait -= dt;
      if (q.wait <= 0) { if (roadClear(q)) { q.state = 'walk'; q.dir = q.x < 0 ? 1 : -1; } else q.wait = 0.5; }
    } else {
      if (q.state === 'down') { pedDown(q, dt); continue; }
      // never step into a vehicle that is on the crossing: wait for it to pass
      const nx = q.x + q.dir * 0.12;
      q.blocked = cars.some(c => { const a = alongCar(c, q.cd); return a < c.f + 1 && a > -c.b - 1 && Math.abs(c.x - nx) * MX < c.w + 0.45; });
      if (q.blocked) continue;
      q.x += q.dir * PED_V * dt;
      q.phase += dt * (1.5 / 0.75) * Math.PI;
      if (q.x * q.dir >= CURB) { q.x = CURB * q.dir; q.state = 'wait'; q.wait = 3 + Math.random() * 9; }
    }
  }
}
const onRoad = q => q.state !== 'wait' || Math.abs(q.x) < 1.05;
// BUSTED: circle the arrest. WRECKED: rise slowly over the body.
function cutCamera() {
  const p = player, kind = cut.kind || cut.last;
  if (!kind) return;
  cut.last = kind;
  const t = cut.kind ? cut.t : CUT_LEN[kind];
  if (kind === 'win') {
    trackPos(p.d, p.x, _a);
    const a = -_a.h - Math.PI / 2 + 0.7 - t * 0.35, r = 5.5;
    trackPos(p.d + SEG * 4, p.x, _b);
    camera.position.set(_a.x + Math.sin(a) * r, _a.y + 1.6, _a.z - Math.cos(a) * r);
    camera.lookAt(_a.x, _a.y + 1.0, _a.z);
  } else if (kind === 'second') {
    trackPos(p.d, p.x, _a);
    const k = Math.min(1, t / 3.6), a = -_a.h + Math.PI - 0.95 + k * 0.5, r = 4.3 - k * 1.0;
    camera.position.set(_a.x + Math.sin(a) * r, _a.y + 1.0 + k * 0.5, _a.z + Math.cos(a) * r);
    camera.lookAt(_a.x, _a.y + 1.3, _a.z);
  } else if (kind === 'close' || kind === 'lose') {
    // in front of the rider, a little to the side, easing in towards the helmet;
    // lower and closer when they are fed up
    trackPos(p.d, p.x, _a);
    const lose = kind === 'lose', k = Math.min(1, t / 3);
    const a = -_a.h + Math.PI + (lose ? 0.45 : 0.7) - k * 0.25, r = (lose ? 4.2 : 5.0) - k * (lose ? 1.6 : 1.0);
    camera.position.set(_a.x + Math.sin(a) * r, _a.y + (lose ? 1.3 : 1.5), _a.z + Math.cos(a) * r);
    // aim above the bike so the helmet sits mid-frame, clear of the title text
    camera.lookAt(_a.x, _a.y + 1.5, _a.z);
  } else if (kind === 'busted') {
    trackPos(p.d + SEG * 0.3, p.x + 0.15, _a);
    const a = 0.9 + t * 0.45, r = 6.5;
    camera.position.set(_a.x + Math.cos(a - _a.h) * r, _a.y + 2.4, _a.z + Math.sin(a - _a.h) * r);
    camera.lookAt(_a.x, _a.y + 1.1, _a.z);
  } else {
    const f = p.fall;
    trackPos(f ? f.rd : p.d, f ? f.rx : p.x, _a);
    const up = 1.8 + t * 0.9, a = -_a.h + t * 0.25;
    camera.position.set(_a.x + Math.sin(a) * 2.2, _a.y + up, _a.z + Math.cos(a) * 2.2);
    camera.lookAt(_a.x, _a.y + 0.2, _a.z);
  }
}
const _rh = { x: 0, y: 0, z: 0, h: 0 };
const rhinoAt = (d, off) => { trackPos(d, off, _rh); _rh.y = groundUnder(d, off); return _rh; };
function syncPeds() {
  for (const q of peds) {
    const m = q.mesh;
    if (!m) continue;
    const dz = q.cd - player.d;
    m.visible = dz > -SEG * 40 && dz < Math.min(SEG * 400, (T.fogFar + 20) / MZ);
    if (!m.visible) continue;
    trackPos(q.cd, q.x, _a);
    m.position.set(_a.x, _a.y + 0.03, _a.z);
    if (q.state === 'down') {
      // face the bike that hit them, fall on the back, then turn to walk on
      m.rotation.set(0, -_a.h, 0);
      const walkYaw = -q.dir * Math.PI / 2, t = q.t;
      let st;
      if (t < PED_FALL.tumble) st = { stage: 'tumble', k: t / PED_FALL.tumble, flips: 0, hop: 0.35, yaw: Math.PI, dir: q.side };
      else if (t < PED_FALL.lie) st = { stage: 'lie', yaw: Math.PI };
      else {
        const k = (t - PED_FALL.lie) / (PED_FALL.getup - PED_FALL.lie);
        st = { stage: 'getup', k, yaw: Math.PI + (walkYaw - Math.PI + (walkYaw < 0 ? 2 * Math.PI : 0)) * k };
      }
      poseFallen(m.userData, st);
      continue;
    }
    const face = q.state === 'walk' ? q.dir : -Math.sign(q.x);   // waiting people face the road
    m.rotation.set(0, -_a.h - face * Math.PI / 2, 0);
    poseFallen(m.userData, q.state === 'walk' && !q.blocked ? { stage: 'walk', walk: q.phase } : { stage: 'stand' });
  }
}
function spawnCars() {
  cars = [];
  const R = rng(T.seed * 7 + 1);
  const palette = ['#d8d8d8', '#b8261e', '#2c5aa0', '#f2f2f2', '#1e1e1e', '#7d3c98', '#27ae60', '#e67e22', '#9aa1a6'];
  const truckPaint = ['#d63c2c', '#e8b712', '#16a085', '#e67e22', '#2980b9'];
  const total = T.cars + T.oncoming;
  for (let i = 0; i < total; i++) {
    const on = i >= T.cars;
    const kr = R();
    const farm = T.id === 'kanyam' || T.id === 'mahendra';
    const kind = kr < 0.22 ? 'truck' : kr < 0.34 ? 'bus' : farm && kr < 0.4 ? 'tractor' : 'car';
    const model = pickModel(kind, R());
    const big = kind !== 'car';
    const x = on ? 0.66 : (R() < 0.5 ? -0.66 : 0);             // Nepal keeps left
    const [f, b, w] = EXT[model] || [2.4, 2.4, 1];
    // Spread out: no spawning on top of another vehicle in the same lane.
    let d, tries = 0;
    do { d = R() * L; } while (++tries < 60 && (Math.abs(wrapDz(d, startD)) < SEG * 50 ||
      cars.some(o => o.on === on && Math.abs(o.x - x) < LANE_W && Math.abs(wrapDz(d, o.d)) * MZ < f + b + o.f + o.b + 12)));
    cars.push({
      d, on, kind, model, seed: i, f, b, w, tx: x,
      color2: kind === 'truck' ? '#efe4c8' : kind === 'bus' ? (R() < 0.5 ? '#f6c623' : '#f2e6c8') : null,
      x,
      speed: (on ? -1 : 1) * BASE_MAX * (kind === 'car' ? 0.3 + R() * 0.2 : kind === 'tractor' ? 0.12 + R() * 0.05 : 0.22 + R() * 0.12),
      color: kind === 'truck' ? truckPaint[(R() * truckPaint.length) | 0] : kind === 'bus' ? ['#c0392b', '#1f5fd1', '#1e8449', '#e67e22', '#7d3c98'][(R() * 5) | 0] : kind === 'tractor' ? (R() < 0.5 ? '#c0392b' : '#1f6f4a') : model === 'taxi' ? '#e8e8e2' : palette[(R() * palette.length) | 0],
      hw: big ? 0.19 : 0.15,
    });
  }
  for (const c of cars) c.v0 = Math.abs(c.speed);
}
function startRace(idx, room) {
  if (!bikeLoaded(tierKind(save.bike))) ensureBike(tierKind(save.bike)).then(ok => { if (ok) refreshPlayerBike(); });
  cut.kind = null; cut.last = null; document.getElementById('game').style.filter = '';
  trackIdx = idx; T = TRACKS[idx];
  setPlateZone(T.id); buildTrack(T); resetPlayer(); spawnCars(); spawnPeds();
  Snd.setBike(save.bike);
  const R = rng(Date.now() & 0xffff);
  const gridD = i => startD - SEG * 2.6 * (i >> 1), gridX = i => (i % 2 ? 0.42 : -0.42);
  if (room) {
    const bots = room.bots || [], hostBots = room.botHost === mp.net.id;
    mp.humans = room.grid.length - bots.length;
    rivals = room.grid.filter(id => id !== mp.net.id).map(id => {
      const gi = room.grid.indexOf(id), bot = bots.find(b => b.id === id);
      if (bot) return makeCpu(RIVALS[bot.i % RIVALS.length], idx, R, { id, name: bot.name, bot: true, remote: !hostBots, d: gridD(gi), x: gridX(gi), buf: [], out: null });
      const pl = mp.players.find(q => q.id === id) || { name: 'Rider', slot: 0 };
      return Object.assign({}, MP_LOOKS[pl.slot % MP_LOOKS.length], {
        id, name: pl.name, remote: true, d: gridD(gi), x: gridX(gi), speed: 0, hp: 100, maxhp: 100,
        down: 0, crash: 0, swing: 0, side: 1, ang: 0, crashDir: 1, lean: 0, wob: 0, weapon: 'fists', finished: null, out: null, buf: [],
      });
    });
    const me = Math.max(0, room.grid.indexOf(mp.net.id));
    player.d = gridD(me); player.x = gridX(me);
  } else rivals = RIVALS.map((r, i) => {
    const row = Math.floor(i / 2);
    return makeCpu(r, idx, R, { d: startD + SEG * (2 + row * 3), x: i === 6 ? 0 : (i % 2 ? 0.42 : -0.42) });
  });
  Object.assign(cop, COP_LOOK, { fall: null, active: false, weapon: 'baton', maxhp: 80, hp: 80, down: 0, d: 0, x: 0, ang: 0, lean: 0, swing: 0 });
  // ?empty in the address: an empty road for looking at the scenery, no traffic, rivals or police
  if (EMPTY_ROAD && !room) { cars = []; rivals = []; }
  spawnActors();
  copNext = EMPTY_ROAD && !room ? Infinity : T.copAfter;
  raceTime = 0; raceOver = false; raceBonus = 0; count = 3.6; lastBeep = 4; msgs.length = 0; targetEnt = null; camX = 0;
  if (room) { mp.active = true; mp.over = false; mp.myStatus = null; mp.sendT = 0; count = clamp((room.startAt - mp.net.serverNow()) / 1000, 0.5, 6); }
  state = 'countdown';
  Snd.init();
  showScreen(null);
}
// After the bot host's own race ends (finish, wreck, bust) the room is still
// racing: keep driving and sending its CPU riders until the results arrive,
// or they freeze on everyone else's screen.
function hostBots(dt) {
  if (!mp.active || mp.over || !rivals.some(r => r.bot && !r.remote)) return;
  raceTime += dt;
  updateRivals(dt);
  mpTick(dt);
}
// A computer-driven rival. In a multiplayer room the bot host runs it.
function makeCpu(r, idx, R, extra) {
  const hp = 42 + idx * 8;
  return Object.assign({}, r, {
    speed: 0, top: BASE_MAX * T.skill * (0.9 + R() * 0.12), lane: (R() * 2 - 1) * 0.6, hp, maxhp: hp,
    down: 0, swing: 0, side: 1, cool: 3 + R() * 4, hit: false, ang: 0, crashDir: 1, lean: 0, wob: 0,
    aggro: !!r.weapon || R() < 0.35, calm: 1 + R() * 1.2, dmgMul: 0.7 + idx * 0.08, finished: null,
  }, extra);
}
// CPU riders only pick fights when the host is the room's only person, so
// they never gang up on one player while others ride unbothered.
const cpuFights = () => !mp.active || mp.humans <= 1;
function startAttract() {
  cut.kind = null; cut.last = null; document.getElementById('game').style.filter = '';
  T = TRACKS[Math.min(save.unlocked, TRACKS.length - 1)];
  setPlateZone(T.id); buildTrack(T); resetPlayer(); spawnCars(); spawnPeds(); rivals = []; cop.active = false;
  spawnActors();
  player.speed = BASE_MAX * 0.55;
  state = 'attract';
}

// ---------- input ----------
const input = { left: false, right: false, gas: false, brake: false };
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake' };
addEventListener('keydown', e => {
  if (KEYS[e.code]) { input[KEYS[e.code]] = true; e.preventDefault(); Snd.init(); }
  if (e.repeat) return;
  if (e.code === 'KeyZ' || e.code === 'KeyJ') attack(-1);
  if (e.code === 'KeyX' || e.code === 'KeyK') attack(1);
  if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
  if (e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', e => { if (KEYS[e.code]) input[KEYS[e.code]] = false; });
addEventListener('blur', () => { input.left = input.right = input.gas = input.brake = false; });
function bindHold(id, key) {
  const el = document.getElementById(id);
  const on = e => { e.preventDefault(); Snd.init(); input[key] = true; el.classList.add('down'); try { el.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ } };
  const off = () => { input[key] = false; el.classList.remove('down'); };
  el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off);
  el.addEventListener('pointercancel', off); el.addEventListener('lostpointercapture', off);
}
function bindTap(id, fn) {
  const el = document.getElementById(id);
  el.addEventListener('pointerdown', e => { e.preventDefault(); Snd.init(); fn(); el.classList.add('down'); });
  const off = () => el.classList.remove('down');
  el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off);
}
bindHold('tLeft', 'left'); bindHold('tRight', 'right'); bindHold('tBrake', 'brake');
bindTap('tHitL', () => attack(-1)); bindTap('tHitR', () => attack(1));
function attack(side) {
  const p = player;
  if (state !== 'race' || p.crash > 0 || p.swing > 0) return;
  p.swing = 0.32; p.side = side; p.hit = false;
}

// ---------- simulation ----------
function crash(dmg) {
  const p = player;
  if (p.crash > 0) return;
  p.crash = 3.6; p.hp = Math.max(0, p.hp - dmg); p.calm = 0; p.crashDir = Math.random() < 0.5 ? -1 : 1;
  p.speed *= 0.55; p.swing = 0; p.hop = 0; shake = 1; flash = 0.3;
  Snd.crash();
  msg(p.hp <= 0 ? 'WRECKED!' : 'CRASH!');
  if (p.weapon !== 'fists' && Math.random() < 0.5) { p.weapon = 'fists'; msg('You dropped your weapon'); }
  if (cop.active && !cop.down && Math.abs(cop.d - p.d) < SEG * 10) cop.arrest = true;
}
const HOP = 0.55;
function runOver(r) {
  const p = player, f = r.fall;
  p.hop = HOP; p.speed *= 0.88; shake = Math.max(shake, 0.6);
  Snd.hit();
  r.runT = 1.2;
  r.fallFrom = f ? { d: f.rd, x: f.rx } : null;           // thrown again from where the body was
  r.crashDir = f ? f.dir : (p.x > r.x ? -1 : 1);            // the bike stays on the side it lies on
  r.yawFrom = f ? f.yaw : 0;                               // and keeps its spin angle
  r.down = r.cop ? 6 : 4.5;
  r.speed = Math.max(r.speed, p.speed * 0.35);            // the bike gets shoved along too
  r.fall = null;
  msg(`RAN OVER ${r.cop ? 'THE COP' : r.name.toUpperCase()}!`);
}
function knockDown(t, byPlayer) {
  t.down = t.cop ? 6 : 4.5; t.ang = 0; t.crashDir = Math.random() < 0.5 ? -1 : 1; t.speed *= 0.35; t.swing = 0;
  if (!byPlayer) return;
  player.ko++;
  const bonus = t.cop ? 300 : 100;
  raceBonus += bonus;
  msg(`${t.cop ? 'COP' : t.name.toUpperCase()} DOWN! +${money(bonus)}`);
  if (t.weapon && player.weapon === 'fists') {
    player.weapon = t.weapon;
    if (!t.cop) t.weapon = null;
    msg(`You grabbed a ${WEAPONS[player.weapon].name.toUpperCase()}!`);
  }
}
function playerStrike() {
  const p = player, w = WEAPONS[p.weapon];
  let best = null, bd = 99;
  const targets = cop.active ? rivals.concat([cop]) : rivals;
  for (const t of targets) {
    if (t.down > 0 || t.crash > 0 || t.out) continue;
    const dz = t.d - p.d;
    if (dz < -SEG * 1.4 || dz > SEG * 1.6) continue;
    const dx = (t.x - p.x) * p.side;
    if (dx < 0.01 || dx > w.reach) continue;
    const sc = Math.abs(dz) / SEG + dx;
    if (sc < bd) { bd = sc; best = t; }
  }
  if (!best) { Snd.whoosh(); return; }
  if (best.remote) {
    mp.net.send({ t: 'hit', to: best.id, dmg: w.dmg * (0.85 + Math.random() * 0.3), side: p.side });
    Snd.hit(); shake = Math.max(shake, 0.35); best.wob = 0.3;
    targetEnt = best; targetT = 2.5;
    return;
  }
  best.hp -= w.dmg * (0.85 + Math.random() * 0.3);
  best.x += p.side * 0.05; best.wob = 0.3; best.cool = Math.max(best.cool, 0.6);
  Snd.hit(); shake = Math.max(shake, 0.35);
  targetEnt = best; targetT = 2.5;
  if (best.hp <= 0) { best.hp = 0; knockDown(best, true); }
}
function enemyStrike(r) {
  const p = player, w = WEAPONS[r.weapon || 'fists'];
  const gap = r.d - p.d, dx = (p.x - r.x) * r.side;
  if (p.crash > 0 || p.inv > 0 || Math.abs(gap) > SEG * 1.4 || dx < 0.01 || dx > w.reach) return;
  p.hp -= w.dmg * (r.dmgMul || 1);
  p.calm = 0;
  p.x += r.side * 0.06; shake = Math.max(shake, 0.5); flash = 0.25;
  Snd.hit();
  targetEnt = r; targetT = 2.5;
  if (p.hp <= 0) { p.hp = 0; crash(0); }
}
function enemySwing(r, dt) {
  const p = player;
  if (r.cool > 0) r.cool -= dt;
  if (r.swing > 0) {
    r.swing -= dt;
    if (!r.hit && r.swing < 0.17) { r.hit = true; enemyStrike(r); }
    return;
  }
  const reach = WEAPONS[r.weapon || 'fists'].reach, dx = Math.abs(r.x - p.x);
  if (r.cool <= 0 && p.crash <= 0 && p.inv <= 0 && Math.abs(r.d - p.d) < SEG * 1.0 && dx < reach * 0.9 && dx > 0.03) {
    r.swing = 0.42; r.hit = false; r.side = Math.sign(p.x - r.x) || 1; r.cool = 1.8 + Math.random() * 1.8 * (r.calm || 1);
  }
}
function avoidCars(e, tx, dt) {
  for (const c of cars) {
    const dz = wrapDz(c.d, e.d);
    if (dz > 0 && dz < SEG * 12 && Math.abs(c.x - tx) < 0.32) {
      tx = c.x + (c.x > 0 ? -0.42 : 0.42);
      if (dz < SEG * 4 && c.speed < e.speed) e.speed -= BASE_MAX * 0.5 * dt;
    }
  }
  for (const q of peds) {
    const dz = q.cd - e.d;
    if (onRoad(q) && dz > 0 && dz < SEG * 12 && Math.abs(q.x - tx) < 0.2) tx = q.x + (q.x > 0 ? -0.3 : 0.3);
  }
  return clamp(tx, -0.85, 0.85);
}
function downUpdate(e, dt) {
  e.down -= dt;
  e.ang += dt * 6 * e.crashDir * (e.speed / BASE_MAX + 0.3);
  e.speed = Math.max(0, e.speed - BASE_MAX * 1.5 * dt);
  e.d += e.speed * dt;
  if (e.down <= 0) { e.down = 0; e.hp = e.maxhp * 0.6; e.ang = 0; e.x = clamp(e.x, -0.8, 0.8); }
}
function hitByCar(e) {
  for (const c of cars) if (hitsCar(c, e.d, e.x)) return true;
  return false;
}
function updatePlayer(dt) {
  const p = player, seg = segAt(p.d), pct = p.speed / p.max;
  if (p.inv > 0) p.inv -= dt;
  p.calm = (p.calm || 0) + dt;
  if (p.calm > 5 && p.crash <= 0 && p.hp > 0) p.hp = Math.min(100, p.hp + 1.5 * dt);
  if (p.swing > 0) { p.swing -= dt; if (!p.hit && p.swing < 0.17) { p.hit = true; playerStrike(); } }
  if (p.hop > 0) p.hop = Math.max(0, p.hop - dt);
  if (p.crash > 0) {
    p.crash -= dt;
    p.ang += dt * (4 + pct * 6) * p.crashDir;
    p.speed = Math.max(0, p.speed - p.max * 1.4 * dt);
    p.d += p.speed * dt;
    if (p.crash <= 0) {
      if (p.hp <= 0) { p.crash = 0.01; startCut('wasted'); return; }   // keeps lying on the road
      p.crash = 0; p.x = clamp(p.x, -0.8, 0.8); p.speed = 0; p.ang = 0; p.inv = 1.5;
    }
    return;
  }
  const steer = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  p.steer = lerp(p.steer, steer, Math.min(1, dt * 10));
  const dx = dt * 2 * (p.speed > 60 ? Math.max(pct, 0.3) : 0);
  p.x += p.steer * dx;
  p.x -= dx * pct * seg.curve * 0.3;
  const gas = input.gas || (isTouch && !input.brake);
  if (input.brake) p.speed -= p.max * 1.2 * dt;
  else if (gas) p.speed += p.acc * (1 - 0.6 * pct) * dt;
  else p.speed -= p.max * 0.3 * dt;
  // the Gwarko service road is road too
  const svX = ring ? ring.svc[seg.i] / 7 : 0;
  if (p.x > 1.06 || p.x < -1.06 - svX) {
    if (p.speed > p.max * 0.3) p.speed -= p.max * 1.0 * dt;
    shake = Math.max(shake, 0.25 * pct);
    for (const s of seg.hit) if (Math.abs(p.x - s.off) < SPR[s.type].col + 0.05) { crash(20); return; }
  }
  p.x = clamp(p.x, T.river ? -2.1 : -3, 3);                    // stop at the river bank
  if (dip && dip[seg.i] > 0.2) p.x = clamp(p.x, -1.04, 1.04);   // bridge parapets
  if (ring) p.x = clamp(p.x, -1.55 - svX, seg.i < ring.divEnd ? 1.1 : 1.55);   // the shop fronts, and the median kerb on the widened road
  // where the Gwarko service road narrows back into the main road, it carries the rider in with it
  if (svX > 0 && p.x < -1.1) p.x = Math.max(p.x, -(RW_M + ring.svc[seg.i] - 0.6) / 7);
  if (ring && Math.abs(ring.grade[seg.i]) > 0.3) {
    // the walls of the cutting and the flyover parapets; at Gwarko, whichever side of the wall you took
    if (svX > 0 && p.x < -1.1) p.x = clamp(p.x, -(RW_M + ring.svc[seg.i] - 0.6) / 7, -1.3);
    else p.x = clamp(p.x, -1.02, seg.i < ring.divEnd ? 1.1 : 1.02);
  }
  for (const rh of rhinos) {
    const dz = (rh.home * SEG + rh.pos / MZ - p.d) * MZ;
    if (Math.abs(dz) < 2.2 && Math.abs(p.x - rh.side * rh.lane) < 0.3) { crash(25); return; }
  }
  p.speed = clamp(p.speed, 0, p.max);
  p.d += p.speed * dt;
  p.lean = lerp(p.lean, p.steer * 0.32 + seg.curve * pct * 0.05, Math.min(1, dt * 6));
  for (const r of rivals) {
    if (r.down) continue;
    const dz = r.d - p.d;
    if (Math.abs(dz) < SEG * 1.4 && Math.abs(r.x - p.x) < 0.1) {
      const s = Math.sign(p.x - r.x) || 1;
      p.x += s * 0.015; r.x -= s * 0.015;
      if (dz > 0 && p.speed > r.speed) p.speed = r.speed * 0.97;
    }
  }
  // Riding into a downed rider or their bike: hop over it and keep going,
  // and they get knocked down again from wherever they were.
  const downed = cop.active ? rivals.concat([cop]) : rivals;
  for (const r of downed) if (r.runT > 0) r.runT -= dt;
  if (p.hop <= 0 && p.speed > p.max * 0.15) {
    const near = (d, x) => Math.abs(d - p.d) * MZ < 1.3 && Math.abs(x - p.x) * MX < 0.7;
    for (const r of downed) {
      if (r.remote || !(r.down > 0) || r.runT > 0) continue;
      if (near(r.d, r.x) || (r.fall && near(r.fall.rd, r.fall.rx))) { runOver(r); break; }
    }
  }
  if (p.inv > 0) {
    // still shaking off a crash: no damage, but get pushed out of the way
    for (const c of cars) {
      if (!hitsCar(c, p.d, p.x)) continue;
      const side = Math.sign(p.x - c.x) || 1;
      p.x = c.x + side * (c.w + BIKE_HALF_W + 0.05) / MX;
      if (!c.on && wrapDz(c.d, p.d) > 0) p.speed = Math.min(p.speed, c.speed);   // stuck behind it, not through it
    }
  }
  if (p.inv <= 0) {
    for (const c of cars) {
      if (hitsCar(c, p.d, p.x)) { crash(c.on ? 40 : 25); break; }
    }
    for (const q of peds) {
      if (onRoad(q) && q.state !== 'down' && Math.abs(q.cd - p.d) * MZ < 0.9 && Math.abs(q.x - p.x) * MX < 0.55) { crash(15); knockPed(q); break; }
    }
  }
}
function updateRivals(dt) {
  const p = player;
  for (const r of rivals) {
    if (r.wob > 0) r.wob -= dt;
    if (r.remote) continue;
    if (r.down > 0) { downUpdate(r, dt); continue; }
    const seg = segAt(r.d);
    let target = r.top * (1 - Math.min(Math.abs(seg.curve), 6) * 0.012);
    const gap = r.d - p.d;
    if (r.finished !== null) target *= 0.6;
    else if (gap > SEG * 90) target *= 0.9;
    else if (gap < -SEG * 90) target *= 1.12;
    r.speed += (target > r.speed ? BASE_MAX / 5 : -BASE_MAX / 3) * dt;
    r.speed = Math.max(0, r.speed);
    let tx = r.lane;
    if (r.aggro && cpuFights() && p.crash <= 0 && Math.abs(gap) < SEG * 5) tx = p.x + (r.x < p.x ? -0.22 : 0.22);
    tx = avoidCars(r, tx, dt);
    r.x += clamp(tx - r.x, -0.9 * dt, 0.9 * dt);
    r.lean = lerp(r.lean, clamp((tx - r.x) * 3, -0.3, 0.3) + seg.curve * 0.04, Math.min(1, dt * 5));
    r.d += r.speed * dt;
    if (cpuFights()) enemySwing(r, dt);
    if (hitByCar(r)) knockDown(r, false);
    if (r.finished === null && r.d >= finishD) {
      r.finished = raceTime + (state === 'cut' && !mp.active ? cut.t : 0);   // offline the race clock pauses during a scene; in a room hostBots keeps it running
      if (r.bot && mp.active) mp.net.send({ t: 'bfin', id: r.id, status: 'finished', time: r.finished, d: r.d });
    }
  }
}
function updateCop(dt) {
  const p = player, c = cop;
  if (!c.active) {
    if (raceTime >= copNext) {
      Object.assign(c, { active: true, d: p.d - SEG * 80, x: 0, speed: p.speed * 0.9, hp: c.maxhp, down: 0, swing: 0, cool: 2, arrest: false, ang: 0, lean: 0, wob: 0, side: 1, dmgMul: 1 });
      msg('POLICE ON YOUR TAIL!');
    }
    return;
  }
  if (c.wob > 0) c.wob -= dt;
  if (c.down > 0) { downUpdate(c, dt); return; }
  const gap = p.d - c.d;
  let target = gap > SEG * 3 ? p.max * 1.15 : p.speed + (gap - SEG * 0.2) * 1.5;
  if (p.crash > 0) { target = gap > SEG * 1.5 ? p.max * 1.15 : 0; } else c.arrest = false;
  c.speed += clamp(target - c.speed, -BASE_MAX * 1.2 * dt, BASE_MAX / 3 * dt);
  c.speed = Math.max(0, c.speed);
  let tx = gap < SEG * 5 ? p.x + (c.x < p.x ? -0.22 : 0.22) : p.x;
  tx = avoidCars(c, tx, dt);
  c.x += clamp(tx - c.x, -1.1 * dt, 1.1 * dt);
  c.lean = lerp(c.lean, clamp((tx - c.x) * 3, -0.3, 0.3), Math.min(1, dt * 6));
  c.d += c.speed * dt;
  enemySwing(c, dt);
  if (hitByCar(c)) knockDown(c, false);
  if (c.arrest && p.crash > 0 && Math.abs(gap) < SEG * 2) { startCut('busted'); return; }
  if (gap > SEG * 400) { c.active = false; copNext = raceTime + 25; msg('You lost the police'); }
}
// ---------- end-of-race scenes: BUSTED and WRECKED ----------
// A few seconds of drama before the results: the police make you stand with
// your hands up while the camera circles, or the camera rises over your body.
const cut = { kind: null, t: 0, place: 0 };
const CUT_LEN = { busted: 3.8, wasted: 3.6, win: 4.4, second: 4.2, close: 3.8, lose: 4.4 };
const smoke = [];   // tyre smoke from the second-place skid
const sparkle = [];   // silver flakes for second place
const confetti = [];
const steam = [];   // angry puffs over the head of a rider who finished well back
function startCut(kind) {
  if (state !== 'race') return;
  cut.kind = kind; cut.t = 0; state = 'cut';
  input.left = input.right = input.gas = input.brake = false;
  Snd.engine(0, false);
  if (kind === 'busted') Snd.sirenBurst();
  else if (kind === 'win') {
    // victory jingle and a burst of confetti
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => Snd.tone(f, i === 3 ? 0.6 : 0.18, 0.12, 'square'), i * 160));
    confetti.length = 0;
    const cols = ['#ffc83d', '#ff6a1a', '#55d17a', '#3b82ff', '#ff3b8a', '#f6efe6'];
    for (let i = 0; i < 160; i++) confetti.push({ x: Math.random(), y: -Math.random() * 0.6, vx: (Math.random() - 0.5) * 0.15, vy: 0.18 + Math.random() * 0.25, r: Math.random() * 6, vr: (Math.random() - 0.5) * 8, c: cols[i % cols.length], w: 6 + Math.random() * 6 });
  } else if (kind === 'second') {
    // the skid, then a near-miss tag that climbs and falls just short
    Snd.noise(0.9, 0.32, 650);
    [784, 880, 831].forEach((f, i) => setTimeout(() => Snd.tone(f, i === 2 ? 0.5 : 0.16, 0.11, 'square'), 900 + i * 150));
    smoke.length = 0; sparkle.length = 0;
    for (let i = 0; i < 46; i++) sparkle.push({ x: Math.random(), y: -Math.random() * 0.8 - 0.1, vy: 0.08 + Math.random() * 0.1, ph: Math.random() * 6, s: 3 + Math.random() * 4 });
  } else if (kind === 'close') {
    // a short, upbeat two-note tag: good ride, not quite
    [659, 784].forEach((f, i) => setTimeout(() => Snd.tone(f, 0.22, 0.1, 'square'), i * 170));
  } else if (kind === 'lose') {
    // sad trombone, sliding down
    [392, 370, 349, 311].forEach((f, i) => setTimeout(() => Snd.tone(f, i === 3 ? 0.9 : 0.32, 0.12, 'triangle'), i * 330));
    steam.length = 0;
  } else { Snd.crash(); Snd.tone(55, 1.6, 0.25, 'sawtooth'); }
}
function updateCut(dt) {
  cut.t += dt;
  const p = player;
  p.speed = Math.max(0, p.speed - BASE_MAX * ({ win: 0.35, second: 1.4, close: 0.7, lose: 1.0 }[cut.kind] || 2) * dt);
  if (cut.kind === 'second') {
    // smoke off the back tyre while it slides, then the silver flakes drifting down
    if (cut.t < 1.1 && Math.random() < dt * 30) smoke.push({ t: 0, dx: (Math.random() - 0.5) * 0.6, s: 0.7 + Math.random() * 0.6 });
    for (const q of smoke) q.t += dt;
    while (smoke.length && smoke[0].t > 1.4) smoke.shift();
    for (const c of sparkle) { c.y += c.vy * dt; c.ph += dt * 5; }
  }
  if (cut.kind === 'lose') {
    // steam puffs rise from the helmet once the rider has stopped to sulk
    if (cut.t > 0.9 && cut.t < 3.9 && Math.random() < dt * 9) steam.push({ t: 0, side: Math.random() < 0.5 ? -1 : 1, dx: Math.random() * 0.6 + 0.2, s: 0.6 + Math.random() * 0.6 });
    for (const q of steam) q.t += dt;
    while (steam.length && steam[0].t > 1.1) steam.shift();
  }
  p.d += p.speed * dt;
  if (cut.kind === 'win') for (const c of confetti) { c.x += c.vx * dt; c.y += c.vy * dt; c.r += c.vr * dt; }
  if (cut.kind === 'busted') {
    // the officer pulls up alongside and stops
    cop.speed = 0; cop.down = 0;
    cop.d = lerp(cop.d, p.d + SEG * 0.6, Math.min(1, dt * 3));
    cop.x = lerp(cop.x, clamp(p.x + 0.3, -0.9, 0.9), Math.min(1, dt * 3));
  }
  updateRivals(dt);
  updateTraffic(dt);
  updatePeds(dt);
  const g = document.getElementById('game');
  if (cut.kind === 'wasted') g.style.filter = `grayscale(${Math.min(1, cut.t / 1.6).toFixed(2)})`;
  if (cut.t >= CUT_LEN[cut.kind]) {
    const kind = cut.kind === 'busted' ? 'busted' : cut.kind === 'wasted' ? 'wrecked' : 'finished';
    cut.kind = null; state = 'race';
    endRace(kind);
  }
}
// The rider's actions after finishing out of first place.
// second: a skid stop, a fist shaken at the winner, then a facepalm.
// close (3rd): a couple of nods and a wave to the crowd.
// lose (4th and back): head drops, three fists on the tank, then a slow head shake.
const _to = new THREE.Vector3(), _up = new THREE.Vector3(0.3, 1, 0.2);
let thumps = 0;
function finishActions(u) {
  const t = cut.t;
  u.headPosed = true;
  if (cut.kind === 'second') {
    const fz = Math.sign(u.fit.grip.z) || 1;
    if (t < 0.9) { poseArms(u, 0, 0); poseHead(u, 0.05, 0); return; }        // both hands on the bars through the skid
    if (t < 2.6) {
      // a fist shaken up the road at the rider who beat you
      const k = clamp((t - 0.9) / 0.3, 0, 1) * (1 - clamp((t - 2.35) / 0.25, 0, 1));
      _to.set(0.32, 1.5 + Math.sin(t * 16) * 0.07, fz * (0.62 + Math.sin(t * 16) * 0.05));
      poseArms(u, 1, k, _to, _up);
      poseHead(u, -0.05, 0);
      return;
    }
    // then the glove to the visor and a slow shake of the head
    const k = clamp((t - 2.6) / 0.35, 0, 1) * (1 - clamp((t - 3.9) / 0.3, 0, 1));
    _to.set(0.1, 1.5, fz * 0.26);
    poseArms(u, 1, k, _to, _up);
    poseHead(u, 0.32 * k, Math.sin((t - 2.6) * 7) * 0.45 * k);
    return;
  }
  if (cut.kind === 'close') {
    const wave = clamp((t - 0.5) / 0.4, 0, 1) * (1 - clamp((t - 3.2) / 0.4, 0, 1));
    _to.set(0.5 + Math.sin(t * 11) * 0.16, 1.42, 0.12);   // hand up beside the helmet, waving
    poseArms(u, -1, wave, _to, _up);
    const nod = t > 0.3 && t < 1.9 ? 0.18 + Math.sin((t - 0.3) * 8) * 0.18 : 0.08;
    poseHead(u, nod, 0.15 * wave);
    return;
  }
  // lose
  if (t < 0.1) thumps = 0;
  const droop = clamp(t / 0.9, 0, 1) * 0.9;
  if (t > 0.9 && t < 2.7) {
    const f = ((t - 0.9) / 0.6) % 1;
    const up = f < 0.6 ? f / 0.6 : 1 - (f - 0.6) / 0.15;   // raise slowly, slam down fast
    _to.set(0.24 - 0.14 * (1 - clamp(up, 0, 1)), 0.92 + 0.46 * clamp(up, 0, 1), 0.16);
    poseArms(u, 1, 1, _to, _up);
    const n = Math.floor((t - 0.9) / 0.6 + 0.25);
    if (n > thumps && n <= 3) { thumps = n; Snd.tone(70, 0.12, 0.3, 'square'); shake = Math.max(shake, 0.15); }
    poseHead(u, droop, 0);
  } else {
    poseArms(u, 0, 0);
    const shakeK = clamp((t - 2.7) / 0.3, 0, 1) * (1 - clamp((t - 4.0) / 0.4, 0, 1));
    poseHead(u, t < 2.7 ? droop : 0.55, Math.sin((t - 2.7) * 9) * 0.7 * shakeK);
  }
}
// Tyre smoke behind the sliding bike, drawn on the HUD at the back wheel's screen position.
function drawSmoke(k2) {
  if (!smoke.length || !player.mesh) return;
  trackPos(player.d, player.x, _a);
  _hp.set(player.mesh.position.x - Math.sin(_a.h) * 0.8, player.mesh.position.y + 0.25, player.mesh.position.z + Math.cos(_a.h) * 0.8);
  _hp.project(camera);
  if (_hp.z > 1) return;
  const x = (_hp.x * 0.5 + 0.5) * W, y = (-_hp.y * 0.5 + 0.5) * H;
  hctx.fillStyle = '#e9e7e3';
  for (const q of smoke) {
    // thin wisps rolling out to the side of the bike, so the rider stays in view
    const f = q.t / 1.4, r = (6 + 22 * f) * q.s * k2;
    hctx.globalAlpha = 0.45 * (1 - f);
    hctx.beginPath(); hctx.arc(x + (90 + q.dx * 80) * f * k2, y + 6 * k2 - 18 * f * k2, r, 0, Math.PI * 2); hctx.fill();
  }
}
// Angry steam over the helmet, drawn on the HUD at the head's screen position.
const _hp = new THREE.Vector3();
function drawSteam(k2) {
  const u = player.mesh && player.mesh.userData, head = u && u.bones && u.bones.Head;
  if (!head || !steam.length) return;
  head.getWorldPosition(_hp);
  _hp.y += 0.08;
  _hp.project(camera);
  if (_hp.z > 1) return;
  const x = (_hp.x * 0.5 + 0.5) * W, y = (-_hp.y * 0.5 + 0.5) * H;
  hctx.lineWidth = 3 * k2; hctx.strokeStyle = '#6f6a63'; hctx.fillStyle = '#f7f4ef';
  for (const q of steam) {
    const f = q.t / 1.1, r = (14 + 30 * f) * q.s * k2;
    hctx.globalAlpha = 0.95 * (1 - f * f);
    hctx.beginPath();
    hctx.arc(x + q.side * (40 + 60 * f * q.dx) * k2, y - 80 * f * k2, r, 0, Math.PI * 2);
    hctx.fill(); hctx.stroke();
  }
  hctx.globalAlpha = 1;
}
// Pose the player and the officer during the arrest. Returns true if it did.
function cutPose(e, u) {
  const kind = cut.kind || (state === 'results' ? cut.last : null);   // hold the pose behind the results
  if (kind !== 'busted' || (e !== player && e !== cop)) return false;
  u.lean.rotation.set(0, 0, 0); u.lean.position.x = 0;
  if (e.fall) e.fall = null;
  // both get off on the side facing each other: you step right, the officer steps left
  const you = e === player, k = cut.kind ? Math.min(1, cut.t / 0.6) : 1;
  poseFallen(u, { stage: you ? 'handsup' : 'stand', x: (you ? -0.75 : 0.75) * k, z: 0.1, yaw: (you ? -1 : 1) * Math.PI / 2 * k });
  return true;
}
function update(dt) {
  // music for the road while racing, quieter on the results and pause screens
  const racing = state === 'race' || state === 'countdown' || state === 'cut';
  Snd.tune(racing || state === 'results' || state.startsWith('paused') ? T.id : null, racing ? 1 : 0.45);
  // the siren, softer the further back the police are
  const copNear = state === 'race' && cop.active && !(cop.down > 0) ? clamp(1 - (player.d - cop.d) / (SEG * 160), 0.2, 1) : 0;
  Snd.sirenLevel(copNear);
  frame++;
  if (shake > 0) shake = Math.max(0, shake - dt * 3);
  if (flash > 0) flash -= dt;
  for (let i = msgs.length - 1; i >= 0; i--) { msgs[i].t -= dt; if (msgs[i].t <= 0) msgs.splice(i, 1); }
  if (targetT > 0) targetT -= dt;
  if (state === 'attract') {
    player.d += player.speed * dt;
    if (player.d > finishD - SEG * 200) player.d = startD;
    const sg = segAt(player.d);
    player.x = lerp(player.x, clamp(-sg.curve * 0.08, -0.5, 0.5), Math.min(1, dt));
    player.lean = lerp(player.lean, sg.curve * 0.05, Math.min(1, dt * 3));
    updateTraffic(dt);
    updatePeds(dt);
    Snd.engine(0, false);
    return;
  }
  if (state === 'countdown') {
    count -= dt;
    const n = Math.ceil(count);
    if (n < lastBeep && n >= 0) { lastBeep = n; Snd.beep(n === 0); }
    Snd.engine(0.15 + (input.gas || isTouch ? 0.2 : 0), true);
    if (count <= 0) { state = 'race'; msg('GO!'); }
    return;
  }
  if (state === 'cut') { updateCut(dt); hostBots(dt); return; }
  if (state !== 'race') { Snd.engine(0, false); if (state === 'results') hostBots(dt); return; }
  raceTime += dt;
  updatePlayer(dt);
  if (state !== 'race') return;
  if (mp.active) mpTick(dt);
  updateRivals(dt);
  updateTraffic(dt);
  updatePeds(dt);
  updateCop(dt);
  if (state !== 'race') return;
  Snd.engine(player.speed / player.max, player.crash <= 0);
  if (player.d >= finishD) {
    const place = standings().findIndex(r => r.me) + 1;
    cut.place = place;
    if (mp.active) endRace('finished');
    else startCut(place === 1 ? 'win' : place === 2 ? 'second' : place <= 3 ? 'close' : 'lose');   // 2nd: a skid and a shaken fist; 3rd: a nod and a wave; further back: frustration
  }
}

// ---------- results ----------
function standings() {
  const all = rivals.map(r => ({ name: r.name, d: r.d, fin: r.finished, me: false }));
  all.push({ name: 'You', d: player.d, fin: player.d >= finishD ? raceTime : null, me: true });
  all.sort((a, b) => {
    if (a.fin !== null && b.fin !== null) return a.fin - b.fin;
    if (a.fin !== null) return -1;
    if (b.fin !== null) return 1;
    return b.d - a.d;
  });
  return all;
}
function endRace(kind) {
  if (raceOver) return;
  if (mp.active) {
    raceOver = true; state = 'results'; mp.myStatus = kind;
    Snd.engine(0, false);
    mp.net.send({ t: 'finish', status: kind, time: raceTime, d: player.d });
    showMpResults(null);
    return;
  }
  raceOver = true; state = 'results';
  Snd.engine(0, false);
  const table = standings(), place = table.findIndex(r => r.me) + 1;
  let prize = 0, cost = 0, title, line;
  if (kind === 'finished') {
    prize = T.prize[place - 1] || 0;
    title = place === 1 ? 'You won!' : `You finished ${ordinal(place)}`;
    line = place <= 3 ? 'Top 3. Prize money is yours.' : 'Finish in the top 3 to earn prize money and unlock the next road.';
    if (place <= 3) {
      save.unlocked = Math.max(save.unlocked, Math.min(trackIdx + 1, TRACKS.length - 1));
      if (trackIdx === TRACKS.length - 1) line = 'You conquered every road in Nepal.';
    }
    const prev = save.best[T.id];
    if (!prev || place < prev) save.best[T.id] = place;
  } else if (kind === 'wrecked') {
    cost = 200; title = 'Wrecked!'; line = `Your bike is scrap. Repairs cost ${money(cost)}.`;
  } else {
    cost = 400; title = 'Busted!'; line = `The traffic police caught you. Fine: ${money(cost)}.`;
  }
  const total = prize + raceBonus - cost;
  save.cash = Math.max(0, save.cash + total);
  persist();
  document.getElementById('resTitle').textContent = title;
  document.getElementById('resLine').innerHTML =
    `${line}<br>Prize ${money(prize)} &middot; Knockdowns ${player.ko} (+${money(raceBonus)})${cost ? ` &middot; Costs -${money(cost)}` : ''}<br>Total <b class="cash">${total >= 0 ? '+' : ''}${money(total)}</b> &middot; Cash ${money(save.cash)}`;
  const tb = document.getElementById('resTable');
  tb.innerHTML = '';
  table.forEach((r, i) => {
    const tr = document.createElement('tr');
    if (r.me) tr.className = 'me';
    const status = r.fin !== null ? fmtTime(r.fin) : (r.me && kind !== 'finished' ? (kind === 'wrecked' ? 'Wrecked' : 'Busted') : 'Racing');
    tr.innerHTML = `<td>${i + 1}</td><td>${r.name}</td><td style="text-align:right">${status}</td>`;
    tb.appendChild(tr);
  });
  const bt = document.getElementById('resButtons');
  bt.innerHTML = '';
  const add = (labelText, fn, primary) => {
    const b = document.createElement('button'); b.textContent = labelText; if (primary) b.className = 'primary';
    b.addEventListener('click', fn); bt.appendChild(b);
  };
  const canNext = kind === 'finished' && place <= 3 && trackIdx < TRACKS.length - 1;
  if (canNext) add('Next road', () => startRace(trackIdx + 1), true);
  add('Race again', () => startRace(trackIdx), !canNext);
  add('Garage', () => { startAttract(); showScreen('garage'); });
  add('Menu', () => { startAttract(); showScreen('menu'); });
  setTimeout(() => showScreen('results'), 700);
}

// ---------- 3D sync and render ----------
const _a = { x: 0, y: 0, z: 0, h: 0 }, _b = { x: 0, y: 0, z: 0, h: 0 }, _c = { x: 0, y: 0, z: 0, h: 0 };
// Seconds for each part of a fall; whatever time is left over is spent lying down.
const FALL = { tumble: 0.7, getup: 0.5, walk: 1.0, lift: 0.6, mount: 0.25 };
// A downed rider comes off the bike: thrown and tumbling, lying on the road,
// getting up, walking back, lifting the bike and climbing on. Driven by the
// crash / knockdown timer, so it also works for remote riders. Returns true
// while the rider is off the bike.
function updateFall(e, u, dt) {
  const left = Math.max(e.crash || 0, e.down || 0);
  if (left <= 0) { if (e.fall) { e.fall = null; attachRider(u); } return false; }
  let f = e.fall;
  if (f && left > f.last + 0.05) f = null;                // a new fall began before the last one ended
  if (!f) {
    const from = e.fallFrom || { d: e.d, x: e.x };
    const yaw0 = e.yawFrom || 0;
    e.fallFrom = e.yawFrom = null;
    f = e.fall = { total: left, bd0: e.d, d0: from.d, x0: from.x, rd: from.d, rx: from.x, v: Math.max(e.speed * 1.1, BASE_MAX * 0.3), dir: e.crashDir || 1, yaw: yaw0, yaw0, w0: null, walked: 0, face: 0 };
  }
  f.last = left;
  const T = f.total;
  let tt = Math.max(0, T - left);
  const tMount = T - FALL.mount, tLift = tMount - FALL.lift, tWalk = tLift - FALL.walk, tGet = Math.max(0.3, tWalk - FALL.getup);
  const tTumble = Math.min(FALL.tumble, tGet);
  const sideX = e.x - f.dir * 0.1, sideD = e.d;          // stand beside the bike, away from the side it lies on
  let stage, k = 0;
  const dying = e === player && e.hp <= 0;
  if (dying) {
    tt = Math.min(tt, tGet - 0.01);                        // freeze on the ground: thrown, then lying still
  }
  if (tt < tGet) {
    // the body slides further than the bike; worked out from the crash clock, not frame time
    const acc = BASE_MAX * 0.9, tc = Math.min(tt, f.v / acc), dist = f.v * tc - 0.5 * acc * tc * tc;
    f.rd = f.d0 + dist;
    f.rx = clamp(f.x0 + f.dir * 0.3 * dist / BASE_MAX, -1.15, 1.15);
    stage = tt < tTumble ? 'tumble' : 'lie'; k = tt / tTumble;
  } else if (tt < tWalk) {
    stage = 'getup'; k = (tt - tGet) / Math.max(0.01, tWalk - tGet);
    f.face = Math.atan2(-(sideX - f.rx) * MX, (sideD - f.rd) * MZ);
  } else if (tt < tLift) {
    if (!f.w0) f.w0 = { d: f.rd, x: f.rx };
    k = (tt - tWalk) / FALL.walk;
    const sm = k * k * (3 - 2 * k), nd = f.w0.d + (sideD - f.w0.d) * sm, nx = f.w0.x + (sideX - f.w0.x) * sm;
    const mx = -(nx - f.rx) * MX, mz = (nd - f.rd) * MZ;
    if (mx * mx + mz * mz > 1e-6) f.face = Math.atan2(mx, mz);
    f.walked += Math.hypot(mx, mz);
    f.rd = nd; f.rx = nx; stage = 'walk';
  } else if (tt < tMount) {
    f.rd = sideD; f.rx = sideX; stage = 'lift'; k = (tt - tLift) / FALL.lift;
    f.face = -f.dir * Math.PI / 2;                       // turn to face the bike
  } else stage = 'mount';
  // the bike: slides and spins while moving, then is lifted upright
  const up = stage === 'mount' ? 1 : stage === 'lift' ? k * k * (3 - 2 * k) : 0;
  if (up === 0) f.yaw = f.yaw0 + 3 * f.dir * (e.d - f.bd0) / BASE_MAX;  // spins while it slides
  else f.yaw = Math.atan2(Math.sin(f.yaw), Math.cos(f.yaw)) * (1 - up);
  u.lean.rotation.set(0, f.yaw, f.dir * 1.35 * (1 - up));
  u.lean.position.x = 0;
  if (stage === 'mount') { attachRider(u); return true; }
  poseFallen(u, { stage, k, x: -(f.rx - e.x) * MX, z: (f.rd - e.d) * MZ, yaw: f.face, walk: f.walked / 0.75 * Math.PI, dir: f.dir });
  return true;
}
function poseBike(e, isPlayer, dt = STEP) {
  const m = e.mesh;
  if (!m) return;
  m.visible = (isPlayer || (e.d - player.d > -620 && e.d - player.d < SEG * 350)) && (e !== cop || cop.active);
  if (!m.visible) return;
  trackPos(e.d, e.x, _a);
  m.position.set(_a.x, groundUnder(e.d, e.x) + 0.03, _a.z);   // off the road the ground can fall away
  m.rotation.set(roadPitch(e.d), -_a.h, 0, 'YXZ');
  const hk = e.hop > 0 ? 1 - e.hop / HOP : -1;
  if (hk >= 0) m.position.y += Math.sin(hk * Math.PI) * 0.55;   // hopping over a downed bike
  const u = m.userData, down = (e.crash || 0) > 0 || (e.down || 0) > 0;
  if (u.glb && cutPose(e, u)) return;
  if (u.glb && updateFall(e, u, dt)) return;
  if (down) { u.lean.rotation.set(0, e.ang * 0.4, clamp(e.crashDir * 1.35, -1.4, 1.4)); u.lean.position.x = Math.sin(e.ang) * 0.4; }
  else if (isPlayer && cut.kind === 'win') {
    // celebration wheelie: the front lifts while the rear tyre stays on the road
    const w = 0.42 * Math.min(1, cut.t / 0.7) * (1 - Math.max(0, cut.t - 3.4));
    u.lean.rotation.set(w, 0, 0); u.lean.position.set(0, 0.55 * Math.sin(w), 0.55 * (1 - Math.cos(w)));
  }
  else if (isPlayer && cut.kind === 'second') {
    const k = clamp(cut.t / 0.9, 0, 1), e = k * k * (3 - 2 * k);
    u.lean.rotation.set(0, 0.62 * e, -0.16 * Math.sin(Math.PI * k) - 0.07 * e); u.lean.position.set(0, 0, 0);
  }
  else if (isPlayer && (cut.kind === 'close' || cut.kind === 'lose')) {
    // rolled to a stop with a foot down: the bike rests a little to the left
    const k = clamp((cut.t - 0.4) / 0.6, 0, 1);
    u.lean.rotation.set(0, 0, 0.09 * k); u.lean.position.set(0, 0, 0);
  }
  else { u.lean.rotation.set(hk >= 0 ? Math.sin(hk * Math.PI * 2) * 0.14 : 0, 0, -(e.lean || 0) + (e.wob > 0 ? Math.sin(e.wob * 50) * 0.08 : 0)); u.lean.position.set(0, 0, 0); }
  const spin = (e.d * MZ) / 0.3;
  if (u.glb) {
    for (const w of u.wheels) w.o.rotation.x = w.rest + spin;
    const swinging = !down && e.swing > 0;
    const k = swinging ? Math.sin(clamp(1 - e.swing / 0.36, 0, 1) * Math.PI) : 0;
    if (isPlayer && cut.kind === 'win') poseArms(u, 1, Math.min(1, cut.t / 0.5));   // fist in the air
    else if (isPlayer && (cut.kind === 'second' || cut.kind === 'close' || cut.kind === 'lose')) finishActions(u);
    else poseArms(u, swinging ? e.side : 0, k);
    if (u.headPosed && !(isPlayer && (cut.kind === 'second' || cut.kind === 'close' || cut.kind === 'lose'))) { poseHead(u, 0, 0); u.headPosed = false; }
    const w = e.weapon || 'fists';
    for (const kind in u.weapons) for (const sd of ['L', 'R']) u.weapons[kind][sd].visible = swinging && k > 0.05 && kind === w && (sd === 'L' ? -1 : 1) === e.side;
    if (u.tail) u.tail.emissive.set(isPlayer && input.brake ? '#ff2010' : '#3a0000');
    if (u.flat && u.flat.children.length) {
      // road lights pull in a little while leaning into a turn, staying flat on the road
      const k = 1 - Math.min(0.25, Math.abs(e.lean || 0) * 0.8);
      u.flat.scale.set(k, 1, 0.92 + 0.08 * k);
    }
    if (u.trails && u.trails.length) {
      // light trails stretch out behind the bike as it speeds up
      const len = clamp(e.speed / BASE_MAX - 0.15, 0, 1.2) * 3.4;
      for (const t of u.trails) { t.visible = len > 0.05; t.scale.z = Math.max(0.01, len); }
    }
    if (u.light) { const on = (frame >> 3) % 2; u.light.color.set(on ? '#ff2b2b' : '#2b6bff'); u.light.emissive.set(on ? '#ff2b2b' : '#2b6bff'); }
    return;
  }
  for (const w of u.wheels) w.rotation.x = -spin;
  for (const s of [-1, 1]) {
    const a = u.arms[s];
    const swinging = !down && e.swing > 0 && e.side === s;
    const k = swinging ? Math.sin(clamp(1 - e.swing / 0.36, 0, 1) * Math.PI) : 0;
    a.pivot.rotation.set(k * 0.9, -s * k * 1.5, -s * k * 0.5);
    const w = e.weapon || 'fists';
    a.club.visible = swinging && w === 'club'; a.chain.visible = swinging && w === 'chain'; a.baton.visible = swinging && w === 'baton';
  }
  if (u.tail) u.tail.material.emissive.set(isPlayer && input.brake ? '#ff2010' : '#300000');
  if (u.light) { const on = (frame >> 3) % 2; u.light.material.color.set(on ? '#ff2b2b' : '#2b6bff'); u.light.material.emissive.set(on ? '#ff2b2b' : '#2b6bff'); }
}
function sync3D(dt) {
  const p = player;
  for (const c of cars) {
    const dz = wrapDz(c.d, p.d);
    c.mesh.visible = dz > -SEG * 60 && dz < Math.min(SEG * 650, ((T.carView || T.fogFar) + 40) / MZ);   // hidden in the fog beyond that
    if (!c.mesh.visible) continue;
    trackPos(mod(c.d, L), c.x, _a);
    c.mesh.position.set(_a.x, _a.y + 0.03, _a.z);
    c.mesh.rotation.set(roadPitch(mod(c.d, L)) * (c.on ? -1 : 1), -_a.h + (c.on ? Math.PI : 0), 0, 'YXZ');
    if (c.mesh.userData.roll) c.mesh.userData.roll(Math.abs(c.speed) * MZ * dt);
  }
  poseBike(p, true, dt);
  for (const r of rivals) poseBike(r, false, dt);
  poseBike(cop, false, dt);
  syncPeds();
  for (const rh of rhinos) {
    const dz = rh.home * SEG + rh.pos / MZ - p.d;
    rh.g.visible = dz > -SEG * 60 && dz < (T.fogFar + 20) / MZ;
    if (rh.g.visible) stepRhino(rh, dt, rhinoAt, SEG, MZ);
  }
  if (riverFlow) riverFlow.offset.y -= dt * 0.035;   // the Narayani flowing downstream
  for (const dr of deer) {
    const dz = dr.home * SEG + dr.z / MZ - p.d;
    dr.g.visible = dz > -SEG * 40 && dz < Math.min(320, T.fogFar) / MZ;
    if (dr.g.visible) stepDeer(dr, dt, rhinoAt, SEG, MZ, MX, p.d);
  }

  // chase camera
  camX = lerp(camX, p.x, Math.min(1, dt * 4));
  const back = state === 'attract' ? 1100 : 760;
  // out on the Gwarko service road the camera follows the rider all the way over, beside the wall
  const sv = clamp((-camX - 1.1) / 0.4, 0, 1), fa = lerp(0.85, 1, sv), fb = lerp(0.5, 1, sv);
  trackPos(p.d - back, camX * fa, _a);
  trackPos(p.d + 2200, camX * fb, _b);
  trackPos(p.d, camX * fa, _c);
  if (camX * fa < -1.16) _b.y = trackPos(p.d + 2200, camX * fa, _cl).y;   // down on the service road, look along it
  const sx = shake > 0 ? (Math.random() - 0.5) * shake * 0.4 : 0, sy = shake > 0 ? (Math.random() - 0.5) * shake * 0.3 : 0;
  camera.position.set(_a.x + sx, Math.max(_a.y, _c.y) + 2.05 + sy, _a.z);
  camera.lookAt(_b.x, _b.y + 1.0, _b.z);
  const fovT = window.__abFov || 64 + (p.speed / BASE_MAX) * 10;   // __abFov: debug zoom for model checks
  if (Math.abs(camera.fov - fovT) > 0.1) { camera.fov = lerp(camera.fov, fovT, Math.min(1, dt * 2)); camera.updateProjectionMatrix(); }

  if (state === 'cut' || (state === 'results' && cut.last)) cutCamera(dt);
  if (window.__abCam && p.mesh) { // debug orbit camera for model checks
    const c = window.__abCam, ref = c.target || p.mesh, v = ref.localToWorld(new THREE.Vector3(c.x, c.y, c.z));   // target: any object to inspect
    camera.position.copy(v); camera.lookAt(ref.localToWorld(new THREE.Vector3(0, c.ly || 0.9, 0)));
  }
  sky.position.copy(camera.position);
  const an = mountains.userData.anchor;
  if (an) mountains.position.set(an.x, groundY, an.z);
  else mountains.position.set(camera.position.x, groundY, camera.position.z);
  sun.position.set(_c.x - 40, _c.y + 80, _c.z + 30);
  sun.target.position.set(_c.x, _c.y, _c.z);
  const pc = Math.floor(p.d / SEG / CHUNK), ahead = Math.ceil(T.fogFar / (CHUNK * SEGM)) + 1;
  chunks.forEach((list, i) => { if (!list) return; const v = i >= pc - 1 && i <= pc + ahead; for (const m of list) m.visible = v; });
  if (water) { const k = T.lake ? 0.2 : 1; water.material.map.offset.y -= dt * 0.08 * k; water.material.map.offset.x += dt * 0.02 * k; }
  if (lakeLife) lakeLife.step(dt, camera.position);
  if (ringLife) ringLife.step(dt, camera.position);
  if (muLife) muLife.step(dt);
}

// ---------- HUD ----------
function txt(s, x, y, size, colr, align, stroke) {
  hctx.font = `900 ${size}px "Segoe UI", Arial, sans-serif`;
  hctx.textAlign = align || 'left'; hctx.textBaseline = 'top';
  hctx.lineWidth = Math.max(2, size / 7); hctx.strokeStyle = stroke || 'rgba(0,0,0,0.75)'; hctx.lineJoin = 'round';
  hctx.strokeText(s, x, y); hctx.fillStyle = colr; hctx.fillText(s, x, y);
}
function hpBar(x, y, w, h, v, max, colr) {
  hctx.fillStyle = 'rgba(0,0,0,0.55)'; hctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  hctx.fillStyle = '#3a2f27'; hctx.fillRect(x, y, w, h);
  hctx.fillStyle = colr; hctx.fillRect(x, y, w * clamp(v / max, 0, 1), h);
}
const _nv = new THREE.Vector3();
// Analog speedometer: needle, ticks, a coloured arc up to the current speed,
// digital readout and gear. Bottom right on desktop; top right on touch
// screens, where the bottom corners hold the controls.
let speedoV = 0;
function drawSpeedo() {
  const cs = W / innerWidth;                       // canvas pixels per CSS pixel
  const r = (isTouch ? 58 : 72) * cs * clamp(innerHeight / 600, 0.8, 1.25);   // dial radius
  const cx = W - r - (isTouch ? 16 : 22) * cs;
  const cy = isTouch ? 132 * cs + r * 0.2 : H - r - 18 * cs;
  const kmh = Math.max(0, player.speed / BASE_MAX * 150);
  speedoV += (kmh - speedoV) * 0.25;
  const top = Math.ceil((player.max / BASE_MAX * 150 + 10) / 20) * 20;
  const a0 = Math.PI * 0.75, span = Math.PI * 1.5;   // 240 degree sweep, open at the bottom
  const ang = v => a0 + span * clamp(v / top, 0, 1);
  const g = hctx;
  g.save();
  // dial face
  const face = g.createRadialGradient(cx, cy - r * 0.3, r * 0.1, cx, cy, r);
  face.addColorStop(0, 'rgba(48,42,38,0.88)'); face.addColorStop(1, 'rgba(12,10,9,0.88)');
  g.fillStyle = face; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
  g.lineWidth = Math.max(2, r * 0.035); g.strokeStyle = 'rgba(255,255,255,0.28)'; g.stroke();
  // speed arc
  g.lineCap = 'round';
  g.lineWidth = r * 0.09; g.strokeStyle = 'rgba(255,255,255,0.1)';
  g.beginPath(); g.arc(cx, cy, r * 0.8, a0, a0 + span); g.stroke();
  if (speedoV > 0.5) {
    const arc = g.createLinearGradient(cx - r, cy, cx + r, cy);
    arc.addColorStop(0, '#55d17a'); arc.addColorStop(0.55, '#ffc83d'); arc.addColorStop(1, '#ff4d2d');
    g.strokeStyle = arc; g.beginPath(); g.arc(cx, cy, r * 0.8, a0, ang(speedoV)); g.stroke();
  }
  // ticks and numbers; the red zone is the last 15 percent
  g.lineCap = 'butt';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `800 ${Math.round(r * 0.15)}px Arial, sans-serif`;
  for (let v = 0; v <= top; v += 10) {
    const a = ang(v), major = v % 20 === 0, red = v >= top * 0.85;
    const r1 = r * (major ? 0.58 : 0.63), r2 = r * 0.7;
    g.strokeStyle = red ? '#ff4d2d' : 'rgba(246,239,230,0.85)'; g.lineWidth = Math.max(1, r * (major ? 0.03 : 0.015));
    g.beginPath(); g.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); g.stroke();
    if (major && (top <= 160 || v % 40 === 0)) {
      g.fillStyle = red ? '#ff6a4d' : 'rgba(246,239,230,0.8)';
      g.fillText(String(v), cx + Math.cos(a) * r * 0.44, cy + Math.sin(a) * r * 0.44);
    }
  }
  // gear, under the needle
  const gear = speedoV < 3 ? 'N' : String(1 + Math.min(5, Math.floor(speedoV / top * 6.4)));
  g.fillStyle = '#ffc83d'; g.font = `900 ${Math.round(r * 0.16)}px Arial, sans-serif`;
  g.fillText(gear, cx, cy - r * 0.3);
  // needle
  const na = ang(speedoV);
  g.shadowColor = '#ff6a1a'; g.shadowBlur = r * 0.12;
  g.strokeStyle = '#ff6a1a'; g.lineWidth = Math.max(2, r * 0.045); g.lineCap = 'round';
  g.beginPath(); g.moveTo(cx - Math.cos(na) * r * 0.12, cy - Math.sin(na) * r * 0.12); g.lineTo(cx + Math.cos(na) * r * 0.74, cy + Math.sin(na) * r * 0.74); g.stroke();
  g.shadowBlur = 0;
  g.fillStyle = '#2a2420'; g.beginPath(); g.arc(cx, cy, r * 0.1, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#ff6a1a'; g.lineWidth = Math.max(1, r * 0.025); g.stroke();
  // digital readout and gear
  g.fillStyle = '#f6efe6'; g.font = `900 ${Math.round(r * 0.34)}px Arial, sans-serif`;
  g.fillText(String(Math.round(speedoV)), cx, cy + r * 0.42);
  g.fillStyle = 'rgba(246,239,230,0.65)'; g.font = `700 ${Math.round(r * 0.12)}px Arial, sans-serif`;
  g.fillText('km/h', cx, cy + r * 0.66);
  g.restore();
}
function drawHUD() {
  hctx.clearRect(0, 0, W, H);
  if (flash > 0) { hctx.fillStyle = `rgba(255,40,30,${Math.min(0.35, flash)})`; hctx.fillRect(0, 0, W, H); }
  if (state === 'attract') return;
  const k = Math.min(W / 960, H / 540), pad = 14 * k;
  const tbl = standings(), place = tbl.findIndex(r => r.me) + 1;
  txt(ordinal(place), pad, pad, 44 * k, '#ffc83d');
  txt(`/ ${rivals.length + 1}`, pad + 74 * k, pad + 16 * k, 20 * k, '#f6efe6');
  const togo = Math.max(0, (finishD - player.d) * MZ / 1000);
  txt(`${togo.toFixed(1)} km to go`, pad, pad + 50 * k, 17 * k, '#f6efe6');
  hpBar(pad, pad + 76 * k, 170 * k, 12 * k, player.hp, 100, player.hp > 35 ? '#55d17a' : '#ff4d4d');
  txt(WEAPONS[player.weapon].name.toUpperCase(), pad, pad + 94 * k, 14 * k, '#f6efe6');
  const rx = W - 66 * (W / innerWidth);
  txt(fmtTime(raceTime), rx, pad, 26 * k, '#f6efe6', 'right');
  txt(`+${money(raceBonus)}`, rx, pad + 32 * k, 14 * k, '#f6efe6', 'right');
  drawSpeedo();
  const bw = Math.min(W * 0.36, 360 * k), bx = W / 2 - bw / 2, by = pad + 6 * k;
  hctx.fillStyle = 'rgba(0,0,0,0.5)'; hctx.fillRect(bx, by, bw, 8 * k);
  const prog = d => clamp((d - startD) / (finishD - startD), 0, 1);
  for (const r of rivals) { hctx.fillStyle = r.helmet; hctx.fillRect(bx + bw * prog(r.d) - 2 * k, by - 3 * k, 4 * k, 14 * k); }
  if (cop.active) { hctx.fillStyle = (frame >> 3) % 2 ? '#ff2b2b' : '#2b6bff'; hctx.fillRect(bx + bw * prog(cop.d) - 2 * k, by - 3 * k, 4 * k, 14 * k); }
  hctx.fillStyle = '#ff6a1a'; hctx.fillRect(bx + bw * prog(player.d) - 4 * k, by - 6 * k, 8 * k, 20 * k);
  txt(T.name.toUpperCase(), W / 2, by + 16 * k, 12 * k, '#f6efe6', 'center');
  if (mp.active) {
    for (const r of rivals) {
      if (!r.remote || !r.mesh || !r.mesh.visible) continue;
      const dist = camera.position.distanceTo(r.mesh.position);
      if (dist > 160) continue;
      _nv.copy(r.mesh.position); _nv.y += 2.4; _nv.project(camera);
      if (_nv.z > 1) continue;
      txt(r.name, (_nv.x * 0.5 + 0.5) * W, (-_nv.y * 0.5 + 0.5) * H, Math.max(12 * k, 22 * k * Math.min(1, 30 / dist)), r.helmet, 'center');
    }
  }
  if (targetEnt && targetT > 0) {
    txt(targetEnt.cop ? 'POLICE' : targetEnt.name.toUpperCase(), W / 2, by + 36 * k, 15 * k, targetEnt.down ? '#999' : '#f6efe6', 'center');
    hpBar(W / 2 - 80 * k, by + 56 * k, 160 * k, 9 * k, targetEnt.hp, targetEnt.maxhp, '#ff6a1a');
  }
  if (cop.active && !cop.down) {
    const gap = player.d - cop.d;
    if (gap > 0 && gap < SEG * 60 && (frame >> 4) % 2) txt('POLICE BEHIND', W / 2, H * 0.2, 20 * k, '#ff4d4d', 'center');
  }
  msgs.forEach((m, i) => {
    hctx.globalAlpha = clamp(m.t * 2, 0, 1);
    txt(m.text, W / 2, H * 0.27 + i * 34 * k, 28 * k, '#ffc83d', 'center');
    hctx.globalAlpha = 1;
  });
  if (state === 'cut') {
    const a = clamp((cut.t - 0.3) / 0.6, 0, 1), k2 = Math.min(W / 960, H / 540);
    hctx.globalAlpha = a;
    if (cut.kind === 'win') {
      hctx.globalAlpha = 1;
      for (const c of confetti) {
        if (c.y > 1.05) continue;
        hctx.save(); hctx.translate(c.x * W, c.y * H); hctx.rotate(c.r);
        hctx.fillStyle = c.c; hctx.fillRect(-c.w * k2 / 2, -c.w * k2 / 4, c.w * k2, c.w * k2 / 2);
        hctx.restore();
      }
      hctx.globalAlpha = a;
      txt('YOU WIN!', W / 2, H * 0.26, 100 * k2, '#ffc83d', 'center');
      txt(T.name.toUpperCase(), W / 2, H * 0.26 + 70 * k2, 26 * k2, '#f6efe6', 'center');
    } else if (cut.kind === 'second') {
      drawSmoke(k2);
      hctx.globalAlpha = 1;
      for (const c of sparkle) {
        if (c.y < -0.05 || c.y > 1.05) continue;
        const tw = 0.5 + 0.5 * Math.sin(c.ph), r = c.s * k2 * (0.6 + 0.6 * tw);
        hctx.fillStyle = tw > 0.7 ? '#ffffff' : '#c9ced6';
        hctx.beginPath();
        hctx.moveTo(c.x * W, c.y * H - r * 1.6); hctx.lineTo(c.x * W + r * 0.45, c.y * H); hctx.lineTo(c.x * W, c.y * H + r * 1.6); hctx.lineTo(c.x * W - r * 0.45, c.y * H);
        hctx.fill();
      }
      const pop = 1 + 0.25 * Math.max(0, 1 - Math.abs(cut.t - 1.0) / 0.25);   // the number lands with a bump as the skid ends
      hctx.globalAlpha = clamp((cut.t - 0.75) / 0.3, 0, 1);
      const fs = 104 * k2 * pop, y0 = H * 0.24, sh = ((cut.t - 1.2) / 1.1) % 1.6;
      const gr = hctx.createLinearGradient(W / 2 - fs * 1.2, 0, W / 2 + fs * 1.2, 0);
      gr.addColorStop(0, '#9aa3ad'); gr.addColorStop(clamp(sh - 0.12, 0, 1), '#c9ced6'); gr.addColorStop(clamp(sh, 0, 1), '#ffffff'); gr.addColorStop(clamp(sh + 0.12, 0, 1), '#c9ced6'); gr.addColorStop(1, '#8c949e');
      txt('2ND', W / 2, y0, fs, gr, 'center');
      txt('SO CLOSE!', W / 2, y0 + 68 * k2, 30 * k2, '#ffc83d', 'center');
    } else if (cut.kind === 'close') {
      txt(ordinal(cut.place).toUpperCase(), W / 2, H * 0.24, 92 * k2, '#f6efe6', 'center');
      txt(cut.place === 2 ? 'SO CLOSE!' : 'NOT BAD!', W / 2, H * 0.24 + 64 * k2, 28 * k2, '#ffc83d', 'center');
    } else if (cut.kind === 'lose') {
      drawSteam(k2);
      hctx.globalAlpha = a;
      txt(ordinal(cut.place).toUpperCase(), W / 2, H * 0.15, 92 * k2, '#9a948c', 'center');
      txt(cut.place >= 7 ? 'THAT HURT.' : 'NOT GOOD ENOUGH', W / 2, H * 0.15 + 64 * k2, 28 * k2, '#ff6a1a', 'center');
    } else if (cut.kind === 'busted') txt('BUSTED!', W / 2, H * 0.3, 96 * k2, (frame >> 3) % 2 ? '#ff3b30' : '#3b82ff', 'center');
    else txt('WRECKED', W / 2, H * 0.4, 104 * k2, '#f6efe6', 'center');
    hctx.globalAlpha = 1;
  }
  if (state === 'countdown') {
    const n = Math.ceil(count);
    txt(n > 3 ? 'READY' : n > 0 ? String(n) : 'GO!', W / 2, H * 0.3, 90 * k, n > 0 ? '#f6efe6' : '#55d17a', 'center');
    if (!isTouch) txt('Z / X to hit  -  arrows to ride', W / 2, H * 0.52, 16 * k, '#f6efe6', 'center');
  }
}
function render(dt) {
  sync3D(dt);
  renderer.render(scene, camera);
  drawHUD();
}

// ---------- menus ----------
const screens = ['menu', 'mp', 'tracks', 'garage', 'help', 'pause', 'results'];
const touchEl = document.getElementById('touch'), pauseBtn = document.getElementById('pauseBtn');
function showScreen(id) {
  for (const s of screens) document.getElementById(s).classList.toggle('on', s === id);
  const racing = id === null;
  touchEl.classList.toggle('on', racing && isTouch);
  pauseBtn.classList.toggle('on', racing);
  if (id === 'menu') refreshMenu();
  if (id === 'tracks') refreshTracks();
  if (id === 'garage') { garageTier = save.bike; refreshGarage(); }
  if (id === 'mp') { mpRender(); mpScan(); }
}
function refreshMenu() {
  document.querySelectorAll('[data-cash]').forEach(e => { e.textContent = money(save.cash); });
  document.querySelectorAll('[data-bike]').forEach(e => { e.textContent = BIKES[save.bike].name; });
  const sb = document.getElementById('soundBtn');
  sb.textContent = `Sound: ${save.sound ? 'On' : 'Off'}`; sb.setAttribute('aria-pressed', String(save.sound));
  const musicOn = save.music !== false;
  document.querySelectorAll('[data-music]').forEach(b => { b.textContent = `Music: ${musicOn ? 'On' : 'Off'}`; b.setAttribute('aria-pressed', String(musicOn)); });
}
function refreshTracks() {
  const list = document.getElementById('trackList');
  list.innerHTML = '';
  TRACKS.forEach((t, i) => {
    const locked = i > save.unlocked, best = save.best[t.id];
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `<div><b>${t.name}</b><small>${t.place} &middot; ${(t.segs * SEGM / 1000).toFixed(1)} km &middot; ${t.blurb}${best ? ` &middot; Best: ${ordinal(best)}` : ''}</small></div>`;
    const b = document.createElement('button');
    b.textContent = locked ? 'Locked' : 'Race';
    b.disabled = locked;
    if (!locked) b.className = 'primary';
    if (locked) b.title = `Finish top 3 on ${TRACKS[i - 1].name} to unlock`;
    b.addEventListener('click', () => startRace(i));
    card.appendChild(b);
    list.appendChild(card);
  });
}
// ---------- garage: a turning 3D view of each bike ----------
let garageTier = 0;
const gv = { renderer: null, scene: null, camera: null, bike: null, key: '', raf: 0, built: new Map() };
function garageViewer() {
  if (gv.renderer) return gv;
  const canvas = document.getElementById('garageView');
  try { gv.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return null; }
  gv.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  gv.renderer.outputColorSpace = THREE.SRGBColorSpace;
  gv.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  gv.scene = new THREE.Scene();
  // soft studio reflections, so chrome and gold parts do not render black
  const pm = new THREE.PMREMGenerator(gv.renderer), studio = new THREE.Scene();
  const dome = new THREE.SphereGeometry(10, 24, 12), dc = [], top = new THREE.Color('#fff1dd'), low = new THREE.Color('#2a211b');
  for (let i = 0; i < dome.attributes.position.count; i++) { const c = low.clone().lerp(top, (dome.attributes.position.getY(i) / 10 + 1) / 2); dc.push(c.r, c.g, c.b); }
  dome.setAttribute('color', new THREE.Float32BufferAttribute(dc, 3));
  studio.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true })));
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  panel.position.set(0, 6, 4); panel.lookAt(0, 0, 0); studio.add(panel);
  gv.scene.environment = pm.fromScene(studio, 0.03).texture;
  pm.dispose();
  gv.scene.add(new THREE.HemisphereLight('#fff4e6', '#3a2e26', 1.4));
  const key = new THREE.DirectionalLight('#ffffff', 2.2); key.position.set(3, 5, 4); gv.scene.add(key);
  const rim = new THREE.DirectionalLight('#9fc4ff', 1.2); rim.position.set(-4, 2, -3); gv.scene.add(rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.6, 48), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.35 }));
  floor.rotation.x = -Math.PI / 2; gv.scene.add(floor);
  gv.camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 50);
  gv.camera.position.set(2.0, 1.25, 2.3); gv.camera.lookAt(0, 0.7, 0);
  return gv;
}
function garageShow() {
  const v = garageViewer();
  const lock = document.getElementById('garageLock');
  const owned = garageTier <= save.bike;
  lock.hidden = owned;
  if (!owned) lock.textContent = `Locked: ${BIKES[garageTier].name} for ${money(BIKES[garageTier].cost)}`;
  if (!v) { lock.hidden = false; lock.textContent = '3D preview is not available on this device.'; return; }
  if (!modelsReady() || !bikeLoaded(tierKind(garageTier))) {
    lock.hidden = false; lock.textContent = 'Loading bike...';
    if (modelsReady()) {
      // one try per visit: a failed download (offline, say) must not loop
      const t = garageTier;
      ensureBike(tierKind(t)).then(ok => {
        if (t !== garageTier || !document.getElementById('garage').classList.contains('on')) return;
        if (ok) garageShow(); else lock.textContent = 'Could not load this bike. Check your connection.';
      });
    }
    return;
  }
  const look = gearLook({ tier: garageTier });
  const key = [garageTier, look.bike, save.helmet || 0, save.outfit || 0, owned].join('|');
  if (key !== gv.key) {
    if (gv.bike) gv.scene.remove(gv.bike);
    // each look is built once and kept, so flicking through tabs and colours
    // does not keep piling new bikes onto the GPU
    let bike = gv.built.get(key);
    if (!bike) {
      bike = makeBikeGLB(look);
      if (!owned) {
        // a locked bike shows as a dark silhouette until it is bought
        const shade = new THREE.MeshStandardMaterial({ color: '#0d0b0a', roughness: 0.9 });
        bike.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(() => shade) : shade; });
      }
      gv.built.set(key, bike);
      if (gv.built.size > 10) {
        const [oldKey, old] = gv.built.entries().next().value;
        gv.built.delete(oldKey);
        old.traverse(o => { if (o.userData.own && o.geometry) o.geometry.dispose(); });
      }
    }
    gv.bike = bike;
    gv.scene.add(bike);
    gv.key = key;
  }
  if (!gv.raf) gv.raf = requestAnimationFrame(garageSpin);
}
function garageSpin(t) {
  gv.raf = 0;
  if (!document.getElementById('garage').classList.contains('on') || !gv.bike) return;
  const c = gv.renderer.domElement, w = c.clientWidth, h = c.clientHeight;
  if (w && (c.width !== Math.round(w * gv.renderer.getPixelRatio()))) { gv.renderer.setSize(w, h, false); gv.camera.aspect = w / h; gv.camera.updateProjectionMatrix(); }
  gv.bike.rotation.y = window.__garageAngle ?? t * 0.0005;   // __garageAngle: debug hook for screenshots
  gv.renderer.render(gv.scene, gv.camera);
  gv.raf = requestAnimationFrame(garageSpin);
}
// Rebuild only the player's bike in the menu background after a change.
function refreshPlayerBike() {
  // in the menu, or mid-race when a big bike finishes loading after the start
  if (!['attract', 'countdown', 'race'].includes(state) || !player.mesh || !modelsReady()) return;
  actors.remove(player.mesh);
  player.mesh = makeBikeGLB(playerLook());
  actors.add(player.mesh);
}
// The police tourer loads on demand: swap it in once it arrives.
function refreshCopBike() {
  if (!cop.mesh || !cop.mesh.parent || !modelsReady()) return;
  const old = cop.mesh, parent = old.parent;
  cop.mesh = makeBikeGLB(COP_LOOK);
  cop.mesh.visible = old.visible; cop.mesh.position.copy(old.position); cop.mesh.quaternion.copy(old.quaternion);
  parent.remove(old); parent.add(cop.mesh);
}
function refreshGarage() {
  refreshMenu();
  const b = BIKES[garageTier], next = BIKES[save.bike + 1];
  const tabs = document.getElementById('garageTiers');
  tabs.innerHTML = '';
  BIKES.forEach((k, i) => {
    const bt = document.createElement('button');
    bt.setAttribute('role', 'tab');
    bt.setAttribute('aria-selected', String(i === garageTier));
    bt.className = i > save.bike ? 'locked' : '';
    bt.textContent = (i > save.bike ? '\u{1F512} ' : '') + k.name;
    bt.addEventListener('click', () => { garageTier = i; refreshGarage(); });
    tabs.appendChild(bt);
  });
  const bar = (lbl, v) => `<div class="stat"><span>${lbl}</span><div class="bar"><i style="width:${Math.round(v * 100)}%"></i></div></div>`;
  const owns = garageTier < save.bike ? 'Owned' : garageTier === save.bike ? 'Riding now' : `Costs ${money(b.cost)}`;
  document.getElementById('garageBody').innerHTML =
    `<p><b>${b.name}</b> &middot; ${owns}</p>${bar('Top speed', (b.top - 0.7) / (BIKES[BIKES.length - 1].top - 0.7))}${bar('Acceleration', (b.acc - 0.7) / (BIKES[BIKES.length - 1].acc - 0.7))}`;
  const sw = document.getElementById('garageColors');
  sw.innerHTML = '';
  for (const [c, name] of PAINTS) {
    const bt = document.createElement('button');
    bt.setAttribute('role', 'radio');
    bt.setAttribute('aria-label', name);
    bt.setAttribute('aria-checked', String((save.paint || PLAYER_LOOK.bike) === c));
    bt.style.background = c;
    bt.addEventListener('click', () => { save.paint = c; persist(); refreshGarage(); refreshPlayerBike(); });
    sw.appendChild(bt);
  }
  // helmet designs and outfits: each swatch shows the design's colours
  const pickRow = (id, list, field, colors) => {
    const row = document.getElementById(id);
    row.innerHTML = '';
    list.forEach((item, i) => {
      const bt = document.createElement('button');
      const cs = colors(item);
      bt.setAttribute('role', 'radio');
      bt.setAttribute('aria-label', item.name);
      bt.title = item.name;
      bt.setAttribute('aria-checked', String((save[field] || 0) === i));
      bt.style.background = `linear-gradient(135deg, ${cs[0]} 0 50%, ${cs[1]} 50% 72%, ${cs[2] || cs[1]} 72%)`;
      bt.addEventListener('click', () => { save[field] = i; persist(); refreshGarage(); refreshPlayerBike(); });
      row.appendChild(bt);
    });
  };
  pickRow('garageHelmets', HELMETS, 'helmet', h => [h.helmet, h.helmetA, h.helmetB]);
  pickRow('garageOutfits', OUTFITS, 'outfit', o => [o.jacket, o.pants]);
  const ub = document.getElementById('upgradeBtn');
  ub.disabled = !next || save.cash < next.cost;
  ub.textContent = next ? `Buy ${next.name} (${money(next.cost)})` : 'Maxed out';
  garageShow();
}
document.getElementById('upgradeBtn').addEventListener('click', () => {
  const next = BIKES[save.bike + 1];
  if (!next || save.cash < next.cost) return;
  save.cash -= next.cost; save.bike++; persist();
  garageTier = save.bike;
  refreshGarage();
  ensureBike(tierKind(save.bike)).then(refreshPlayerBike).then(preloadNextBike);
});
// The big bikes (Tourer, Star, Supersport) are separate 3.6 MB models. Fetch
// the next one to buy in the background, so a purchase shows the new bike at
// once instead of the Sport 600 standing in while it downloads (slow on phones).
function preloadNextBike() {
  if (save.bike + 1 < BIKES.length && modelsReady()) ensureBike(tierKind(save.bike + 1));
}
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { Snd.init(); showScreen(b.dataset.go); }));
document.getElementById('soundBtn').addEventListener('click', () => { save.sound = !save.sound; persist(); refreshMenu(); Snd.init(); });
document.querySelectorAll('[data-music]').forEach(b => b.addEventListener('click', () => { save.music = save.music === false; persist(); refreshMenu(); Snd.init(); }));
function togglePause() {
  document.getElementById('restartBtn').hidden = mp.active;   // a room race goes on for everyone else
  if (mp.active && (state === 'race' || state === 'countdown')) {
    showScreen(document.getElementById('pause').classList.contains('on') ? null : 'pause');
    return;
  }
  if (state === 'race' || state === 'countdown') { state = state === 'race' ? 'paused' : 'paused-cd'; showScreen('pause'); }
  else if (state === 'paused' || state === 'paused-cd') { state = state === 'paused' ? 'race' : 'countdown'; showScreen(null); }
}
pauseBtn.addEventListener('click', togglePause);
document.getElementById('resumeBtn').addEventListener('click', togglePause);
// start the same road again from the grid
document.getElementById('restartBtn').addEventListener('click', () => {
  if (mp.active) return;
  showScreen(null);
  startRace(trackIdx);
});
document.getElementById('quitBtn').addEventListener('click', () => {
  if (mp.active) { mpLeave(); startAttract(); showScreen('mp'); return; }
  startAttract(); showScreen('menu');
});
document.addEventListener('visibilitychange', () => { if (document.hidden && (state === 'race' || state === 'countdown')) togglePause(); });
// no music or engine from a phone in someone's pocket: hold the audio while the game is hidden
document.addEventListener('visibilitychange', () => {
  if (!Snd.ac) return;
  if (document.hidden) Snd.ac.suspend().catch(() => {}); else Snd.ac.resume().catch(() => {});
});

// ---------- online rooms ----------
const $ = id => document.getElementById(id);
function mpStatus(t) { $('mpStatus').textContent = t || ''; }
function mpTick(dt) {
  mp.sendT -= dt;
  if (mp.sendT <= 0) {
    mp.sendT = 1 / 15;
    const p = player;
    mp.net.send({ t: 's', d: p.d, x: p.x, v: p.speed, l: p.lean, sw: p.swing > 0 ? p.swing / 0.32 : 0, sd: p.side, c: p.crash, a: p.ang, cd: p.crashDir, w: p.weapon, hp: p.hp });
    const mine = rivals.filter(r => r.bot && !r.remote);
    if (mine.length) mp.net.send({ t: 'bs', list: mine.map(r => ({
      id: r.id, d: r.d, x: r.x, v: r.speed, l: r.lean, sw: r.swing > 0 ? r.swing / 0.42 : 0, sd: r.side,
      c: r.down, a: r.ang, cd: r.crashDir, w: r.weapon || 'fists', hp: Math.max(0, r.hp / r.maxhp * 100),
    })) });
  }
  // show remote riders ~110 ms in the past, interpolating between their updates
  const now = performance.now() - 110;
  for (const r of rivals) {
    if (!r.remote || !r.buf.length) continue;
    const b = r.buf;
    while (b.length > 2 && b[1].t <= now) b.shift();
    const a = b[0], c = b[1];
    if (c && c.t > a.t && now <= c.t) {
      const f = clamp((now - a.t) / (c.t - a.t), 0, 1);
      r.d = lerp(a.d, c.d, f); r.x = lerp(a.x, c.x, f); r.lean = lerp(a.l, c.l, f);
    } else {
      const last = c || a;
      r.d = last.d + last.v * clamp((now - last.t) / 1000, 0, 0.5); r.x = last.x; r.lean = last.l;
    }
    const cur = c && c.t <= now ? c : a;
    r.speed = cur.v; r.swing = cur.sw * 0.36; r.side = cur.sd; r.ang = cur.a; r.crashDir = cur.cd; r.weapon = cur.w;
    if (r.bot) { r.down = cur.c; r.hp = cur.hp / 100 * r.maxhp; } else { r.crash = cur.c; r.hp = cur.hp; }
  }
}
const remote = id => rivals.find(r => r.remote && r.id === id);
mp.net.on('joined', () => { mpStatus(''); });
mp.net.on('lobby', m => {
  mp.room = m; mp.players = m.players;
  const me = m.players.find(p => p.id === mp.net.id);
  if (me) { mp.slot = me.slot; mp.look = MP_LOOKS[me.slot % MP_LOOKS.length]; }
  // hosting on this phone: tell phones searching the network about the room
  if (mp.host && m.host === mp.net.id) mp.host.announce(m.code, me ? me.name : '', m.players.length);
  if ($('mp').classList.contains('on')) mpRender();
});
mp.net.on('error', m => mpStatus(m.msg));
mp.net.on('start', m => { Snd.init(); startRace(m.track, m); });
mp.net.on('s', m => {
  const r = remote(m.id);
  if (!r) return;
  m.t = performance.now();
  r.buf.push(m);
  if (r.buf.length > 30) r.buf.shift();
});
mp.net.on('hit', m => {
  const p = player;
  if (state !== 'race' || p.crash > 0 || p.inv > 0) return;
  p.hp -= m.dmg; p.calm = 0;
  p.x += m.side * 0.06; shake = Math.max(shake, 0.5); flash = 0.25;
  Snd.hit();
  const from = remote(m.from);
  if (from) { targetEnt = from; targetT = 2.5; }
  if (p.hp <= 0) { p.hp = 0; crash(0); mp.net.send({ t: 'ko', by: m.from }); }
});
mp.net.on('bhit', m => {
  const r = rivals.find(x => x.bot && !x.remote && x.id === m.id);
  if (!r || state !== 'race' || r.down > 0) return;
  r.hp -= m.dmg; r.x += m.side * 0.05; r.wob = 0.3;
  if (r.hp <= 0) { knockDown(r, false); mp.net.send({ t: 'ko', by: m.from, bot: r.id }); }
});
// the host left: the new host carries on driving the CPU riders
mp.net.on('bothost', m => {
  if (m.id !== mp.net.id) return;
  for (const r of rivals) if (r.bot && r.remote) { r.remote = false; r.buf = []; r.crash = 0; }
});
mp.net.on('ko', m => {
  const r = remote(m.id);
  player.ko++; raceBonus += 100;
  msg(`${r ? r.name.toUpperCase() : 'RIDER'} DOWN! +${money(100)}`);
});
mp.net.on('fin', m => {
  const r = remote(m.id);
  if (!r) return;
  r.out = m.status;
  if (m.status === 'finished') r.finished = m.time;
  else msg(`${r.name} is ${m.status}`);
});
mp.net.on('left', m => {
  const r = remote(m.id);
  if (!r) return;
  if (r.mesh) actors.remove(r.mesh);
  rivals = rivals.filter(x => x !== r);
  if (mp.active && state === 'race') msg(`${r.name} left the race`);
});
mp.net.on('results', m => {
  if (state === 'cut') {
    // results came in mid-scene: end it here, keeping how the race really ended
    mp.myStatus = cut.kind === 'busted' ? 'busted' : cut.kind === 'wasted' ? 'wrecked' : 'finished';
    cut.kind = null; raceOver = true; state = 'results';
    document.getElementById('game').style.filter = '';
  }
  mp.over = true;
  if (!mp.active) return;
  if (!raceOver) { raceOver = true; state = 'results'; mp.myStatus = 'dnf'; Snd.engine(0, false); }
  showMpResults(m.list);
});
mp.net.on('close', () => {
  const wasRacing = mp.active;
  mp.active = false; mp.room = null;
  if (wasRacing) { startAttract(); }
  showScreen('mp');
  mpStatus('Disconnected from the server.');
});

function showMpResults(list) {
  const tb = $('resTable');
  tb.innerHTML = '';
  const bt = $('resButtons');
  bt.innerHTML = '';
  const st = mp.myStatus;
  if (!list) {
    $('resTitle').textContent = st === 'finished' ? 'Finished!' : st === 'wrecked' ? 'Wrecked!' : 'Busted!';
    $('resLine').textContent = 'Waiting for the other riders to finish...';
  } else {
    const place = list.findIndex(r => r.id === mp.net.id) + 1;
    const finished = st === 'finished';
    const prize = finished ? Math.round((T.prize[place - 1] || 0) * 0.5) : 0;
    const total = prize + raceBonus;
    save.cash += total;
    persist();
    $('resTitle').textContent = finished ? (place === 1 ? 'You won the room!' : `You finished ${ordinal(place)}`) : (st === 'wrecked' ? 'Wrecked!' : st === 'busted' ? 'Busted!' : 'Out of time');
    $('resLine').innerHTML = `Prize ${money(prize)} &middot; Knockdowns ${player.ko} (+${money(raceBonus)})<br>Total <b class="cash">+${money(total)}</b> &middot; Cash ${money(save.cash)}`;
    list.forEach((r, i) => {
      const tr = document.createElement('tr');
      if (r.id === mp.net.id) tr.className = 'me';
      const status = r.status === 'finished' ? fmtTime(r.time) : r.status[0].toUpperCase() + r.status.slice(1);
      const name = (r.name + (r.cpu ? ' (CPU)' : '')).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      tr.innerHTML = `<td>${i + 1}</td><td>${name}</td><td style="text-align:right">${status}</td>`;
      tb.appendChild(tr);
    });
    const add = (label, fn, primary) => { const b = document.createElement('button'); b.textContent = label; if (primary) b.className = 'primary'; b.addEventListener('click', fn); bt.appendChild(b); };
    add('Back to lobby', () => { mp.active = false; startAttract(); showScreen('mp'); }, true);
    add('Leave room', () => { mpLeave(); startAttract(); showScreen('mp'); });
  }
  setTimeout(() => { if (state === 'results') showScreen('results'); }, list ? 0 : 700);
}
function mpRender() {
  const room = mp.room, inRoom = !!room && mp.net.open;
  $('mpConnect').hidden = inRoom;
  $('mpLobby').hidden = !inRoom;
  $('mpBack').hidden = inRoom;
  if (!inRoom) return;
  const host = room.host === mp.net.id;
  $('mpRoomCode').textContent = room.code;
  const ul = $('mpPlayers');
  ul.innerHTML = '';
  for (const p of room.players) {
    const li = document.createElement('li');
    const dot = document.createElement('i');
    dot.style.background = MP_LOOKS[p.slot % MP_LOOKS.length].jacket;
    const name = document.createElement('span');
    name.textContent = p.name + (p.id === mp.net.id ? ' (you)' : '') + (p.id === room.host ? ' - host' : '');
    li.append(dot, name);
    ul.appendChild(li);
  }
  const sel = $('mpTrack');
  if (sel.options.length !== TRACKS.length) sel.innerHTML = TRACKS.map((t, i) => `<option value="${i}">${t.name} (${t.place})</option>`).join('');
  sel.value = String(room.track);
  sel.disabled = !host;
  $('mpBotsRow').hidden = !host;
  $('mpStart').hidden = !host;
  $('mpStart').disabled = room.state !== 'lobby';
  if (!host) mpStatus(room.state === 'racing' ? 'A race is on. You will join the next one.' : 'Waiting for the host to start the race...');
  else if (mp.host && room.players.length < 2) {
    const ip = mp.hostIps[0];
    mpStatus('Friends on this Wi-Fi or your hotspot: open Multiplayer and tap your game in Games nearby.' + (ip ? ' If it does not show, they type code ' + room.code + ' with server ' + ip + '.' : '') + ' Or start now with CPU riders.');
  } else mpStatus(room.players.length < 2 ? 'Start now to race CPU riders, or wait for friends to join.' : '');
}
// Games nearby: each time Multiplayer opens, the app listens for games on the
// Wi-Fi or hotspot (phones hosting a room, and room servers on computers), so
// nobody has to type an address. A typed address still works.
let mpSearching = null;
function mpScan() {
  if (!isNative() || mp.net.open || mp.host) return Promise.resolve(mp.games);
  if (mpSearching) return mpSearching;
  mpRenderGames(true);
  mpSearching = scanLanGames(2500).then(games => {
    mpSearching = null;
    mp.games = games;
    mpRenderGames(false);
    return games;
  });
  return mpSearching;
}
function mpRenderGames(searching) {
  const ul = $('mpGames');
  ul.innerHTML = '';
  $('mpScan').disabled = searching;
  if (!mp.games.length) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = searching ? 'Looking for games on this Wi-Fi or hotspot...' : 'No games found. Host one on this phone, or ask a friend to host and tap Search again.';
    ul.appendChild(li);
    return;
  }
  for (const g of mp.games) {
    const li = document.createElement('li'), b = document.createElement('button'), label = document.createElement('span'), info = document.createElement('small');
    if (g.code) {
      label.textContent = (g.name ? g.name + "'s game" : 'Game') + ' - ' + g.code;
      info.textContent = g.players ? g.players + (g.players === 1 ? ' rider' : ' riders') + ' - Join' : 'Join';
      b.addEventListener('click', () => { $('mpServer').value = g.address; $('mpCode').value = g.code; mpJoinCode(g.code); });
    } else {
      label.textContent = 'Room server' + (g.name ? ' on ' + g.name : '');
      info.textContent = g.address;
      b.addEventListener('click', () => {
        $('mpServer').value = g.address; $('mpAdv').open = true;
        mpStatus("Server picked. Create a room on it, or type a friend's code and tap Join with code.");
      });
    }
    b.append(label, info); li.appendChild(b); ul.appendChild(li);
  }
}
async function mpConnectAnd(fn) {
  if (mpSearching) await mpSearching;
  else if (!$('mpServer').value.trim() && isNative()) await mpScan();
  // one game nearby and no address typed: use it
  if (!$('mpServer').value.trim() && mp.games.length === 1) $('mpServer').value = mp.games[0].address;
  const typed = $('mpServer').value.trim(), url = serverUrl(typed);
  const name = $('mpName').value.trim() || 'Rider';
  if (!/^wss?:\/\/\S+$/.test(url)) {
    mpStatus(isNative() ? 'No game found. Tap Host a game on this phone, or type an address under Room server on a computer.' : 'Enter the server address under Room server on a computer, for example 192.168.1.5 on the same Wi-Fi.');
    if (!isNative()) $('mpAdv').open = true;
    return;
  }
  if (url.startsWith('ws://') && location.protocol === 'https:' && !(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) {
    mpStatus('This web page cannot reach a Wi-Fi server. Use the Android app, or a wss:// address.'); return;
  }
  try { localStorage.setItem('asphalt-brawl-server', typed); localStorage.setItem('asphalt-brawl-name', name); } catch (e) { /* ignore */ }
  mpStatus('Connecting...');
  try {
    if (!mp.net.open || mp.url !== url) { await mp.net.connect(url); mp.url = url; }
    fn(name);
  } catch (e) { mpStatus(e.message); }
}
function mpLeave() {
  mp.net.send({ t: 'leave' });
  mp.net.close();
  mpStopHost();
  mp.room = null; mp.active = false; mp.look = null;
  mpRender(); mpStatus('');
}
$('mpServer').value = defaultServer();
try { $('mpName').value = localStorage.getItem('asphalt-brawl-name') || ''; } catch (e) { /* ignore */ }
$('mpCreate').addEventListener('click', () => mpConnectAnd(name => mp.net.send({ t: 'create', name })));
// Host on this phone: the app runs the room itself, so friends on the same
// Wi-Fi or on this phone's hotspot can join without a computer.
function mpStopHost() {
  if (!mp.host) return;
  const h = mp.host;
  mp.host = null; mp.hostIps = [];
  h.stop();
}
let mpHostBusy = false;            // a second tap while the host starts is ignored
async function mpHostHere() {
  if (mpHostBusy) return;
  mpHostBusy = true;
  try { await mpHostStart(); } finally { mpHostBusy = false; }
}
async function mpHostStart() {
  const plugin = roomHostPlugin();
  if (!plugin) { mpStatus('Hosting a game needs the Android app.'); return; }
  const name = $('mpName').value.trim() || 'Rider';
  try { localStorage.setItem('asphalt-brawl-name', name); } catch (e) { /* ignore */ }
  mpStatus('Starting a game on this phone...');
  try {
    if (!mp.host) {
      const h = createPhoneHost(plugin);
      const info = await h.start();
      mp.host = h; mp.hostIps = (info && info.ips) || [];
    }
    await mp.net.connect(mp.host); mp.url = 'phone';
    mp.net.send({ t: 'create', name });
  } catch (e) {
    mpStopHost();
    mpStatus('Could not host on this phone: ' + ((e && e.message) || e));
  }
}
function mpJoinCode(code) {
  // a game heard nearby with this code: join it there
  const g = mp.games.find(x => x.code === code);
  if (g) $('mpServer').value = g.address;
  mpConnectAnd(name => mp.net.send({ t: 'join', code, name }));
}
$('mpHostRow').hidden = !roomHostPlugin();
$('mpNearby').hidden = !isNative();
if (!isNative()) {
  $('mpIntro').textContent = "Race and fight up to 7 friends. In the Android app one phone hosts a game for everyone on its Wi-Fi or hotspot. In the browser, use a room server: create a room and share its code, or join a friend's room.";
  $('mpAdv').open = true;
}
$('mpHost').addEventListener('click', mpHostHere);
$('mpScan').addEventListener('click', () => { mp.games = []; mpScan(); });
$('mpJoin').addEventListener('click', () => {
  const code = $('mpCode').value.trim().toUpperCase();
  if (!/^[A-Z]{4}$/.test(code)) { mpStatus('Enter the 4-letter room code.'); return; }
  mpJoinCode(code);
});
$('mpTrack').addEventListener('change', e => mp.net.send({ t: 'track', idx: Number(e.target.value) }));
$('mpStart').addEventListener('click', () => mp.net.send({ t: 'start', bots: $('mpBots').checked }));
$('mpLeave').addEventListener('click', mpLeave);

// ---------- loop ----------
let last = performance.now(), acc = 0;
function loop(now) {
  const dt = Math.min(0.25, (now - last) / 1000);
  acc += dt; last = now;
  while (acc >= STEP) { update(STEP); acc -= STEP; }
  render(dt);
  requestAnimationFrame(loop);
}
startAttract();
refreshMenu();
requestAnimationFrame(loop);
{
  const raceBtn = document.querySelector('[data-go="tracks"]');
  raceBtn.disabled = true; raceBtn.textContent = 'Loading bikes...';
  Promise.allSettled([loadModels(), loadVehicles()])
    .then(([bikes, traffic]) => {
      if (bikes.status === 'rejected') console.warn('Bike models failed to load, using built-in bikes.', bikes.reason);
      if (traffic.status === 'rejected') console.warn('Vehicle models failed to load, using built-in cars.', traffic.reason);
      if (state === 'attract') spawnActors();
      if (document.getElementById('garage').classList.contains('on')) refreshGarage();
      // then the player's own bike, if it is one of the big ones
      if (bikes.status === 'fulfilled') ensureBike(tierKind(save.bike)).then(refreshPlayerBike).then(preloadNextBike);
    })
    .catch(err => console.warn('Bike models failed to load, using built-in bikes.', err))
    .finally(() => { raceBtn.disabled = false; raceBtn.textContent = 'Race'; });
}

// Debug hook for automated checks.
window.__ab = {
  get state() { return state; }, player, startRace, input, cop, save, mp, Snd,
  get rivals() { return rivals; }, get cars() { return cars; }, get segs() { return segs; }, get world() { return world; }, THREE, trackPos, groundAt, sceneryBase, crash, runOver, get peds() { return peds; }, get rhinos() { return rhinos; }, get deer() { return deer; }, get terrainH() { return terrainH; }, get lakeLife() { return lakeLife; }, get mu() { return mu; },
  get camera() { return camera; }, get ring() { return ring; },
  step(n) { for (let i = 0; i < n; i++) update(STEP); render(STEP); },
  tick(n) { for (let i = 0; i < n; i++) update(STEP); },
  info() { return renderer.info.render; },
};
