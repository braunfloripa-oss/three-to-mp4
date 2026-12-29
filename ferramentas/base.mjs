import http from 'node:http';
import { createReadStream, existsSync, readdirSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm', '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff2': 'font/woff2', '.mp4': 'video/mp4',
};

export const listarCenas = () => readdirSync(join(RAIZ, 'cenas')).filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3)).sort();

// Servidor local: só atende este computador (127.0.0.1).
export function servir(porta = 0) {
  const s = http.createServer((req, res) => {
    let url;
    try { url = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
    if (url === '/api/cenas') { res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(listarCenas())); return; }
    const arq = normalize(join(RAIZ, url === '/' ? 'index.html' : url));
    if (!arq.startsWith(normalize(RAIZ + sep)) || !existsSync(arq) || !statSync(arq).isFile()) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': TIPOS[extname(arq).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    createReadStream(arq).pipe(res);
  });
  return new Promise((ok, erro) => { s.once('error', erro); s.listen(porta, '127.0.0.1', () => ok({ servidor: s, porta: s.address().port })); });
}

export function acharFFmpeg() {
  const opcoes = [process.env.FFMPEG, 'ffmpeg', '/opt/homebrew/bin/ffmpeg', '/opt/homebrew/opt/ffmpeg/bin/ffmpeg', '/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg', '/usr/local/bin/ffmpeg'];
  for (const c of opcoes.filter(Boolean)) {
    const r = spawnSync(c, ['-version'], { encoding: 'utf8' });
    if (r.status === 0) return { caminho: c, versao: r.stdout.split('\n')[0].split(' ')[2] };
  }
  throw new Error('FFmpeg não encontrado. Instale com: brew install ffmpeg');
}

export function acharChrome() {
  const c = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find((x) => x && existsSync(x));
  if (!c) throw new Error('Google Chrome não encontrado em Aplicativos.');
  return c;
}
