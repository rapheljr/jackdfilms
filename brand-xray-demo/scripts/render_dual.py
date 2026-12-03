#!/usr/bin/env python3
"""Render one lossless 840-frame 1080x1920 WebGL pass via GPU Metal + parallel workers, then mux dual EN + ML MP4s directly from PNGs."""

from __future__ import annotations

import argparse
import json
import sys
import time
import subprocess
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from playwright.sync_api import sync_playwright

PROJECT = Path(__file__).resolve().parent.parent
FPS = 30
DUR = 28.0
TOTAL_FRAMES = int(FPS * DUR)  # 840


def resolve_angle_backend(requested: str) -> str:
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


def browser_args(angle_backend: str) -> list[str]:
    return [
        "--use-gl=angle",
        f"--use-angle={angle_backend}",
        "--enable-webgl",
        "--ignore-gpu-blocklist",
    ]


def _render_chunk(task: tuple[int, int, str, str, int]) -> list[str]:
    start_idx, end_idx, frames_dir_str, angle_backend, worker_id = task
    frames_dir = Path(frames_dir_str)
    errors: list[str] = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, channel="chrome", args=browser_args(angle_backend))
        page = browser.new_page(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)
        page.on("pageerror", lambda err: errors.append(f"w{worker_id}: {err}"))
        page.on("console", lambda msg: errors.append(f"w{worker_id}: {msg.text}") if msg.type == "error" else None)

        page.goto("http://localhost:4175/?capture=1&nosubs=1", wait_until="networkidle")
        page.wait_for_function("() => Boolean(window.__brandXray)")
        if worker_id == 0:
            page.evaluate("() => window.__brandXray.setTime(5.8)")
            if page.locator("#subtitle-bar").is_visible():
                raise RuntimeError("#subtitle-bar must be hidden in ?nosubs=1 clean pass")

        for i in range(start_idx, end_idx):
            t = i / FPS
            page.evaluate("(ts) => window.__brandXray.setTime(ts)", t)
            page.screenshot(path=str(frames_dir / f"frame_{i:04d}.png"))
            if (i - start_idx) % 70 == 0:
                print(f"[w{worker_id}] frame {i}/{TOTAL_FRAMES} ({t:.2f}s)", flush=True)

        browser.close()
    return errors


def capture_caption_plates(subs_dir: Path, cues: dict, angle_backend: str) -> dict[str, list[dict]]:
    plates: dict[str, list[dict]] = {}
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, channel="chrome", args=browser_args(angle_backend))
        sub_page = browser.new_page(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)
        sub_page.set_content(
            """<!doctype html><html><head><meta charset="utf-8" /><style>
            * { box-sizing: border-box; margin: 0; padding: 0; }
            html, body {
              width: 1080px; height: 1920px; background: transparent; overflow: hidden;
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Kohinoor Malayalam", "Noto Sans Malayalam", Roboto, sans-serif;
            }
            #bar {
              position: absolute; left: 54px; right: 54px; bottom: 258px;
              display: flex; justify-content: center; text-align: center;
            }
            #pill {
              display: inline-block; padding: 16px 28px; border-radius: 10px;
              background: rgba(8, 10, 15, 0.80); border: 2px solid rgba(0, 229, 255, 0.38);
              color: #f4f7fb; font-weight: 800; font-size: 38px; line-height: 1.35;
              text-shadow: 0 2px 10px rgba(0, 0, 0, 0.9); max-width: 96%;
            }
            </style></head><body><div id="bar"><div id="pill"></div></div></body></html>"""
        )
        for lang in ("en", "ml"):
            plates[lang] = []
            for cap in cues["captions"][lang]:
                sub_page.evaluate("(txt) => { document.getElementById('pill').textContent = txt; }", cap["text"])
                plate_path = subs_dir / f"{lang}_{cap['id']}.png"
                sub_page.screenshot(path=str(plate_path), omit_background=True)
                plates[lang].append({"path": str(plate_path), "t0": cap["t0"], "t1": cap["t1"]})
        browser.close()
    return plates


