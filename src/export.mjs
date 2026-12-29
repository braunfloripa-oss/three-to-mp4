import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import puppeteer from 'puppeteer-core';
import { FORMATS, parseSize } from './formats.js';
import { findChrome, findFFmpeg, listScenes, serve } from './server.mjs';

export async function exportScene(name, options = {}) {
  const { root = process.cwd(), format, size, fps, audio, crf = 16, output, log = () => {} } = options;
  const scenes = listScenes(root);
  if (!scenes.length) throw new Error('No scenes found in ./scenes. Create one with: three-to-mp4 init');
  if (!scenes.includes(name)) throw new Error(`Choose a scene to export: ${scenes.join(', ')}`);
  if (format && !Object.hasOwn(FORMATS, format)) throw new Error(`Unknown format. Use: ${Object.keys(FORMATS).join(', ')}`);
  if (size && !parseSize(size)) throw new Error('Size must be even numbers from 16 to 7680, for example 1080x1920');
  if (fps !== undefined && !(Number(fps) > 0)) throw new Error('fps must be a positive number');
  if (!(Number(crf) >= 0 && Number(crf) <= 51)) throw new Error('crf must be between 0 and 51');
  const track = audio && resolve(root, audio);
  if (track && !existsSync(track)) throw new Error(`Audio not found: ${track}`);

  const ffmpeg = findFFmpeg().path;
  let browser, server, encoder, file, done = false;
  try {
    const local = await serve(root);
    server = local.server;
    browser = await puppeteer.launch({
      executablePath: findChrome(), headless: true, protocolTimeout: 600000,
      args: ['--ignore-gpu-blocklist', '--force-color-profile=srgb', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
        ...(process.platform === 'linux' ? ['--enable-unsafe-swiftshader', '--no-sandbox'] : [])],
    });
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const query = new URLSearchParams({ export: 1, scene: name, format: format || '', size: size || '', fps: fps || '' });
    await page.goto(`http://127.0.0.1:${local.port}/?${query}`);
    for (let i = 0; !(await page.evaluate(() => !!window.info)); i++) {
      if (errors.length) throw new Error(`Scene error: ${errors[0]}`);
      if (i > 600) throw new Error('The scene took too long to load.');
      await new Promise((r) => setTimeout(r, 100));
    }
    const { width, height, fps: rate, frames } = await page.evaluate(() => window.info);

    file = output ? resolve(root, output) : join(root, 'videos', `${name}-${width}x${height}.mp4`);
    mkdirSync(dirname(file), { recursive: true });
    log(`${name}: ${width}x${height}, ${rate} fps, ${frames} frames\n`);
    encoder = spawn(ffmpeg, ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'png', '-framerate', String(rate), '-i', '-',
      ...(track ? ['-i', track, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '192k', '-af', 'apad', '-t', String(frames / rate)] : []),
      '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
      '-c:v', 'libx264', '-crf', String(crf), '-preset', 'medium',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', file],
    { stdio: ['pipe', 'inherit', 'inherit'] });
    const closed = once(encoder, 'close');
    encoder.stdin.on('error', () => {});

    for (let i = 0; i < frames; i++) {
      const png = Buffer.from(await page.evaluate((n) => window.frame(n), i), 'base64');
      if (encoder.exitCode !== null) throw new Error('FFmpeg stopped early (see the message above).');
      if (!encoder.stdin.write(png)) await Promise.race([once(encoder.stdin, 'drain'), closed]);
      if (i % Math.ceil(rate) === 0 || i === frames - 1) log(`\r${Math.round(((i + 1) / frames) * 100)}%   `);
    }
    encoder.stdin.end();
    const [code] = await closed;
    if (code !== 0) throw new Error('FFmpeg could not write the video (see the message above).');
    done = true;
    log('\n');
    return { file, width, height, fps: rate, frames };
  } finally {
    if (!done && encoder) { encoder.kill(); rmSync(file, { force: true }); }
    await browser?.close();
    server?.close();
  }
}
