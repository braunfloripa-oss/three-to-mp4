import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { parseSize } from '../src/formats.js';
import { listScenes, resolveFile, serve } from '../src/server.mjs';

const base = mkdtempSync(join(tmpdir(), 'three-to-mp4-'));
const root = join(base, 'project');
mkdirSync(join(root, 'scenes'), { recursive: true });
writeFileSync(join(root, 'scenes', 'b.js'), '');
writeFileSync(join(root, 'scenes', 'a.js'), '');
writeFileSync(join(root, '.env'), 'SECRET=1');
writeFileSync(join(base, 'outside.txt'), 'outside');
after(() => rmSync(base, { recursive: true, force: true }));

const status = (port, path, host) => new Promise((ok, fail) => {
  http.get({ host: '127.0.0.1', port, path, headers: host ? { host } : {} }, (res) => { res.resume(); ok(res.statusCode); }).on('error', fail);
});

test('parseSize accepts only even sizes in range', () => {
  assert.deepEqual(parseSize('1200x628'), [1200, 628]);
  for (const bad of ['', null, '1201x628', '0x0', '9000x100', 'abc', '100x']) assert.equal(parseSize(bad), null);
});

test('scenes are listed in order', () => {
  assert.deepEqual(listScenes(root), ['a', 'b']);
  assert.deepEqual(listScenes(base), []);
});

test('files outside the project and hidden files are not served', (t) => {
  assert.ok(resolveFile(root, '/scenes/a.js'));
  assert.ok(resolveFile(root, '/@three/build/three.module.js'));
  for (const path of ['/../outside.txt', '/@tool/../package.json', '/@three/../../package.json', '/.env', '/scenes']) assert.equal(resolveFile(root, path), null);
  try { symlinkSync(join(base, 'outside.txt'), join(root, 'link.txt')); } catch { t.diagnostic('symlinks not available'); return; }
  assert.equal(resolveFile(root, '/link.txt'), null);
});

test('the server refuses other hosts', async () => {
  const { server, port } = await serve(root);
  try {
    assert.equal(await status(port, '/'), 200);
    assert.equal(await status(port, '/', 'evil.example'), 403);
    assert.equal(await status(port, '/%2e%2e/outside.txt'), 404);
    assert.equal(await status(port, '/%'), 400);
  } finally { server.close(); }
});
