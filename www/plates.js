// Nepali number plates in the classic style: Devanagari letters and digits,
// white on red for private vehicles and white on black for public ones
// (taxis, buses, trucks). Format: zone, lot, class, number, e.g. बा ८९ प ६७८९.
import * as THREE from './vendor/three.module.min.js';

const DIGITS = '०१२३४५६७८९';
const nep = n => String(n).replace(/\d/g, d => DIGITS[d]);
// zone code shown on plates for each road
const ZONES = { kanyam: 'मे', mahendra: 'ना', prithvi: 'ग', ringroad: 'बा', mustang: 'ध' };
let zone = 'बा';
export function setPlateZone(trackId) { zone = ZONES[trackId] || 'बा'; }

// vehicle class letters: प private motorbike, च private car, ज taxi, ख bus, क truck
const CLASS = { bike: 'प', car: 'च', taxi: 'ज', bus: 'ख', truck: 'क', tractor: 'त' };
const PUBLIC = new Set(['taxi', 'bus', 'truck']);
const FONT = '"Nirmala UI", "Noto Sans Devanagari", "Mangal", "Kohinoor Devanagari", sans-serif';

let serial = 1;
const cache = new Map();
// A plate texture for a kind of vehicle. Two lines (zone lot class / number),
// like most Nepali plates. `seed` picks the numbers so a vehicle keeps its plate.
export function nepaliPlate(kind, seed = serial++, forModel = false) {
  const lot = 1 + (seed * 37) % 99, num = 1000 + (seed * 7919) % 9000;
  const police = kind === 'police';
  const top = police ? 'नेपाल प्रहरी' : `${zone} ${nep(lot)} ${CLASS[kind] || 'प'}`, bottom = nep(num);
  const pub = PUBLIC.has(kind);
  const key = top + bottom + pub + forModel;
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = 256; c.height = 136;
  const g = c.getContext('2d');
  // government vehicles, police included: white plate with red letters
  g.fillStyle = police ? '#f7f7f2' : pub ? '#141414' : '#c8141c';
  g.beginPath(); g.roundRect ? g.roundRect(2, 2, 252, 132, 12) : g.rect(2, 2, 252, 132); g.fill();
  g.lineWidth = 5; g.strokeStyle = police ? '#c8141c' : '#f4f4f0'; g.stroke();
  g.fillStyle = police ? '#c8141c' : '#f7f7f2'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `700 ${police ? 42 : 50}px ${FONT}`; g.fillText(top, 128, 42);
  g.font = `700 54px ${FONT}`; g.fillText(bottom, 128, 98);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (forModel) t.flipY = false;                       // glTF models expect textures the other way up
  cache.set(key, t);
  return t;
}
