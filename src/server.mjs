import http from 'node:http';
import { createReadStream, existsSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PACKAGE = join(dirname(fileURLToPath(import.meta.url)), '..');
const THREE = join(dirname(fileURLToPath(import.meta.resolve('three'))), '..');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm', '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff2': 'font/woff2', '.mp4': 'video/mp4',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json',
};

export function listScenes(root) {
  const dir = join(root, 'scenes');
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3)).sort();
}

// Returns the file inside `base`, or null when it is missing or outside of it.
function inside(base, path) {
  const file = normalize(join(base, path));
  if (!file.startsWith(normalize(base + sep)) || !existsSync(file) || !statSync(file).isFile()) return null;
  return realpathSync(file).startsWith(realpathSync(base) + sep) ? file : null;
}

export function resolveFile(root, url) {
  if (url === '/') return join(PACKAGE, 'src', 'stage.html');
  if (url.startsWith('/@tool/')) return inside(join(PACKAGE, 'src'), url.slice(7));
  if (url.startsWith('/@three/')) return inside(THREE, url.slice(8));
  if (url.split('/').some((part) => part.startsWith('.'))) return null; // never serve .env, .git...
  return inside(root, url);
}

// Local server: it only answers this computer.
export function serve(root, port = 0) {
  const server = http.createServer((req, res) => {
    const host = (req.headers.host || '').replace(/:\d+$/, '');
    if (host !== '127.0.0.1' && host !== 'localhost') { res.writeHead(403).end(); return; }
    let url;
    try { url = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
    if (url === '/@scenes') { res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(listScenes(root))); return; }
    const file = resolveFile(root, url);
    if (!file) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    createReadStream(file).pipe(res);
  });
  return new Promise((ok, fail) => {
    server.once('error', fail);
    server.listen(port, '127.0.0.1', () => ok({ server, port: server.address().port }));
  });
}

export function findFFmpeg() {
  const options = [process.env.FFMPEG, 'ffmpeg', '/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg'];
  for (const path of options.filter(Boolean)) {
    const r = spawnSync(path, ['-version'], { encoding: 'utf8' });
    if (r.status === 0) return { path, version: r.stdout.split('\n')[0].split(' ')[2] };
  }
  throw new Error('FFmpeg not found. Install it (macOS: brew install ffmpeg) or set the FFMPEG variable.');
}

export function findChrome() {
  const windows = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA]
    .filter(Boolean).map((p) => join(p, 'Google', 'Chrome', 'Application', 'chrome.exe'));
  const path = [
    process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', ...windows,
  ].find((x) => x && existsSync(x));
  if (!path) throw new Error('Google Chrome not found. Install it or set the CHROME variable.');
  return path;
}
