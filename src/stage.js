// Runs in the browser, for both the preview and the export.
import * as THREE from 'three';
import { FORMATS, parseSize } from './formats.js';

const query = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);

async function mount(name, format) {
  const { default: scene } = await import(`/scenes/${name}.js`);
  if (!(scene?.duration > 0) || typeof scene.create !== 'function') throw new Error('a scene must export "duration" and "create()"');
  const [width, height] = parseSize(query.get('size')) || FORMATS[format || scene.format || 'reels'] || [];
  if (!width) throw new Error(`unknown format "${scene.format}"`);
  const fps = Number(query.get('fps')) || scene.fps || 30;
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); // the file has the exact size of the format
  renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  const view = await scene.create({ THREE, renderer, width, height });
  $('stage').replaceChildren(renderer.domElement);
  return {
    width, height, fps, duration: scene.duration, canvas: renderer.domElement,
    draw(t) {
      view.update(t);
      if (view.render) view.render(); else renderer.render(view.scene, view.camera);
    },
    close() { renderer.dispose(); renderer.forceContextLoss(); },
  };
}

if (query.has('export')) {
  $('bar').remove();
  const s = await mount(query.get('scene'), query.get('format'));
  await document.fonts.ready;
  window.frame = (i) => { s.draw(i / s.fps); return s.canvas.toDataURL('image/png').slice(22); };
  window.info = { width: s.width, height: s.height, fps: s.fps, frames: Math.max(1, Math.round(s.duration * s.fps)) };
} else {
  let s, t = 0, playing = true, before = 0;
  const scenes = await (await fetch('/@scenes')).json();
  for (const name of scenes) $('scene').add(new Option(name, name));
  $('format').add(new Option('scene format', ''));
  for (const [name, [w, h]] of Object.entries(FORMATS)) $('format').add(new Option(`${name} (${w}×${h})`, name));
  if (scenes.includes(query.get('scene'))) $('scene').value = query.get('scene');

  const change = async () => {
    $('error').textContent = '';
    s?.close(); s = null; t = 0;
    try { s = await mount($('scene').value, $('format').value); }
    catch (e) { $('error').textContent = `Scene error: ${e.message}`; console.error(e); }
  };
  $('scene').onchange = $('format').onchange = change;
  $('play').onclick = () => { playing = !playing; $('play').textContent = playing ? 'Pause' : 'Play'; };
  $('line').oninput = (e) => { if (s) t = e.target.value * s.duration; };
  if (scenes.length) await change(); else $('error').textContent = 'No scenes found in ./scenes. Create one with: three-to-mp4 init';
  requestAnimationFrame(function loop(now) {
    if (s) {
      if (playing) t = (t + (now - before) / 1000) % s.duration;
      s.draw(t);
      $('line').value = t / s.duration;
      $('time').textContent = `${t.toFixed(2)} / ${s.duration}s`;
    }
    before = now;
    requestAnimationFrame(loop);
  });
}
