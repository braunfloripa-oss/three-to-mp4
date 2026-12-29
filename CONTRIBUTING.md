# Contributing

Issues and pull requests are welcome, in English or Portuguese.

## Run it locally

```bash
git clone https://github.com/braunfloripa-oss/three-to-mp4.git
cd three-to-mp4
npm install
npm test
npm run preview
```

The tests export small real videos, so they need FFmpeg and Google Chrome.

## Good places to start

- Run the tests on Linux or Windows and report what happens.
- Add an example scene to `scenes/`: text, a loaded model, post-processing or shaders.
- Translate the README.
- Add a transparent background export (WebM or ProRes 4444).
- Make frame transfer faster than PNG.
- Support the WebGPU renderer.

For a larger change, open an issue first so we can agree on the approach.

## Pull requests

- Keep each one about a single change.
- Add or update a test when behaviour changes.
- For an example scene, use only assets you have the right to share, and include their licence.

## Where things are

| File | Role |
|---|---|
| `bin/cli.mjs` | commands and options |
| `src/export.mjs` | drives Chrome and FFmpeg |
| `src/server.mjs` | local server, finds Chrome and FFmpeg |
| `src/stage.js` | runs in the browser, draws each frame |
