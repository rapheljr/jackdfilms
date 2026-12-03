#!/usr/bin/env python3
"""Render one clean 840-frame 1080x1920 WebGL pass, then mux dual EN + ML MP4s with native HarfBuzz caption plates."""

from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

PROJECT = Path(__file__).resolve().parent.parent
FPS = 30
DUR = 28.0
TOTAL_FRAMES = int(FPS * DUR)  # 840


def main() -> None:
    work_dir = Path(sys.argv[1]) if len(sys.argv) > 1 else PROJECT / "out" / "render_cache"
    frames_dir = work_dir / "frames_clean"
    subs_dir = work_dir / "subs"
    frames_dir.mkdir(parents=True, exist_ok=True)
    subs_dir.mkdir(parents=True, exist_ok=True)
    (PROJECT / "output").mkdir(parents=True, exist_ok=True)

    cues = json.loads((PROJECT / "src" / "cue_map.json").read_text(encoding="utf-8"))

    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            channel="chrome",
            args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl"],
        )

        # 1. Capture clean 3D + HUD frames ONCE (?capture=1&nosubs=1)
        page = browser.new_page(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)
        errors: list[str] = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)

        page.goto("http://localhost:4175/?capture=1&nosubs=1", wait_until="networkidle")
        page.wait_for_function("() => Boolean(window.__brandXray)")
        page.evaluate("() => window.__brandXray.setTime(5.8)")
        if page.locator("#subtitle-bar").is_visible():
            raise RuntimeError("#subtitle-bar must be hidden in ?nosubs=1 clean pass")

        for i in range(TOTAL_FRAMES):
            t = i / FPS
            page.evaluate("(ts) => window.__brandXray.setTime(ts)", t)
            page.screenshot(path=str(frames_dir / f"frame_{i:04d}.png"))
            if i % 120 == 0:
                print(f"Captured clean frame {i}/{TOTAL_FRAMES} ({t:.2f}s)", flush=True)

        if errors:
            raise RuntimeError(f"Runtime errors during clean render: {errors}")

        # 2. Capture transparent 1080x1920 HarfBuzz-shaped subtitle overlay PNG plates per language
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

        plates: dict[str, list[dict]] = {}
        for lang in ("en", "ml"):
            plates[lang] = []
            for cap in cues["captions"][lang]:
                sub_page.evaluate("(txt) => { document.getElementById('pill').textContent = txt; }", cap["text"])
                plate_path = subs_dir / f"{lang}_{cap['id']}.png"
                sub_page.screenshot(path=str(plate_path), omit_background=True)
                plates[lang].append({"path": str(plate_path), "t0": cap["t0"], "t1": cap["t1"]})

        browser.close()

    # 3. Encode clean base video once
    clean_mp4 = work_dir / "video_clean.mp4"
    subprocess.run(
        [
            "ffmpeg", "-y",
            "-framerate", str(FPS),
            "-i", str(frames_dir / "frame_%04d.png"),
            "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p",
            str(clean_mp4),
        ],
        check=True,
    )

    # 4. Composite language caption plates + mastered -14 LUFS audio for EN & ML
    for lang in ("en", "ml"):
        audio_wav = PROJECT / "out" / f"mix_{lang}.wav"
        out_mp4 = PROJECT / "output" / f"atm_xray_{lang}.mp4"
        cmd = ["ffmpeg", "-y", "-i", str(clean_mp4)]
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


if __name__ == "__main__":
    main()
