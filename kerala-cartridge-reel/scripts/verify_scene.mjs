import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const port = Number(args.find((a) => a.startsWith('--port='))?.split('=')[1] || 4178);
const url = `http://127.0.0.1:${port}/?capture=1`;
const outDir = 'out/verify_kfs';
fs.mkdirSync(outDir, { recursive: true });

// 30 representative keyframes covering every single beat, prop, HUD & pistol phase
const KEY_TIMES = [
  0.4, 3.0, 4.1, 5.5,
  8.8, 11.4, 13.6, 17.0,
  19.2, 21.0, 23.8, 28.8,
  31.2, 32.6, 37.8, 40.0,
  43.0, 46.5, 49.8, 52.4,
  56.8, 62.2, 68.0, 73.2,
  76.2, 83.8, 88.2, 92.8,
  94.8, 98.6,
];

const consoleErrors = [];
const pageErrors = [];
const failedRequests = [];

const browser = await chromium.launch({
  headless: true,
  channel: 'chrome',
  args: ['--use-gl=angle', '--use-angle=metal', '--enable-webgl', '--ignore-gpu-blocklist'],
});

const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text());
});
page.on('pageerror', (err) => pageErrors.push(String(err)));
page.on('requestfailed', (req) => failedRequests.push(`${req.url()}: ${req.failure()?.errorText || 'failed'}`));

await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForFunction(() => Boolean(window.__renderReady) && document.fonts.status === 'loaded');

for (let idx = 0; idx < KEY_TIMES.length; idx++) {
  const t = KEY_TIMES[idx];
  await page.evaluate((timeVal) => window.setTime(timeVal), t);
  const name = `kf_${String(idx).padStart(2, '0')}_${t.toFixed(2).padStart(6, '0')}s.png`;
  await page.screenshot({ path: path.join(outDir, name) });
}

await browser.close();

console.log(JSON.stringify({ consoleErrors, pageErrors, failedRequests, count: KEY_TIMES.length }, null, 2));
if (consoleErrors.length || pageErrors.length || failedRequests.length) {
  process.exit(1);
}
