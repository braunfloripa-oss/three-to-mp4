// npm run exportar -- <cena> [--formato=reels] [--fps=60] [--audio=audio/musica.mp3] [--qualidade=16] [--saida=nome]
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import puppeteer from 'puppeteer-core';
import { RAIZ, acharChrome, acharFFmpeg, listarCenas, servir } from './base.mjs';
import { FORMATOS } from './formatos.js';

let navegador, servidor, ff, saida, pronto = false;
try {
  const args = process.argv.slice(2);
  const op = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => { const [k, ...v] = a.slice(2).split('='); return [k, v.join('=')]; }));
  const nome = args.find((a) => !a.startsWith('--'));
  if (!listarCenas().includes(nome)) throw new Error(`Diga qual cena exportar. Disponíveis: ${listarCenas().join(', ')}\nExemplo: npm run exportar -- ${listarCenas()[0]}`);
  if (op.formato && !FORMATOS[op.formato]) throw new Error(`Formato desconhecido. Use: ${Object.keys(FORMATOS).join(', ')}`);
  if (op.fps && !(Number(op.fps) > 0)) throw new Error('O fps precisa ser um número, por exemplo --fps=60');
  const audio = op.audio && resolve(RAIZ, op.audio);
  if (audio && !existsSync(audio)) throw new Error(`Áudio não encontrado: ${audio}`);

  const ffmpeg = acharFFmpeg().caminho;
  const s = await servir(); servidor = s.servidor;
  navegador = await puppeteer.launch({
    executablePath: acharChrome(), headless: true, protocolTimeout: 600000,
    args: ['--ignore-gpu-blocklist', '--force-color-profile=srgb', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : ['--enable-unsafe-swiftshader', '--no-sandbox'])],
  });
  const pagina = await navegador.newPage();
  const erros = [];
  pagina.on('pageerror', (e) => erros.push(e.message));
  const q = new URLSearchParams({ exportar: 1, cena: nome, formato: op.formato || '', fps: op.fps || '' });
  await pagina.goto(`http://127.0.0.1:${s.porta}/?${q}`);
  for (let i = 0; !(await pagina.evaluate(() => !!window.info)); i++) {
    if (erros.length) throw new Error(`Erro na cena: ${erros[0]}`);
    if (i > 600) throw new Error('A cena demorou demais para carregar.');
    await new Promise((r) => setTimeout(r, 100));
  }
  const { largura, altura, fps, quadros } = await pagina.evaluate(() => window.info);

  mkdirSync(join(RAIZ, 'videos'), { recursive: true });
  saida = join(RAIZ, 'videos', `${op.saida || `${nome}-${largura}x${altura}`}.mp4`);
  console.log(`${nome}: ${largura}x${altura}, ${fps} fps, ${quadros} quadros`);
  ff = spawn(ffmpeg, ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'png', '-framerate', String(fps), '-i', '-',
    ...(audio ? ['-i', audio, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '192k', '-af', 'apad', '-t', String(quadros / fps)] : []),
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-crf', op.qualidade || '16', '-preset', 'medium',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', saida],
  { stdio: ['pipe', 'inherit', 'inherit'] });
  const fim = once(ff, 'close');
  ff.stdin.on('error', () => {});

  const inicio = Date.now();
  for (let i = 0; i < quadros; i++) {
    const png = Buffer.from(await pagina.evaluate((n) => window.quadro(n), i), 'base64');
    if (ff.exitCode !== null) throw new Error('O FFmpeg parou antes da hora (veja a mensagem acima).');
    if (!ff.stdin.write(png)) await Promise.race([once(ff.stdin, 'drain'), fim]);
    if (i % fps === 0 || i === quadros - 1) process.stdout.write(`\r${Math.round(((i + 1) / quadros) * 100)}%   `);
  }
  ff.stdin.end();
  const [codigo] = await fim;
  if (codigo !== 0) throw new Error('O FFmpeg não conseguiu gravar o vídeo (veja a mensagem acima).');
  pronto = true;
  console.log(`\nPronto em ${Math.round((Date.now() - inicio) / 1000)}s: ${saida}`);
} catch (e) {
  console.error(`\n${e.message}`);
  process.exitCode = 1;
} finally {
  if (!pronto && ff) { ff.kill(); rmSync(saida, { force: true }); }
  await navegador?.close();
  servidor?.close();
}
