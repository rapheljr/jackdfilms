import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const outDir = process.argv[2] || "out/verify_frames";
const url = process.argv[3] || "http://localhost:4176/?capture=1";
fs.mkdirSync(outDir, { recursive: true });

// 30 representative keyframes covering every shot, cutaway, stamp, HUD, and finale across 104.0s
const KEY_TIMES = [
  0.5, 2.1, 4.2, 6.2, 10.1, 13.0, 15.8, 17.6,
  20.2, 22.8, 25.7, 28.5, 32.4, 36.4, 40.4, 44.4,
  47.8, 52.9, 58.1, 61.5, 65.2, 69.4, 72.5, 75.5,
  78.9, 84.8, 88.7, 94.2, 96.6, 100.8,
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
await page.waitForFunction(() => Boolean(window.__keraladrone) && document.fonts.status === "loaded");

const states = [];
for (let idx = 0; idx < KEY_TIMES.length; idx++) {
  const t = KEY_TIMES[idx];
  const state = await page.evaluate((timeVal) => {
    window.__keraladrone.setTime(timeVal);
    return window.__keraladrone.getState();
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
