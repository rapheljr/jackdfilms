#!/usr/bin/env python3
"""Verify brand-xray-demo keyframes across all 5 beats + EN/ML HarfBuzz caption rendering."""

import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

out_dir = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/brand_xray_verify")
out_dir.mkdir(parents=True, exist_ok=True)

BEATS = [
    ("beat_1_hook", 1.2, "en"),
    ("beat_1_ml", 1.2, "ml"),
    ("beat_2_uv", 5.8, "en"),
    ("beat_3_rollers", 12.6, "en"),
    ("beat_4_reject", 20.1, "ml"),
    ("beat_5_relock", 25.5, "en"),
]

console_errors, page_errors, failed_requests = [], [], []

with sync_playwright() as p:
    browser = p.chromium.launch(
        headless=True,
        channel="chrome",
        args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl"],
    )
    page = browser.new_page(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: page_errors.append(str(e)))
    page.on("requestfailed", lambda r: failed_requests.append(r.url))

    page.goto("http://localhost:4175/?capture=1&lang=en", wait_until="networkidle")
    page.wait_for_function("() => Boolean(window.__brandXray)")

    for name, ts, lang in BEATS:
        page.evaluate("([t, l]) => { window.__brandXray.setLang(l); window.__brandXray.setTime(t); }", [ts, lang])
        page.wait_for_timeout(40)
        p_out = out_dir / f"{name}_{ts:.2f}s.png"
        page.screenshot(path=str(p_out))
        print("Saved:", p_out)

    browser.close()

print("console_errors:", console_errors)
print("page_errors:", page_errors)
print("failed_requests:", failed_requests)
if console_errors or page_errors or failed_requests:
    sys.exit(1)
