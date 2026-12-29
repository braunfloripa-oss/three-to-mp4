// Thousands of bars in one instanced mesh, moving in a looping wave.
const DURATION = 4;
const SIDE = 60;

export default {
  format: 'square',
  fps: 30,
  duration: DURATION,

  create({ THREE, width, height }) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0f1c2e');
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 200);
    const pull = 1 / Math.min(1, camera.aspect);
    camera.position.set(26 * pull, 24 * pull, 26 * pull);
    camera.lookAt(0, 0, 0);
    scene.add(new THREE.HemisphereLight('#cfe3ff', '#24324a', 1.6));
    const sun = new THREE.DirectionalLight('#ffe2b8', 3);
    sun.position.set(-8, 14, 4);
    scene.add(sun);

    const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 1, 0.22), new THREE.MeshStandardMaterial({ roughness: 0.45 }), SIDE * SIDE);
    scene.add(bars);
    const low = new THREE.Color('#2f6fd0');
    const high = new THREE.Color('#ffb347');
    const color = new THREE.Color();
    const item = new THREE.Object3D();

    return {
      scene,
      camera,
      update(t) {
        const p = (t / DURATION) * Math.PI * 2;
        for (let i = 0; i < SIDE * SIDE; i++) {
          const x = ((i % SIDE) - (SIDE - 1) / 2) * 0.3;
          const z = (Math.floor(i / SIDE) - (SIDE - 1) / 2) * 0.3;
          const level = 0.5 + 0.5 * Math.sin(Math.hypot(x, z) * 1.1 - p);
          const size = 0.3 + level * 2.6;
          item.position.set(x, size / 2 - 1, z);
          item.scale.set(1, size, 1);
          item.updateMatrix();
          bars.setMatrixAt(i, item.matrix);
          bars.setColorAt(i, color.copy(low).lerp(high, level));
        }
        bars.instanceMatrix.needsUpdate = true;
        bars.instanceColor.needsUpdate = true;
      },
    };
  },
};
