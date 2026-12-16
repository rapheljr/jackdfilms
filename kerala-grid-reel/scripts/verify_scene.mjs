import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const outDir = process.argv[2] || "out/verify_frames";
const url = process.argv[3] || "http://localhost:4175/?capture=1";
fs.mkdirSync(outDir, { recursive: true });

// 30 representative keyframes covering all updated Kerala terms & synced 3.8-flash-tts beats across 104.0s
const KEY_TIMES = [
  0.5, 2.8, 7.6, 10.6, 12.1, 14.2, 19.7, 21.5,
  25.2, 27.3, 31.0, 36.2, 39.6, 42.6, 47.0, 48.3,
  50.0, 53.3, 56.6, 60.2, 62.4, 67.5, 68.5, 74.8,
  77.7, 80.5, 85.6, 88.9, 94.0, 103.8,
];

const consoleErrors = [];
const pageErrors = [];
const failedRequests = [];

const browser = await chromium.launch({
  headless: true,
  channel: "chrome",
  args: ["--use-gl=angle", "--use-angle=metal", "--enable-webgl", "--ignore-gpu-blocklist"],
});

const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
page.on("console", (msg) => {
  if (msg.type() === "error") consoleErrors.push(msg.text());
});
page.on("pageerror", (err) => pageErrors.push(String(err)));
page.on("requestfailed", (req) => failedRequests.push(`${req.url()}: ${req.failure()?.errorText || "failed"}`));

await page.goto(url, { waitUntil: "networkidle" });
await page.waitForFunction(() => Boolean(window.__keralagrid) && document.fonts.status === "loaded");

const states = [];
for (let idx = 0; idx < KEY_TIMES.length; idx++) {
  const t = KEY_TIMES[idx];
  const state = await page.evaluate((timeVal) => {
    window.__keralagrid.setTime(timeVal);
    return window.__keralagrid.getState();
  }, t);
  const name = `kf_${String(idx).padStart(2, "0")}_${t.toFixed(2).padStart(6, "0")}s.png`;
  await page.screenshot({ path: path.join(outDir, name) });
  states.push(state);
}

await browser.close();

console.log(JSON.stringify({ consoleErrors, pageErrors, failedRequests, count: states.length }, null, 2));
if (consoleErrors.length || pageErrors.length || failedRequests.length) {
  process.exit(1);
}
for (const s of states) {
  if (s.width !== 1080 || s.height !== 1920) {
    throw new Error(`Unexpected size: ${JSON.stringify(s)}`);
  }
}
