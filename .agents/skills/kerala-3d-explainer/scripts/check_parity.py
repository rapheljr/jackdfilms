#!/usr/bin/env python3
"""Measure visual rhythm, camera/frame motion %, luminance balance, and optional side-by-side parity against reference MP4."""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
import time
from pathlib import Path

import numpy as np


def extract_probe_frames(mp4: Path, fps_sample: int = 12) -> tuple[np.ndarray, float]:
    """Decode grayscale+RGB downscaled frames cleanly via ffmpeg rawvideo pipe."""
    w, h = 180, 320
    cmd = [
        "ffmpeg", "-v", "error",
        "-i", str(mp4),
        "-vf", f"fps={fps_sample},scale={w}:{h}",
        "-f", "rawvideo", "-pix_fmt", "rgb24",
        "-",
    ]
    raw = subprocess.check_output(cmd)
    n_bytes = w * h * 3
    count = len(raw) // n_bytes
    if count < 2:
        raise RuntimeError(f"Too few frames decoded from {mp4}")
    arr = np.frombuffer(raw[: count * n_bytes], dtype=np.uint8).reshape((count, h, w, 3))
    return arr, count / float(fps_sample)


def analyze_video(mp4: Path, fps_sample: int = 12) -> dict:
    t0 = time.perf_counter()
    frames, dur = extract_probe_frames(mp4, fps_sample=fps_sample)
    # Exclude bottom caption band (bottom ~24%) & top badge strip (top ~8%) for picture motion
    h = frames.shape[1]
    y0, y1 = int(h * 0.09), int(h * 0.76)
    roi = frames[:, y0:y1, :, :].astype(np.float32)

    diffs = np.mean(np.abs(roi[1:] - roi[:-1]), axis=(1, 2, 3))
    # Scale pixel delta threshold gracefully with fps so 12 Hz matches 4 Hz sensitivity
    motion_thresh = 0.22 if fps_sample >= 10 else 0.45
    active = diffs >= motion_thresh
    active_pct = float(np.mean(active) * 100.0)

    # Longest continuous static hold (camera + scene parked)
    max_hold = 0
    cur_hold = 0
    for is_act in active:
        if not is_act:
            cur_hold += 1
            if cur_hold > max_hold:
                max_hold = cur_hold
        else:
            cur_hold = 0
    max_hold_s = round(max_hold / float(fps_sample), 2)

    # Loop seam distance (first vs last frame ROI pixel delta)
    loop_delta = float(np.mean(np.abs(roi[-1] - roi[0])))

    # Luminance & clipped highlight/shadow checks inside main ROI
    luma = 0.2126 * roi[..., 0] + 0.7152 * roi[..., 1] + 0.0722 * roi[..., 2]
    mean_luma = float(np.mean(luma))
    p95_luma = float(np.percentile(luma, 95))
    blown_white_pct = float(np.mean(luma >= 251.0) * 100.0)
    crushed_black_pct = float(np.mean(luma <= 6.0) * 100.0)

    # Near-frozen pairs
    held_pct = float(np.mean(diffs < (0.06 if fps_sample >= 10 else 0.12)) * 100.0)

    return {
        "file": str(mp4),
        "fps_sampled": fps_sample,
        "duration_s": round(dur, 2),
        "sample_frames": int(frames.shape[0]),
        "active_motion_pct": round(active_pct, 1),
        "max_static_hold_s": max_hold_s,
        "held_frozen_pct": round(held_pct, 1),
        "loop_seam_delta": round(loop_delta, 2),
        "mean_luma_0_255": round(mean_luma, 1),
        "p95_luma": round(p95_luma, 1),
        "blown_white_pct": round(blown_white_pct, 2),
        "crushed_black_pct": round(crushed_black_pct, 2),
        "check_elapsed_s": round(time.perf_counter() - t0, 3),
    }


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("target", type=Path, help="Rendered MP4 to audit")
    ap.add_argument("--ref", type=Path, default=None, help="Optional reference MP4 to compare against")
    ap.add_argument("--fps", type=int, default=12, help="Sampling Hz (default 12)")
    args = ap.parse_args()

    out_m = analyze_video(args.target, fps_sample=args.fps)
    res: dict = {"target": out_m, "warnings": [], "pass": True}

    if args.ref and args.ref.is_file():
        ref_m = analyze_video(args.ref, fps_sample=args.fps)
        res["reference"] = ref_m
        if out_m["active_motion_pct"] + 15.0 < ref_m["active_motion_pct"]:
            res["warnings"].append(
                f"Motion lower than reference ({out_m['active_motion_pct']}% vs {ref_m['active_motion_pct']}%) — check for parked camera holds."
            )
        if abs(out_m["mean_luma_0_255"] - ref_m["mean_luma_0_255"]) > 35.0:
            res["warnings"].append(
                f"Mean brightness diverges from reference ({out_m['mean_luma_0_255']} vs {ref_m['mean_luma_0_255']})."
            )

    if out_m["max_static_hold_s"] > 2.5:
        res["warnings"].append(
            f"Camera/scene parked statically for {out_m['max_static_hold_s']}s (> 2.5s limit) — add parallax drift or shot cut."
        )
    if out_m["blown_white_pct"] > 8.0:
        res["warnings"].append(
            f"Excessive blown white highlights ({out_m['blown_white_pct']}% > 8%) — raise bloom threshold or lower IBL intensity."
        )
    if out_m["crushed_black_pct"] > 5.0:
        res["warnings"].append(
            f"Crushed black shadows ({out_m['crushed_black_pct']}% > 5%)."
        )

    if out_m["max_static_hold_s"] > 3.5 or out_m["blown_white_pct"] > 12.0 or out_m["crushed_black_pct"] > 8.0:
        res["pass"] = False

    print(json.dumps(res, indent=2))
    return 0 if res["pass"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
