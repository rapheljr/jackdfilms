#!/usr/bin/env python3
"""Prepare a real camera / talking-head MP4 clip for deterministic 24fps PiP rendering in Three.js."""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PIP_BASE = ROOT / "public" / "assets" / "pip"


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("video", type=Path, help="Input real-camera / talking-head video (.mp4/.mov)")
    ap.add_argument("slug", help="Episode or clip slug under public/assets/pip/<slug>/")
    ap.add_argument("--fps", type=int, default=24)
    ap.add_argument("--width", type=int, default=540)
    ap.add_argument("--audio-out", type=Path, default=None, help="Optional 48kHz stereo WAV audio extract path")
    args = ap.parse_args()

    out_dir = PIP_BASE / args.slug
    if out_dir.exists():
        shutil.rmtree(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-i", str(args.video),
            "-vf", f"fps={args.fps},scale={args.width}:-2",
            "-q:v", "3",
            str(out_dir / "f_%04d.jpg"),
        ],
        check=True,
    )
    frames = sorted(out_dir.glob("f_*.jpg"))

    if args.audio_out:
        args.audio_out.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error",
                "-i", str(args.video),
                "-vn", "-ac", "2", "-ar", "48000",
                str(args.audio_out),
            ],
            check=True,
        )

    meta = {
        "slug": args.slug,
        "frame_pattern": f"/assets/pip/{args.slug}/f_%04d.jpg",
        "fps": args.fps,
        "total_frames": len(frames),
        "audio_out": str(args.audio_out) if args.audio_out else None,
    }
    print(json.dumps(meta, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
