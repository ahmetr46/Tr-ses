// Storyboard: her durağın bir karesi + kontakt baskı. Kullanım: node tools/storyboard.mjs [etiket] [DURAK:sn,DURAK:sn,...]
import { bundle } from '@remotion/bundler';
import { selectComposition, renderStill } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const tag = process.argv[2] ?? 'v1';
const out = path.resolve('out/storyboard', tag);
mkdirSync(out, { recursive: true });
// durak → anahtar kelime anı (saniye)
const SHOTS = process.argv[3]
  ? process.argv[3].split(',').map((x) => { const [id, t] = x.split(':'); return [id, Number(t)]; })
  : [['A1', 2.1], ['A2', 9.95], ['A3', 13.0], ['A4', 19.9], ['A5', 22.0], ['A6', 27.2]];
const COLS = Math.min(SHOTS.length, 6);
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const chromiumOptions = { gl: process.platform === 'win32' ? 'angle' : 'swangle' };
const composition = await selectComposition({ serveUrl, id: process.env.COMP ?? 'Video', chromiumOptions });
for (const [id, t] of SHOTS) {
  const frame = Math.round(t * 30);
  await renderStill({ serveUrl, composition, frame, output: path.join(out, `${id}.png`), chromiumOptions });
  console.log('kare', id, frame);
}
execFileSync('ffmpeg', ['-v', 'error', '-y', ...SHOTS.flatMap(([id]) => ['-i', path.join(out, `${id}.png`)]),
  '-filter_complex', SHOTS.map((_, i) => `[${i}]scale=360:640[s${i}]`).join(';') + ';' +
  SHOTS.map((_, i) => `[s${i}]`).join('') + `xstack=inputs=${SHOTS.length}:fill=black:layout=` +
  SHOTS.map((_, i) => `${(i % COLS) * 360}_${Math.floor(i / COLS) * 640}`).join('|'),
  path.join(out, 'storyboard.png')]);
console.log('storyboard', path.join(out, 'storyboard.png'));
