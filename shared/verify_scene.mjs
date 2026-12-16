import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const epName = args.find((a) => a.startsWith('--episode='))?.split('=')[1]
  || process.env.EPISODE
  || '_starter';
const port = Number(args.find((a) => a.startsWith('--port='))?.split('=')[1] || 4178);

const candidateEp = path.resolve('episodes', epName);
const epDir = fs.existsSync(candidateEp) ? candidateEp : path.resolve(epName);
const cueMap = JSON.parse(fs.readFileSync(path.join(epDir, 'src', 'cue_map.json'), 'utf8'));
const duration = cueMap.duration || 30.0;

const outDir = path.join(epDir, 'out', 'verify_kfs');
fs.mkdirSync(outDir, { recursive: true });

// Sample 30 evenly spaced timestamps across the full episode (0 -> duration)
const timesArg = args.find((a) => a.startsWith('--times='))?.split('=')[1];
const KEY_TIMES = timesArg
  ? timesArg.split(',').map(Number)
  : Array.from({ length: 30 }, (_, i) => Number(((i / 29) * Math.max(0.1, duration - 0.1)).toFixed(2)));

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
    // Fallback cleanly to next backend or bundled Chromium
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

await page.goto(`http://127.0.0.1:${port}/?capture=1`, { waitUntil: 'networkidle' });
await page.waitForFunction(() => Boolean(window.__renderReady) && document.fonts.status === 'loaded');

for (let i = 0; i < KEY_TIMES.length; i++) {
  await page.evaluate((t) => window.setTime(t), KEY_TIMES[i]);
  await page.screenshot({ path: path.join(outDir, `kf_${String(i).padStart(2, '0')}.png`) });
}

await browser.close();
console.log(JSON.stringify({ episode: epName, angleBackend, consoleErrors, pageErrors, failedRequests, count: KEY_TIMES.length }, null, 2));
if (consoleErrors.length || pageErrors.length || failedRequests.length) {
  process.exit(1);
}

// Tile sequential kf_%02d.png (portable across Windows & macOS — avoids Unix-only glob)
const sheetPath = path.join(epDir, 'out', 'verify_sheet.jpg');
const ff = spawnSync(
  'ffmpeg',
  ['-y', '-loglevel', 'error', '-i', path.join(outDir, 'kf_%02d.png'), '-vf', 'scale=360:640,tile=6x5', '-frames:v', '1', sheetPath],
  { stdio: 'inherit' },
);
if (ff.status === 0) console.log(`Wrote verification sheet: ${sheetPath}`);
process.exit(ff.status || 0);
