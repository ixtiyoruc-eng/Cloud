import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';

// Ishlatish: node render.mjs video        -> out/hook.mp4   (COMP=Reel node render.mjs video -> out/reel.mp4)
//            node render.mjs audio      -> out/<comp>.wav (faqat ovoz)
//            node render.mjs stills 6,16,30 -> out/still_N.png (tekshirish uchun)
const root = path.dirname(new URL(import.meta.url).pathname);
// Bulut muhitidagi tayyor Chromium; topilmasa Remotion o'zi yuklab oladi
const candidates = [
  process.env.REMOTION_CHROME,
  '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell',
].filter(Boolean);
const browserExecutable = candidates.find((p) => fs.existsSync(p)) || undefined;
fs.mkdirSync(path.join(root, 'out'), {recursive: true});
const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.ts'), publicDir: path.join(root, 'public')});
const composition = await selectComposition({serveUrl, id: process.env.COMP || 'Hook', browserExecutable});
const mode = process.argv[2] || 'video';
if (mode === 'stills') {
  for (const fr of (process.argv[3] || '0,6,16,23,30,35,40,60').split(',').map(Number)) {
    await renderStill({composition, serveUrl, frame: fr, output: path.join(root, `out/${(process.env.COMP||'hook').toLowerCase()}_${fr}.png`), browserExecutable, scale: Number(process.env.SCALE || 0.5)});
  }
} else if (mode === 'audio') {
  await renderMedia({composition, serveUrl, codec: 'wav', outputLocation: path.join(root, `out/${(process.env.COMP||'hook').toLowerCase()}.wav`), browserExecutable});
} else {
  await renderMedia({composition, serveUrl, codec: 'h264', crf: Number(process.env.CRF || 18), x264Preset: process.env.PRESET || undefined, outputLocation: path.join(root, `out/${(process.env.COMP||'hook').toLowerCase()}.mp4`), browserExecutable, concurrency: Number(process.env.CONC || 2), ...(process.env.FRAMES ? {frameRange: process.env.FRAMES.split('-').map(Number)} : {}), timeoutInMilliseconds: 120000, offthreadVideoCacheSizeInBytes: Number(process.env.CACHE_MB || 600) * 1024 * 1024,
    onProgress: ({renderedFrames}) => { if (renderedFrames % 50 === 0) console.log('kadr', renderedFrames); }});
}
console.log('done');
