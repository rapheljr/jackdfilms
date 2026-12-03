import argparse
from concurrent.futures import ProcessPoolExecutor
import os
import subprocess
import sys
import time
from playwright.sync_api import sync_playwright

FPS = 30
DURATION = 15.0
TOTAL_FRAMES = int(FPS * DURATION)


def resolve_angle_backend(requested):
    if requested != "auto":
        return requested
    if sys.platform == "darwin":
        with sync_playwright() as p:
            try:
                b = p.chromium.launch(
                    headless=True,
                    channel="chrome",
                    args=["--use-gl=angle", "--use-angle=metal", "--enable-webgl", "--ignore-gpu-blocklist"],
                )
                pg = b.new_page(viewport={"width": 64, "height": 64})
                pg.set_content("<canvas id='c' width='64' height='64'></canvas>")
                ok = pg.evaluate("() => Boolean(document.getElementById('c').getContext('webgl2'))")
                b.close()
                if ok:
                    return "metal"
            except Exception:
                pass
    return "swiftshader"


def _render_chunk(task):
    start_idx, end_idx, frames_dir, url, angle_backend, worker_id = task
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            channel="chrome",
            args=["--use-gl=angle", f"--use-angle={angle_backend}", "--enable-webgl", "--ignore-gpu-blocklist"],
        )
        page = browser.new_page(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)
        page.on("pageerror", lambda err: errors.append(f"w{worker_id}: {err}"))
        page.on("console", lambda msg: errors.append(f"w{worker_id}: {msg.text}") if msg.type == "error" else None)

        page.goto(url, wait_until="networkidle")
        page.wait_for_function("() => Boolean(window.__ricksclips)")

        for i in range(start_idx, end_idx):
            t = i / FPS
            page.evaluate("(t) => window.__ricksclips.setTime(t)", t)
            page.screenshot(path=os.path.join(frames_dir, f"frame_{i:04d}.png"))
            if (i - start_idx) % 75 == 0:
                print(f"[w{worker_id}] frame {i}/{TOTAL_FRAMES} ({t:.2f}s)", flush=True)

        browser.close()
    return errors


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("frames_dir")
    parser.add_argument("audio_wav")
    parser.add_argument("out_mp4")
    parser.add_argument("--nosubs", action="store_true")
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--angle", choices=("auto", "metal", "swiftshader"), default="auto")
    args = parser.parse_args()

    t0 = time.time()
    url = "http://localhost:4174/?capture=1" + ("&nosubs=1" if args.nosubs else "")
    os.makedirs(args.frames_dir, exist_ok=True)
    os.makedirs(os.path.dirname(args.out_mp4), exist_ok=True)

    angle_backend = resolve_angle_backend(args.angle)
    workers = max(1, min(args.workers, 8))
    chunk = (TOTAL_FRAMES + workers - 1) // workers
    tasks = [
        (w * chunk, min(TOTAL_FRAMES, (w + 1) * chunk), args.frames_dir, url, angle_backend, w)
        for w in range(workers)
        if w * chunk < TOTAL_FRAMES
    ]

    print(f"Rendering {TOTAL_FRAMES} frames (workers={len(tasks)}, ANGLE={angle_backend})...", flush=True)
    errors = []
    if len(tasks) == 1:
        errors.extend(_render_chunk(tasks[0]))
    else:
        with ProcessPoolExecutor(max_workers=len(tasks)) as pool:
            for errs in pool.map(_render_chunk, tasks):
                errors.extend(errs)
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
    print(f"Rendered final video in {time.time() - t0:.2f}s: {args.out_mp4}")


if __name__ == "__main__":
    main()
