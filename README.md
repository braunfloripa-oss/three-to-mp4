# three-to-mp4

Render [three.js](https://threejs.org) scenes to MP4 in social media formats. Every frame is drawn at its exact time and sent to FFmpeg, so the video does not drop frames, even when the scene is too heavy to play in real time.

[Português](#português)

## Requirements

Node.js, FFmpeg and Google Chrome. Tested on macOS (Apple Silicon). Linux paths are included but untested. Set `FFMPEG` or `CHROME` if they are installed elsewhere.

## Use

```bash
npm install
npm run verificar            # check what is missing
npm run ver                  # preview in the browser
npm run exportar -- exemplo  # writes videos/exemplo-1080x1920.mp4
```

| Option | Effect |
|---|---|
| `--formato=feed` | `reels` 1080×1920, `feed` 1080×1350, `quadrado` 1080×1080, `youtube` 1920×1080, `4k` 3840×2160 |
| `--fps=60` | frame rate (default: the scene's own) |
| `--audio=audio/music.mp3` | adds a soundtrack, cut to the scene's length |
| `--qualidade=12` | x264 CRF, lower is better and larger (default 16) |
| `--saida=name` | output file name |

## Write a scene

Copy `cenas/exemplo.js`. A scene exports its format, fps, duration and a `criar()` function that returns `scene`, `camera` and `atualizar(t)`. Move everything as a function of `t` (seconds), never from the clock or random numbers inside `atualizar`, so the export matches the preview.

## Português

Transforma cenas three.js em MP4 nos formatos de Reels, feed, quadrado, YouTube e 4K. Cada quadro é desenhado no tempo exato e enviado ao FFmpeg, então o vídeo não perde quadros mesmo em cenas pesadas.

Precisa de Node.js, FFmpeg e Google Chrome. Use os comandos da tabela acima. No Mac, dois cliques em `Ver animacoes.command` abrem a prévia. Para criar uma cena, copie `cenas/exemplo.js`.

## License

MIT
