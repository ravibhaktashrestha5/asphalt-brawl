# Asphalt Brawl

**Play it in your browser:** https://ravibhaktashrestha5.github.io/asphalt-brawl/ (Android APK on the [Releases](https://github.com/ravibhaktashrestha5/asphalt-brawl/releases) page).

Motorbike combat racing across Nepal, in real 3D. Race seven rivals, knock them off their bikes, dodge trucks and buses (traffic keeps left) and outrun the traffic police.

Original game. Scenery and textures are generated in code (Three.js and canvas).

## Credits

Racing Superbike, Cafe Racer, Sport Motorcycle, Touring Motorcycle, Casual Man, Low Poly Cars (hatchback, sedan, taxi, SUV, pickup, delivery van, box truck, city bus), Farm Tractor and Tipping Trailer 3D models by [vinish.dev](https://vinish.dev/free-3d-models/), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes: bikes recoloured; the man is posed as a rider with IK, recoloured, and given leather sleeves, gloves and a helmet; vehicles are recoloured, the box truck gets painted HORN PLEASE art and the bus a roof rack with luggage. Files live in `www/models/`. Keep this credit (it is also shown in the game's How to play screen) wherever the game is published.

## Roads

| # | Road | Place | Character |
|---|------|-------|-----------|
| 1 | Kanyam Tea Hills | Ilam | Misty tea gardens, pines, rhododendrons, prayer flags |
| 2 | Mahendra Highway | Chitwan, Terai | Flat straights through sal forest, trucks and buses |
| 3 | Prithvi Highway | Trishuli river | Tight bends with the river on the left |
| 4 | Kathmandu Ring Road | Kathmandu Valley | Brick houses, pagodas, heavy traffic, fast police |
| 5 | Mustang Trail | Jomsom | Dirt road, chortens, mani walls, big Himalayan peaks |

Finish top 3 to unlock the next road. Prize money (Rs) buys faster bikes in the garage.

## Controls

- Keyboard: arrows or WASD to ride, `Z`/`J` hit left, `X`/`K` hit right, `P` pause.
- Touch: throttle is automatic. Steer on the left, hit and brake on the right.

## Multiplayer

Online rooms for 2 to 8 riders: Multiplayer > Host a game on this phone (or Create room on server), share the 4-letter code, the host picks a road and starts. Riders race and fight each other live; traffic and police run on each device. Room prizes are half the single-player prize plus knockdown bonuses.

### Phone hosts the game (no computer needed)

In the Android app, one player opens Multiplayer and taps **Host a game on this phone**. Friends on the same Wi-Fi, or connected to that phone's hotspot, open Multiplayer: the game shows up under **Games nearby** with the host's name, code and rider count, and they tap it to join. If it does not show (some routers block it), they type the code, open **Room server on a computer**, enter the address the host's lobby shows and tap **Join with code**. The host's phone runs the room (port 8787) and announces it on UDP port 8788; when the host leaves, the room ends.

### Same Wi-Fi with a computer as the server

One computer on the Wi-Fi runs the room server; every phone with the Android app joins it.

1. On a Windows, Mac or Linux PC with [Node.js](https://nodejs.org) installed, open a terminal in `server/` and run `npm install` once, then `node server.mjs`. It prints lines like `Same Wi-Fi: type 192.168.1.5 in the game's Server box`.
2. On Windows, allow Node.js through the firewall when asked (tick Private networks). Set `ANNOUNCE=0` to stop it announcing itself on the network.
3. In the app on every phone, open Multiplayer: it finds the server on the Wi-Fi by itself and fills in the address (the server announces itself on UDP port 8788). It shows up under Games nearby; tap it. If it does not, open **Room server on a computer** and type the address it printed (just the numbers, for example `192.168.1.5`). A phone browser opened at the computer's address (http://192.168.1.5:5181 while `npm run dev` runs) uses that computer automatically. One player taps Create room on server and shares the 4-letter code; the others type it and tap Join with code. Nobody else around? Start anyway: empty spots fill with CPU riders (the host can untick this in the lobby). The host's phone drives the CPU riders, everyone can knock them down, and if the host leaves the next host takes them over.

This works in the Android app and in the game opened from the PC itself (http://localhost:5181). The GitHub Pages site is served over https, so browsers there can only use a `wss://` internet server.

### Internet

It needs the room server in `server/` (see [server/README.md](server/README.md)). For local testing run `cd server && npm install && node server.mjs`; the game defaults to `ws://localhost:8787` when opened from localhost.

## Layout

- `www/` the game (static files: `index.html`, `game.js`, `vendor/three.module.min.js`, PWA manifest and service worker).
- `android/` Capacitor Android project generated from `www/`.
- `tools/dev-server.mjs` local static server on port 5181.
- `server/` multiplayer room server (Node.js, deploy separately). Its room rules live in `www/room.js`, shared with rooms hosted on a phone (`www/hostroom.js` and the Android `RoomHostPlugin`).
- `npm test` runs the multiplayer room tests (run `npm ci` in `server/` first).

## Web

```powershell
npm install
npm run vendor
npm run dev
```

Open http://localhost:5181. Every push to `main` publishes `www/` to GitHub Pages (`.github/workflows/pages.yml`). It can also be uploaded to any static host (Hostinger). The page metadata assumes `https://ravibhaktashrestha5.github.io/asphalt-brawl/`; change the canonical and `og:` URLs in `www/index.html` if it lives elsewhere.

## Android

Needs Android Studio (it brings the JDK and Android SDK).

```powershell
npm run android:sync
npm run android:open
```

Then Build > Build APK(s) in Android Studio, or from the command line once the SDK is installed:

```powershell
npm run android:apk
```

The debug APK lands in `android/app/build/outputs/apk/debug/`. A Play Store release needs a signing key (Build > Generate Signed Bundle).

Run `npm run android:sync` after every change in `www/`.

No Android Studio? Every push to `main` or `development` builds a debug APK on GitHub Actions (`.github/workflows/android.yml`). Open the run under the repo's Actions tab, download `asphalt-brawl-debug-apk`, unzip it and install the APK on your phone (allow installs from unknown sources).
