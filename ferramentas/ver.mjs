import { spawn } from 'node:child_process';
import { servir } from './base.mjs';
const { porta } = await servir(5173).catch(() => servir(0));
const url = `http://127.0.0.1:${porta}/`;
console.log(`Prévia aberta em ${url}\nPara encerrar: Ctrl + C`);
if (process.platform === 'darwin') spawn('open', [url]);
