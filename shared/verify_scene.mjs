import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const epName = args.find((a) => a.startsWith('--episode='))?.split('=')[1]
  || process.env.EPISODE
  || '_starter';
const port = Number(args.find((a) => a.startsWith('--port='))?.split('=')[1] || 4178);
const targetCount = Math.max(6, Math.min(36, Number(args.find((a) => a.startsWith('--count='))?.split('=')[1] || 30)));
const showSafezone = args.includes('--safezone');

const candidateEp = path.resolve('episodes', epName);
const epDir = fs.existsSync(candidateEp) ? candidateEp : path.resolve(epName);
const cueMap = JSON.parse(fs.readFileSync(path.join(epDir, 'src', 'cue_map.json'), 'utf8'));
const duration = cueMap.duration || 30.0;
const fps = cueMap.fps || 24;
const endTime = Number(Math.max(0.1, duration - 1.0 / fps).toFixed(3));

const outDir = path.join(epDir, 'out', 'verify_kfs');
fs.mkdirSync(outDir, { recursive: true });

// Build event/stamp/loop-seam aware timestamps instead of blind spacing alone
const timesArg = args.find((a) => a.startsWith('--times='))?.split('=')[1];
let KEY_TIMES;
if (timesArg) {
  KEY_TIMES = timesArg.split(',').map(Number);
} else {
  const anchors = new Set([0.0, 0.35, endTime]);
  for (const t of Object.values(cueMap.EVENTS || {})) {
    if (typeof t === 'number' && t >= 0 && t < duration) {
      anchors.add(Number(Math.min(endTime, t + 0.25).toFixed(2)));
    }
  }
  for (const t of Object.values(cueMap.STAMPS || {})) {
    if (typeof t === 'number' && t >= 0 && t < duration) {
      anchors.add(Number(Math.min(endTime, t + 0.35).toFixed(2)));
    }
  }
  for (const arr of Object.values(cueMap.VO || {})) {
    if (Array.isArray(arr) && arr.length === 2) {
      anchors.add(Number(((arr[0] + arr[1]) * 0.5).toFixed(2)));
    }
  }
  // Fill any remaining budget evenly across timeline
  let sorted = [...anchors].sort((a, b) => a - b);
  const deduped = [];
  for (const t of sorted) {
    if (!deduped.length || t - deduped[deduped.length - 1] >= 0.4 || t === endTime) {
      deduped.push(t);
    }
  }
  if (deduped.length < targetCount) {
    for (let i = 0; i < targetCount; i++) {
      const f = Number(((i / Math.max(1, targetCount - 1)) * endTime).toFixed(2));
      if (!deduped.some((x) => Math.abs(x - f) < 0.35)) deduped.push(f);
    }
    deduped.sort((a, b) => a - b);
  }
  if (deduped.length > targetCount) {
    const picked = [deduped[0]];
    const inner = deduped.slice(1, -1);
    const keepN = targetCount - 2;
    for (let i = 0; i < keepN; i++) {
      picked.push(inner[Math.floor((i * inner.length) / keepN)]);
    }
    picked.push(deduped[deduped.length - 1]);
    KEY_TIMES = picked;
  } else {
    KEY_TIMES = deduped;
  }
}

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

const browser = await chromium.launch({
  headless: true,
  channel: 'chrome',
  args: ['--use-gl=angle', `--use-angle=${angleBackend}`, '--enable-webgl', '--ignore-gpu-blocklist'],
});

const consoleErrors = [];
const pageErrors = [];
const failedRequests = [];

const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text());
});
page.on('pageerror', (err) => pageErrors.push(String(err)));
page.on('requestfailed', (req) => failedRequests.push(`${req.url()}: ${req.failure()?.errorText || 'failed'}`));

await page.goto(`http://127.0.0.1:${port}/?capture=1${showSafezone ? '&safezone=1' : ''}`, { waitUntil: 'networkidle' });
await page.waitForFunction(() => Boolean(window.__renderReady) && document.fonts.status === 'loaded');

for (let i = 0; i < KEY_TIMES.length; i++) {
  await page.evaluate((t) => window.setTime(t), KEY_TIMES[i]);
  await page.screenshot({ path: path.join(outDir, `kf_${String(i).padStart(2, '0')}.png`) });
}

await browser.close();
console.log(JSON.stringify({ episode: epName, angleBackend, consoleErrors, pageErrors, failedRequests, count: KEY_TIMES.length, timestamps: KEY_TIMES }, null, 2));
if (consoleErrors.length || pageErrors.length || failedRequests.length) {
  process.exit(1);
}

const cols = Math.min(6, KEY_TIMES.length);
const rows = Math.ceil(KEY_TIMES.length / cols);
const sheetPath = path.join(epDir, 'out', 'verify_sheet.jpg');
const ff = spawnSync(
  'ffmpeg',
  ['-y', '-loglevel', 'error', '-i', path.join(outDir, 'kf_%02d.png'), '-vf', `scale=360:640,tile=${cols}x${rows}`, '-frames:v', '1', sheetPath],
  { stdio: 'inherit' },
);
if (ff.status === 0) console.log(`Wrote verification sheet: ${sheetPath}`);

// Export side-by-side Loop Seam check (frame_00 vs frame_last)
const seamPath = path.join(epDir, 'out', 'loop_seam.jpg');
const firstPng = path.join(outDir, 'kf_00.png');
const lastPng = path.join(outDir, `kf_${String(KEY_TIMES.length - 1).padStart(2, '0')}.png`);
const ffSeam = spawnSync(
  'ffmpeg',
  ['-y', '-loglevel', 'error', '-i', firstPng, '-i', lastPng, '-filter_complex', '[0:v]scale=360:640[a];[1:v]scale=360:640[b];[a][b]hstack=inputs=2', '-frames:v', '1', seamPath],
  { stdio: 'inherit' },
);
if (ffSeam.status === 0) console.log(`Wrote loop seam comparison: ${seamPath}`);

process.exit((ff.status || 0) || (ffSeam.status || 0));
