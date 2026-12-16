import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const outDir = process.argv[2] || "out/verify_frames";
const url = process.argv[3] || "http://localhost:4177/?capture=1";
fs.mkdirSync(outDir, { recursive: true });

// 28 representative keyframes across all 7 shots, stamps, closeups, and crash
const KEY_TIMES = [
  0.8, 2.8, 4.1, 6.8, 10.2, 13.5, 17.1,
  18.8, 22.0, 26.85, 31.2, 35.1, 37.8, 41.0,
  44.5, 46.2, 48.8, 52.3, 56.2, 61.5, 64.5,
  68.0, 70.1, 72.8, 74.7, 76.8, 78.2, 79.4,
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
await page.waitForFunction(() => Boolean(window.__keralarail) && document.fonts.status === "loaded");

const states = [];
for (let idx = 0; idx < KEY_TIMES.length; idx++) {
  const t = KEY_TIMES[idx];
  const state = await page.evaluate((timeVal) => {
    window.__keralarail.setTime(timeVal);
    return window.__keralarail.getState();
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
