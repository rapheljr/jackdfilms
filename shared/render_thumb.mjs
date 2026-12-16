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
const tArg = args.find((a) => a.startsWith('--t='))?.split('=')[1];
const titleArg = args.find((a) => a.startsWith('--title='))?.split('=')[1];
const subArg = args.find((a) => a.startsWith('--sub='))?.split('=')[1];
const kickerArg = args.find((a) => a.startsWith('--kicker='))?.split('=')[1];

const candidateEp = path.resolve('episodes', epName);
const epDir = fs.existsSync(candidateEp) ? candidateEp : path.resolve(epName);
const slug = path.basename(epDir);
const outPng = path.join(epDir, 'output', `${slug}_thumb.png`);
const checkJpg = path.join(epDir, 'out', 'thumb_check.jpg');

fs.mkdirSync(path.dirname(outPng), { recursive: true });
fs.mkdirSync(path.dirname(checkJpg), { recursive: true });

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
    // Fallback
  }
}

const browser = await chromium.launch({
  headless: true,
  channel: 'chrome',
  args: ['--use-gl=angle', `--use-angle=${angleBackend}`, '--enable-webgl', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
await page.goto(`http://127.0.0.1:${port}/?capture=1`, { waitUntil: 'networkidle' });
await page.waitForFunction(() => Boolean(window.__renderReady) && document.fonts.status === 'loaded');

await page.evaluate((payload) => window.setThumb(payload), {
  ...(tArg !== undefined ? { t: Number(tArg) } : {}),
  ...(titleArg !== undefined ? { title: titleArg } : {}),
  ...(subArg !== undefined ? { sub: subArg } : {}),
  ...(kickerArg !== undefined ? { kicker: kickerArg } : {}),
});

await page.screenshot({ path: outPng });
await browser.close();
console.log(`Saved 9:16 thumbnail: ${outPng}`);

// Side-by-side QA check image: full 9:16 Reels cover (left) vs center 1:1 Profile Grid crop (right)
const ff = spawnSync(
  'ffmpeg',
  [
    '-y', '-loglevel', 'error',
    '-i', outPng,
    '-filter_complex',
    '[0:v]scale=360:640[full];[0:v]crop=1080:1080:0:420,scale=360:360,pad=360:640:0:140:color=0x181c22[grid];[full][grid]hstack=inputs=2',
    '-frames:v', '1', checkJpg,
  ],
  { stdio: 'inherit' },
);
if (ff.status === 0) console.log(`Saved 9:16 + 1:1 grid safe-zone check: ${checkJpg}`);
process.exit(ff.status || 0);
