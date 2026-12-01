// Local dev server for Asphalt Brawl. Serves www/ and, for development only,
// accepts POST /__save?name=<file> with a PNG data URL to write generated icons.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const port = Number(process.env.PORT) || 5181;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const SAVABLE = /^(icon-(192|512|1024)|og-image|splash)\.png$/;
// Android launcher icons, written into the Capacitor project's res folder.
const ANDROID_ICON = /^mipmap-(mdpi|hdpi|xhdpi|xxhdpi|xxxhdpi)\/ic_launcher(_round|_foreground)?\.png$/;
const androidRes = path.resolve(root, '..', 'android', 'app', 'src', 'main', 'res');

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'POST' && url.pathname === '/__save') {
    const name = url.searchParams.get('name') || '';
    const isAndroid = ANDROID_ICON.test(name);
    if (!SAVABLE.test(name) && !isAndroid) { res.writeHead(400).end('bad name'); return; }
    let body = '';
    req.on('data', c => { body += c; if (body.length > 20e6) req.destroy(); });
    req.on('end', () => {
      const m = /^data:image\/png;base64,(.+)$/.exec(body);
      if (!m) { res.writeHead(400).end('bad data'); return; }
      fs.writeFileSync(isAndroid ? path.join(androidRes, name) : path.join(root, 'icons', name), Buffer.from(m[1], 'base64'));
      res.writeHead(200).end('saved ' + name);
    });
    return;
  }
  let p = decodeURIComponent(url.pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(root, p);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404).end('not found'); return; }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(file).pipe(res);
}).listen(port, () => console.log(`Asphalt Brawl dev server on http://localhost:${port}`));
