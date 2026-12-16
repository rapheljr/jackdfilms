import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const cueMap = JSON.parse(fs.readFileSync(new URL('../src/cue_map.json', import.meta.url), 'utf8'));
const FPS = 24;
const DURATION = cueMap.duration || 102.4;
const TOTAL_FRAMES = Math.round(FPS * DURATION);

const args = process.argv.slice(2);
const pos = args.filter((a) => !a.startsWith('--'));
const framesDir = pos[0] || 'out/frames';
const audioWav = pos[1] || 'out/mix.wav';
const outMp4 = pos[2] || 'output/kerala_cartridge_reel.mp4';
const port = Number(args.find((a) => a.startsWith('--port='))?.split('=')[1] || 4178);
const workers = Math.max(1, Math.min(8, Number(args.find((a) => a.startsWith('--workers='))?.split('=')[1] || 4)));

fs.mkdirSync(framesDir, { recursive: true });
fs.mkdirSync(path.dirname(outMp4), { recursive: true });

const url = `http://127.0.0.1:${port}/?capture=1`;

let angleBackend = 'swiftshader';
{
  const b = await chromium.launch({
    headless: true,
    channel: 'chrome',
    args: ['--use-gl=angle', '--use-angle=metal', '--enable-webgl', '--ignore-gpu-blocklist'],
  });
  const pg = await b.newPage({ viewport: { width: 64, height: 64 } });
  await pg.setContent("<canvas id='c' width='64' height='64'></canvas>");
  const ok = await pg.evaluate(() => Boolean(document.getElementById('c').getContext('webgl2')));
  await b.close();
  if (ok) angleBackend = 'metal';
}

console.log(`Rendering ${TOTAL_FRAMES} frames (${FPS} fps x ${DURATION}s, workers=${workers}, ANGLE=${angleBackend})...`);
const tStart = Date.now();
const chunk = Math.ceil(TOTAL_FRAMES / workers);
const errors = [];

async function renderChunk(w) {
  const startIdx = w * chunk;
  const endIdx = Math.min(TOTAL_FRAMES, (w + 1) * chunk);
  if (startIdx >= endIdx) return;

  const browser = await chromium.launch({
    headless: true,
    channel: 'chrome',
    args: ['--use-gl=angle', `--use-angle=${angleBackend}`, '--enable-webgl', '--ignore-gpu-blocklist'],
  });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('pageerror', (err) => errors.push(`w${w}: ${err}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`w${w}: ${msg.text()}`);
  });

  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__renderReady) && document.fonts.status === 'loaded');

  for (let i = startIdx; i < endIdx; i++) {
    const t = i / FPS;
    await page.evaluate((timeVal) => window.setTime(timeVal), t);
    await page.screenshot({ path: path.join(framesDir, `frame_${String(i).padStart(4, '0')}.png`) });
    if ((i - startIdx) % 150 === 0) {
      console.log(`[w${w}] frame ${i}/${TOTAL_FRAMES} (${t.toFixed(2)}s)`);
    }
  }
  await browser.close();
}

await Promise.all(Array.from({ length: workers }, (_, w) => renderChunk(w)));
if (errors.length) {
  throw new Error(`Runtime errors during capture:\n${errors.join('\n')}`);
}

const renderSec = ((Date.now() - tStart) / 1000).toFixed(1);
console.log(`Frames captured in ${renderSec}s. Muxing ${outMp4}...`);

const ff = spawnSync(
  'ffmpeg',
  [
    '-y',
    '-framerate', String(FPS),
    '-i', path.join(framesDir, 'frame_%04d.png'),
    '-i', audioWav,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
    '-shortest', '-movflags', '+faststart',
    outMp4,
  ],
  { stdio: 'inherit' },
);
if (ff.status !== 0) {
  throw new Error(`ffmpeg exited with code ${ff.status}`);
}
console.log(`Saved ${outMp4} successfully.`);
