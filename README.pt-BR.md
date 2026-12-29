# three-to-mp4

Transforma cenas [three.js](https://threejs.org) em MP4 pela linha de comando, nos tamanhos das redes sociais.

![Duas cenas de exemplo: uma onda de barras e três anéis girando](docs/demo.gif)

Gravar a tela perde quadros quando a cena é pesada. Esta ferramenta desenha cada quadro no tempo exato e entrega ao FFmpeg, então o vídeo sai fluido, não importa quanto cada quadro demore.

[Read in English](README.md)

## O que precisa

Node.js 22.12 ou mais novo, [FFmpeg](https://ffmpeg.org) e Google Chrome.

Testado em Mac com Apple Silicon. O código também procura o Chrome e o FFmpeg no Linux e no Windows, mas ninguém testou ali ainda. Se você testar, conte como foi.

## Instalar

```bash
npm install -g github:braunfloripa-oss/three-to-mp4
```

## Usar

```bash
three-to-mp4 check            # confere se há FFmpeg e Chrome
three-to-mp4 init             # cria scenes/example.js
three-to-mp4 preview          # prévia no navegador
three-to-mp4 export example   # grava videos/example-1080x1920.mp4
```

| Opção | O que faz |
|---|---|
| `--format square` | `reels` 1080×1920, `feed` 1080×1350, `square` 1080×1080, `youtube` 1920×1080, `4k` 3840×2160 |
| `--size 1200x628` | qualquer tamanho par até 7680 |
| `--fps 60` | quadros por segundo |
| `--audio musica.mp3` | trilha, cortada na duração da cena |
| `--crf 12` | qualidade: número menor é melhor e gera arquivo maior (padrão 16) |
| `--output clipe.mp4` | caminho do arquivo |

## Criar uma cena

Copie [`scenes/example.js`](scenes/example.js) com outro nome. Tudo deve se mover em função de `t`, o tempo em segundos. Não use o relógio nem `Math.random()` dentro de `update()`, ou o vídeo sai diferente da prévia.

Imagens, modelos e fontes podem ficar em qualquer pasta do projeto. Na cena, o caminho começa na pasta do projeto: `/modelos/cadeira.glb`.

Só rode cenas em que você confia: elas são código e rodam no Chrome do seu computador.

## Colaborar

Veja [CONTRIBUTING.md](CONTRIBUTING.md). Pode escrever em português.

## Licença

[MIT](LICENSE)
