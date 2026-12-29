// Copy this file to create another scene.
// Golden rule: everything moves as a function of t (seconds). Do not use Date.now()
// or Math.random() inside update(), or the video will differ from the preview.
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const DURATION = 6;

export default {
  format: 'reels', // reels, feed, square, youtube or 4k
  fps: 30,
  duration: DURATION,

  create({ THREE, renderer, width, height }) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#1d3b36');
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.6;

    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 100);
    const distance = 9 / Math.min(1, camera.aspect); // fits every format

    const light = new THREE.DirectionalLight('#fff1d6', 2.5);
    light.position.set(4, 7, 6);
    scene.add(light);

    const group = new THREE.Group();
    scene.add(group);
    const rings = ['#f2b544', '#e4572e', '#f7ead2'].map((color, i) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.75 + i * 0.6, 0.2, 48, 160),
        new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, clearcoat: 1 }),
      );
      group.add(ring);
      return ring;
    });

    return {
      scene,
      camera,
      update(t) {
        const p = (t / DURATION) * Math.PI * 2; // one full turn makes a perfect loop
        rings.forEach((ring, i) => {
          ring.rotation.x = p * (i % 2 ? -1 : 1) + i * 0.5;
          ring.rotation.y = p + i * 0.7;
        });
        group.scale.setScalar(1 + Math.sin(p) * 0.05);
        camera.position.set(Math.sin(p) * 1.2, Math.cos(p) * 0.6, distance);
        camera.lookAt(0, 0, 0);
      },
    };
  },
};
