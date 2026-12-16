import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const pos = args.filter((a) => !a.startsWith('--'));
const epName = args.find((a) => a.startsWith('--episode='))?.split('=')[1]
  || pos[0]
  || process.env.EPISODE
  || '_starter';
const port = Number(args.find((a) => a.startsWith('--port='))?.split('=')[1] || 4178);
const workers = Math.max(1, Math.min(8, Number(args.find((a) => a.startsWith('--workers='))?.split('=')[1] || 4)));

const candidateEp = path.resolve('episodes', epName);
const epDir = fs.existsSync(candidateEp) ? candidateEp : path.resolve(epName);
const cueMap = JSON.parse(fs.readFileSync(path.join(epDir, 'src', 'cue_map.json'), 'utf8'));

const FPS = cueMap.fps || 24;
const DURATION = cueMap.duration || 30.0;
const TOTAL_FRAMES = Math.round(FPS * DURATION);

const framesDir = path.join(epDir, 'out', 'frames');
const audioWav = path.join(epDir, 'out', 'mix.wav');
const slug = path.basename(epDir);
const outMp4 = pos[1] || path.join(epDir, 'output', `${slug}.mp4`);

fs.mkdirSync(framesDir, { recursive: true });
fs.mkdirSync(path.dirname(outMp4), { recursive: true });

const url = `http://127.0.0.1:${port}/?capture=1`;

const preferredAngle = process.platform === 'darwin'
  ? 'metal'
  : (process.platform === 'win32' ? 'd3d11' : 'swiftshader');

let angleBackend = 'swiftshader';
for (const candidate of [preferredAngle, 'swiftshader']) {
  try {
    const b = await chromium.launch({
      headless: true,
      channel: 'chrome',
      args: ['--use-gl=angle', `--use-angle=${candidate}`, '--enable-webgl', '--ignore-gpu-blocklist'],
    });
    const pg = await b.newPage({ viewport: { width: 64, height: 64 } });
    await pg.setContent("<canvas id='c' width='64' height='64'></canvas>");
    const ok = await pg.evaluate(() => Boolean(document.getElementById('c').getContext('webgl2')));
    await b.close();
    if (ok) {
      angleBackend = candidate;
      break;
    }
  } catch {
    // Fallback cleanly
  }
}

console.log(`Rendering ${slug}: ${TOTAL_FRAMES} frames (${FPS} fps x ${DURATION}s, workers=${workers}, ANGLE=${angleBackend})...`);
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
if (errors.length) throw new Error(`Runtime errors during capture:\n${errors.join('\n')}`);

console.log(`Frames captured in ${((Date.now() - tStart) / 1000).toFixed(1)}s. Muxing ${outMp4}...`);
const hasAudio = fs.existsSync(audioWav);
const ffArgs = [
  '-y',
  '-framerate', String(FPS),
  '-i', path.join(framesDir, 'frame_%04d.png'),
  ...(hasAudio ? ['-i', audioWav] : []),
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p',
  ...(hasAudio ? ['-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest'] : []),
  '-movflags', '+faststart',
  outMp4,
];
const ff = spawnSync('ffmpeg', ffArgs, { stdio: 'inherit' });
if (ff.status !== 0) throw new Error(`ffmpeg exited with code ${ff.status}`);
console.log(`Saved ${outMp4} successfully.`);
