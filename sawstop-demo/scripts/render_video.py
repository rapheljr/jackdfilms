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

URL = "http://localhost:4173/?capture=1" + ("&nosubs=1" if args.nosubs else "")
FRAMES_DIR = args.frames_dir
AUDIO_WAV = args.audio_wav
OUT_MP4 = args.out_mp4

FPS = 30
DURATION = 14.0
TOTAL_FRAMES = int(FPS * DURATION)

os.makedirs(FRAMES_DIR, exist_ok=True)
os.makedirs(os.path.dirname(OUT_MP4), exist_ok=True)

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
    page.wait_for_function("() => Boolean(window.__sawstop)")

    for i in range(TOTAL_FRAMES):
        t = i / FPS
        page.evaluate("(t) => window.__sawstop.setTime(t)", t)
        frame_path = os.path.join(FRAMES_DIR, f"frame_{i:04d}.png")
        page.screenshot(path=frame_path)
        if i % 60 == 0:
            print(f"Captured frame {i}/{TOTAL_FRAMES} ({t:.2f}s)", flush=True)

    browser.close()

if errors:
    raise RuntimeError(f"Runtime errors during capture: {errors}")

cmd = [
    "ffmpeg", "-y",
    "-framerate", str(FPS),
    "-i", os.path.join(FRAMES_DIR, "frame_%04d.png"),
]
if AUDIO_WAV.lower() != "none":
    cmd += ["-i", AUDIO_WAV, "-c:a", "aac", "-b:a", "192k", "-shortest"]
cmd += [
    "-c:v", "libx264",
    "-preset", "medium",
    "-crf", "17",
    "-pix_fmt", "yuv420p",
    "-movflags", "+faststart",
    OUT_MP4,
]
subprocess.run(cmd, check=True)
print(f"Rendered final video: {OUT_MP4}")
