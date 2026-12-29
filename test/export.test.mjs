import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { exportScene } from '../src/export.mjs';
import { PACKAGE, findFFmpeg } from '../src/server.mjs';

const root = mkdtempSync(join(tmpdir(), 'three-to-mp4-'));
after(() => rmSync(root, { recursive: true, force: true }));
const cli = (...args) => spawnSync(process.execPath, [join(PACKAGE, 'bin', 'cli.mjs'), ...args], { cwd: root, encoding: 'utf8' });
const ffmpeg = (...args) => execFileSync(findFFmpeg().path, ['-v', 'error', ...args], { cwd: root, maxBuffer: 1e8 });
const frames = (file) => ffmpeg('-i', file, '-map', '0:v', '-f', 'framemd5', '-').toString().split('\n').filter((l) => l && !l.startsWith('#'));

test('init creates a scene once', () => {
  assert.equal(cli('init').status, 0);
  assert.ok(existsSync(join(root, 'scenes', 'example.js')));
  assert.equal(cli('init').status, 1);
});

test('exports every frame at the requested size, and the result repeats', async () => {
  const options = { root, size: '160x284', fps: 5 };
  const first = await exportScene('example', { ...options, output: 'one.mp4' });
  await exportScene('example', { ...options, output: 'two.mp4' });
  assert.deepEqual([first.width, first.height, first.frames], [160, 284, 30]);
  const one = frames('one.mp4');
  assert.equal(one.length, 30);
  assert.ok(new Set(one.map((l) => l.split(',').pop())).size > 20, 'the picture moves');
  const hash = (lines) => createHash('md5').update(lines.join()).digest('hex');
  assert.equal(hash(one), hash(frames('two.mp4')));
});

test('adds a soundtrack cut to the length of the scene', async () => {
  ffmpeg('-f', 'lavfi', '-i', 'sine=440:d=9', 'tone.wav');
  await exportScene('example', { root, size: '64x64', fps: 5, audio: 'tone.wav', output: 'sound.mp4' });
  const pcm = ffmpeg('-i', 'sound.mp4', '-map', '0:a', '-f', 's16le', '-ac', '1', '-ar', '8000', '-');
  assert.ok(Math.abs(pcm.length / 16000 - 6) < 0.2);
});

test('a broken scene fails with its message and leaves no file', async () => {
  mkdirSync(join(root, 'scenes'), { recursive: true });
  writeFileSync(join(root, 'scenes', 'broken.js'), 'export default { duration: 1, create() { throw new Error("oops"); } };');
  await assert.rejects(exportScene('broken', { root, output: 'broken.mp4' }), /oops/);
  assert.ok(!existsSync(join(root, 'broken.mp4')));
});

test('wrong options are explained', () => {
  for (const args of [['export', 'nope'], ['export', 'example', '--format=x'], ['export', 'example', '--size=3x3'], ['export', 'example', '--fps=-1'], ['export', 'example', '--crf=99'], ['export', 'example', '--audio=no.mp3'], ['dance']]) {
    const r = cli(...args);
    assert.equal(r.status, 1, args.join(' '));
    assert.ok(r.stderr.trim());
  }
});
