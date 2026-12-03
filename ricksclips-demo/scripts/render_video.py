import argparse
import os
import subprocess
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("frames_dir")
parser.add_argument("audio_wav")
parser.add_argument("out_mp4")
parser.add_argument("--nosubs", action="store_true")
args = parser.parse_args()

URL = "http://localhost:4174/?capture=1" + ("&nosubs=1" if args.nosubs else "")
FPS = 30
DURATION = 15.0
TOTAL_FRAMES = int(FPS * DURATION)

os.makedirs(args.frames_dir, exist_ok=True)
os.makedirs(os.path.dirname(args.out_mp4), exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(
        headless=True,
        channel="chrome",
        args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl"],
    )
    page = browser.new_page(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)

    page.goto(URL, wait_until="networkidle")
    page.wait_for_function("() => Boolean(window.__ricksclips)")

    for i in range(TOTAL_FRAMES):
        t = i / FPS
        page.evaluate("(t) => window.__ricksclips.setTime(t)", t)
        page.screenshot(path=os.path.join(args.frames_dir, f"frame_{i:04d}.png"))
        if i % 75 == 0:
            print(f"Captured frame {i}/{TOTAL_FRAMES} ({t:.2f}s)", flush=True)

    browser.close()

if errors:
    raise RuntimeError(f"Runtime errors during capture: {errors}")

cmd = [
    "ffmpeg", "-y",
    "-framerate", str(FPS),
    "-i", os.path.join(args.frames_dir, "frame_%04d.png"),
]
if args.audio_wav.lower() != "none":
    cmd += ["-i", args.audio_wav, "-c:a", "aac", "-b:a", "192k", "-shortest"]
cmd += [
    "-c:v", "libx264",
    "-preset", "medium",
    "-crf", "17",
    "-pix_fmt", "yuv420p",
    "-movflags", "+faststart",
    args.out_mp4,
]
subprocess.run(cmd, check=True)
print(f"Rendered final video: {args.out_mp4}")
