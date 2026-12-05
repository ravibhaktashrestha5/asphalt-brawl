// Offline cache for Asphalt Brawl. Bump VERSION when any shell file changes.
const VERSION = 'asphalt-brawl-v73';
const SHELL = ['./', 'index.html', 'game.js?v=69', 'game.js', 'riders.js', 'plates.js', 'ilam.js', 'terai.js', 'pokhara.js', 'ringroad.js', 'rhino.js', 'net.js', 'room.js', 'hostroom.js', 'mustang.js', 'music.js', 'vehicles.js', 'models/vehicles/hatchback-01.glb', 'models/vehicles/sedan-01.glb', 'models/vehicles/taxi-01.glb', 'models/vehicles/suv-01.glb', 'models/vehicles/pickup-truck-01.glb', 'models/vehicles/delivery-van-01.glb', 'models/vehicles/box-truck-01.glb', 'models/vehicles/city-bus-01.glb', 'models/vehicles/tractor.glb', 'models/vehicles/trailer.glb', 'vendor/jsm/loaders/GLTFLoader.js', 'vendor/jsm/utils/BufferGeometryUtils.js', 'vendor/jsm/utils/SkeletonUtils.js', 'models/racing-superbike.glb', 'models/cafe-racer.glb', 'models/casual-man.glb', 'vendor/three.module.min.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Network first so updates arrive, cache as the offline fallback.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(VERSION).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
  );
});
