# three-to-mp4

Render [three.js](https://threejs.org) scenes to MP4 from the command line, in the sizes social media uses.

![Two example scenes: a wave of bars and three rotating rings](docs/demo.gif)

Screen recording drops frames when a scene is heavy. This tool draws each frame at its exact time and hands it to FFmpeg, so the video is smooth no matter how long a frame takes to draw.

[Leia em português](README.pt-BR.md)

## Requirements

Node.js 22.12 or newer, [FFmpeg](https://ffmpeg.org) and Google Chrome.

Tested on macOS with Apple Silicon. The code looks for Chrome and FFmpeg on Linux and Windows too, but nobody has tested it there yet. Reports are welcome.

## Install

```bash
npm install -g github:braunfloripa-oss/three-to-mp4
```

## Use

```bash
three-to-mp4 check            # are FFmpeg and Chrome there?
three-to-mp4 init             # creates scenes/example.js
three-to-mp4 preview          # play, pause and scrub in the browser
three-to-mp4 export example   # writes videos/example-1080x1920.mp4
```

| Option | Effect |
|---|---|
| `--format square` | `reels` 1080×1920, `feed` 1080×1350, `square` 1080×1080, `youtube` 1920×1080, `4k` 3840×2160 |
| `--size 1200x628` | any even size up to 7680 |
| `--fps 60` | frame rate |
| `--audio music.mp3` | soundtrack, cut to the scene's length |
| `--crf 12` | x264 quality, lower is better and larger (default 16) |
| `--output clip.mp4` | output path |

If Chrome or FFmpeg is somewhere unusual, set the `CHROME` or `FFMPEG` variable to its path.

## Write a scene

A scene is a file in `scenes/`:

```js
export default {
  format: 'reels',
  fps: 30,
  duration: 4, // seconds

  create({ THREE, renderer, width, height }) {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.z = 5;
    const cube = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshNormalMaterial());
    scene.add(cube);

    return {
      scene,
      camera,
      update(t) {
        cube.rotation.y = (t / 4) * Math.PI * 2;
      },
    };
  },
};
```

- Move everything as a function of `t`. The clock and `Math.random()` inside `update()` make the video differ from the preview.
- `create()` can be `async`, to load models, textures or fonts. Paths start at the project folder: `/models/chair.glb`.
- Import add-ons from `three/addons/...`.
- Return a `render()` function to use your own post-processing instead of the default render.

See [`scenes/example.js`](scenes/example.js) and [`scenes/wave.js`](scenes/wave.js).

## Use it from Node

```js
import { exportScene } from 'three-to-mp4';

const { file } = await exportScene('example', { format: 'square', fps: 60 });
```

## Limits

- WebGL only. The WebGPU renderer is not supported yet.
- Frames travel as PNG, so 4K exports are slow.
- Only run scenes you trust: they are code, and they run in Chrome on your computer.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). First contributions are welcome, in English or Portuguese.

## License

[MIT](LICENSE)