def main() -> None:
    parser = argparse.ArgumentParser(description="Parallel Metal-accelerated dual EN/ML render pipeline")
    parser.add_argument("work_dir", nargs="?", default=str(PROJECT / "out" / "render_cache"))
    parser.add_argument("--workers", type=int, default=4, help="Parallel headless Chrome workers (default: 4)")
    parser.add_argument("--angle", choices=("auto", "metal", "swiftshader"), default="auto")
    args = parser.parse_args()

    t_start = time.time()
    work_dir = Path(args.work_dir)
    frames_dir = work_dir / "frames_clean"
    subs_dir = work_dir / "subs"
    frames_dir.mkdir(parents=True, exist_ok=True)
    subs_dir.mkdir(parents=True, exist_ok=True)
    (PROJECT / "output").mkdir(parents=True, exist_ok=True)

    cues = json.loads((PROJECT / "src" / "cue_map.json").read_text(encoding="utf-8"))
    angle_backend = resolve_angle_backend(args.angle)
    workers = max(1, min(args.workers, 8))
    print(f"Render config: {TOTAL_FRAMES} frames, workers={workers}, ANGLE={angle_backend}", flush=True)

    # 1. Parallel lossless PNG capture across Chrome workers
    t_cap0 = time.time()
    chunk = (TOTAL_FRAMES + workers - 1) // workers
    tasks = [
        (w * chunk, min(TOTAL_FRAMES, (w + 1) * chunk), str(frames_dir), angle_backend, w)
        for w in range(workers)
        if w * chunk < TOTAL_FRAMES
    ]
    all_errors: list[str] = []
    if len(tasks) == 1:
        all_errors.extend(_render_chunk(tasks[0]))
    else:
        with ProcessPoolExecutor(max_workers=len(tasks)) as pool:
            for errs in pool.map(_render_chunk, tasks):
                all_errors.extend(errs)
    if all_errors:
        raise RuntimeError(f"Runtime errors during clean render: {all_errors}")
    print(f"Captured {TOTAL_FRAMES} lossless PNG frames in {time.time() - t_cap0:.2f}s", flush=True)

    # 2. Capture transparent 1080x1920 HarfBuzz subtitle overlay plates
    plates = capture_caption_plates(subs_dir, cues, angle_backend)

    # 3. Direct single-generation H.264 encode from lossless PNGs + caption overlays + -14 LUFS audio
    for lang in ("en", "ml"):
        audio_wav = PROJECT / "out" / f"mix_{lang}.wav"
        out_mp4 = PROJECT / "output" / f"atm_xray_{lang}.mp4"
        cmd = [
            "ffmpeg", "-y",
            "-framerate", str(FPS),
            "-i", str(frames_dir / "frame_%04d.png"),
        ]
        for pl in plates[lang]:
            cmd += ["-i", pl["path"]]
        cmd += ["-i", str(audio_wav)]

        fc_parts = []
        last_stream = "[0:v]"
        for idx, pl in enumerate(plates[lang], start=1):
            nxt = f"[v{idx}]"
            fc_parts.append(f"{last_stream}[{idx}:v]overlay=0:0:enable='between(t,{pl['t0']},{pl['t1']})'{nxt}")
            last_stream = nxt

        audio_idx = len(plates[lang]) + 1
        cmd += [
            "-filter_complex", ";".join(fc_parts),
            "-map", last_stream,
            "-map", f"{audio_idx}:a:0",
            "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
            "-af", "loudnorm=I=-14.0:TP=-1.5:LRA=2.5",
            "-shortest", "-movflags", "+faststart",
            str(out_mp4),
        ]
        subprocess.run(cmd, check=True)
        print(f"Rendered dual-language MP4: {out_mp4}", flush=True)

    print(f"Total end-to-end dual render time: {time.time() - t_start:.2f}s", flush=True)


if __name__ == "__main__":
    main()
