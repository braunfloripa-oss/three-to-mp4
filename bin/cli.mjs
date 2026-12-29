#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { exportScene } from '../src/export.mjs';
import { PACKAGE, findChrome, findFFmpeg, serve } from '../src/server.mjs';

const HELP = `three-to-mp4: render three.js scenes to MP4, frame by frame

  three-to-mp4 init              create scenes/example.js in this folder
  three-to-mp4 preview           open the preview in the browser
  three-to-mp4 export <scene>    write videos/<scene>-<size>.mp4
  three-to-mp4 check             check FFmpeg and Chrome

Export options
  --format <name>    reels, feed, square, youtube or 4k (default: the scene's)
  --size <WxH>       custom size, for example 1200x628
  --fps <number>     frame rate (default: the scene's)
  --audio <file>     soundtrack, cut to the scene's length
  --crf <number>     quality, 0 to 51, lower is better (default 16)
  --output <file>    output path
`;

async function main() {
  const text = { type: 'string' };
  const { values, positionals: [command, scene] } = parseArgs({
    allowPositionals: true,
    options: { format: text, size: text, fps: text, audio: text, crf: text, output: text, help: { type: 'boolean', short: 'h' }, version: { type: 'boolean', short: 'v' } },
  });
  const { help, version, ...options } = values;
  if (version) return console.log(JSON.parse(readFileSync(join(PACKAGE, 'package.json'))).version);
  if (help || !command) return console.log(HELP);
  const root = process.cwd();

  if (command === 'init') {
    const target = join(root, 'scenes', 'example.js');
    if (existsSync(target)) throw new Error('scenes/example.js already exists.');
    mkdirSync(join(root, 'scenes'), { recursive: true });
    copyFileSync(join(PACKAGE, 'scenes', 'example.js'), target);
    return console.log('Created scenes/example.js\nNext: three-to-mp4 preview');
  }
  if (command === 'check') {
    for (const [name, find] of [['Node', () => process.version], ['FFmpeg', () => findFFmpeg().version], ['Chrome', findChrome]]) {
      try { console.log(`OK       ${name}: ${find()}`); } catch (e) { console.log(`MISSING  ${name}: ${e.message}`); process.exitCode = 1; }
    }
    return;
  }
  if (command === 'preview') {
    const { port } = await serve(root, 5173).catch(() => serve(root, 0));
    const url = `http://127.0.0.1:${port}/`;
    console.log(`Preview: ${url}\nPress Ctrl + C to stop`);
    if (process.platform === 'darwin' && process.stdout.isTTY) spawn('open', [url]);
    return;
  }
  if (command === 'export') {
    const { file } = await exportScene(scene, { ...options, root, log: (s) => process.stdout.write(s) });
    return console.log(`Done: ${file}`);
  }
  throw new Error(`Unknown command: ${command}. See: three-to-mp4 --help`);
}

main().catch((e) => { console.error(`\n${e.message}`); process.exitCode = 1; });
