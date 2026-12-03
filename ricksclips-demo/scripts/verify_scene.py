import json
import os
import sys
from playwright.sync_api import sync_playwright

URL = "http://localhost:4174/?capture=1"
OUT_DIR = sys.argv[1] if len(sys.argv) > 1 else "verify_frames"
os.makedirs(OUT_DIR, exist_ok=True)

KEY_TIMES = [0.0, 1.8, 3.15, 5.8, 8.6, 12.25, 14.2]

console_errors = []
page_errors = []
failed_requests = []

with sync_playwright() as p:
    browser = p.chromium.launch(
        headless=True,
        channel="chrome",
        args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl"],
    )
    page = browser.new_page(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)

    page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
    page.on("pageerror", lambda err: page_errors.append(str(err)))
    page.on("requestfailed", lambda req: failed_requests.append(f"{req.url}: {req.failure}"))

    page.goto(URL, wait_until="networkidle")
    page.wait_for_function("() => Boolean(window.__ricksclips)")

    states = []
    for idx, t in enumerate(KEY_TIMES):
        state = page.evaluate(
            """(t) => {
                window.__ricksclips.setTime(t);
                return window.__ricksclips.getState();
            }""",
            t,
        )
        page.wait_for_timeout(40)
        shot_path = os.path.join(OUT_DIR, f"beat_{idx}_{t:.2f}s.png")
        page.screenshot(path=shot_path)
        states.append(state)

    browser.close()

report = {
    "console_errors": console_errors,
    "page_errors": page_errors,
    "failed_requests": failed_requests,
    "states": states,
}
print(json.dumps(report, indent=2))

if console_errors or page_errors or failed_requests:
    sys.exit(1)
for s in states:
    assert s["width"] == 1080 and s["height"] == 1920, f"Unexpected canvas size: {s}"
