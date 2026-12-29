// Cena de exemplo: copie este arquivo para criar outra.
// Regra de ouro: tudo se move em função de t (segundos). Nada de Date.now() ou
// Math.random() dentro de atualizar(), senão o vídeo sai diferente da prévia.
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const DURACAO = 6;

export default {
  formato: 'reels', // reels, feed, quadrado, youtube ou 4k
  fps: 30,
  duracao: DURACAO,

  criar({ THREE, renderer, largura, altura }) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#1d3b36');
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.6;

    const camera = new THREE.PerspectiveCamera(35, largura / altura, 0.1, 100);
    const distancia = 9 / Math.min(1, camera.aspect); // cabe em qualquer formato

    const luz = new THREE.DirectionalLight('#fff1d6', 2.5);
    luz.position.set(4, 7, 6);
    scene.add(luz);

    const grupo = new THREE.Group();
    scene.add(grupo);
    const cores = ['#f2b544', '#e4572e', '#f7ead2'];
    const aneis = cores.map((cor, i) => {
      const anel = new THREE.Mesh(
        new THREE.TorusGeometry(0.75 + i * 0.6, 0.2, 48, 160),
        new THREE.MeshPhysicalMaterial({ color: cor, roughness: 0.28, clearcoat: 1 }),
      );
      grupo.add(anel);
      return anel;
    });

    return {
      scene,
      camera,
      atualizar(t) {
        const p = (t / DURACAO) * Math.PI * 2; // uma volta completa = loop perfeito
        aneis.forEach((anel, i) => {
          anel.rotation.x = p * (i % 2 ? -1 : 1) + i * 0.5;
          anel.rotation.y = p + i * 0.7;
        });
        grupo.scale.setScalar(1 + Math.sin(p) * 0.05);
        camera.position.set(Math.sin(p) * 1.2, Math.cos(p) * 0.6, distancia);
        camera.lookAt(0, 0, 0);
      },
    };
  },
};
