// Roda no navegador: serve tanto para a prévia quanto para a exportação.
import * as THREE from 'three';
import { FORMATOS } from './formatos.js';

const q = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);

async function montar(nome, formato) {
  const { default: cena } = await import(`/cenas/${nome}.js`);
  const [largura, altura] = FORMATOS[formato || cena.formato || 'reels'];
  const fps = Number(q.get('fps')) || cena.fps || 30;
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); // o arquivo sai no tamanho exato do formato
  renderer.setSize(largura, altura, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  const { scene, camera, atualizar, renderizar } = await cena.criar({ THREE, renderer, largura, altura });
  $('palco').replaceChildren(renderer.domElement);
  return {
    largura, altura, fps, duracao: cena.duracao, canvas: renderer.domElement,
    desenhar(t) {
      atualizar(t);
      if (renderizar) renderizar(); else renderer.render(scene, camera);
    },
    fechar() { renderer.dispose(); renderer.forceContextLoss(); },
  };
}

if (q.has('exportar')) {
  $('barra').remove();
  const p = await montar(q.get('cena'), q.get('formato'));
  await document.fonts.ready;
  window.quadro = (i) => { p.desenhar(i / p.fps); return p.canvas.toDataURL('image/png').slice(22); };
  window.info = { largura: p.largura, altura: p.altura, fps: p.fps, quadros: Math.round(p.duracao * p.fps) };
} else {
  let p, t = 0, tocando = true, antes = 0;
  const cenas = await (await fetch('/api/cenas')).json();
  for (const c of cenas) $('cena').add(new Option(c, c));
  $('formato').add(new Option('formato da cena', ''));
  for (const [n, [l, a]] of Object.entries(FORMATOS)) $('formato').add(new Option(`${n} (${l}×${a})`, n));
  if (cenas.includes(q.get('cena'))) $('cena').value = q.get('cena');

  const trocar = async () => {
    $('erro').textContent = '';
    p?.fechar(); p = null; t = 0;
    try { p = await montar($('cena').value, $('formato').value); }
    catch (e) { $('erro').textContent = `Erro na cena: ${e.message}`; console.error(e); }
  };
  $('cena').onchange = $('formato').onchange = trocar;
  $('play').onclick = () => { tocando = !tocando; $('play').textContent = tocando ? 'Pausar' : 'Tocar'; };
  $('linha').oninput = (e) => { if (p) t = e.target.value * p.duracao; };
  await trocar();
  requestAnimationFrame(function laco(agora) {
    if (p) {
      if (tocando) t = (t + (agora - antes) / 1000) % p.duracao;
      p.desenhar(t);
      $('linha').value = t / p.duracao;
      $('tempo').textContent = `${t.toFixed(2)} / ${p.duracao}s`;
    }
    antes = agora;
    requestAnimationFrame(laco);
  });
}
