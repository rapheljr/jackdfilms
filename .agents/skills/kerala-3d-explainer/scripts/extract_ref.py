#!/usr/bin/env python3
"""Cut-aware Stage 0 reference video extractor: scene-cut detection + 1fps floor + optional burst strips."""

from __future__ import annotations

import argparse
import json
import math
import re
import shutil
import subprocess
from pathlib import Path


def probe_duration(mp4: Path) -> float:
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(mp4)],
        text=True,
    ).strip()
    return float(out)


def detect_cuts(mp4: Path, threshold: float = 12.0) -> list[float]:
    """Detect camera cuts & abrupt flashes via ffmpeg scdet filter."""
    proc = subprocess.run(
        [
            "ffmpeg", "-v", "info",
            "-i", str(mp4),
            "-vf", f"scdet=threshold={threshold}",
            "-f", "null", "-",
        ],
        capture_output=True,
        text=True,
    )
    cuts: list[float] = []
    for line in proc.stderr.splitlines():
        m = re.search(r"lavfi\.scd\.time:\s*([0-9]+(?:\.[0-9]+)?)", line)
        if m:
            cuts.append(round(float(m.group(1)), 3))
    return cuts


def pick_timestamps(dur: float, cuts: list[float], floor_step: float = 2.0, min_gap: float = 0.45, max_frames: int = 60) -> list[float]:
    """Merge 0s + post-cut frames (+0.12s inside each new shot) + shot midpoints + loop end, capped cleanly."""
    candidates: set[float] = {0.08, round(max(0.1, dur - 0.08), 3)}
    for c in cuts:
        candidates.add(round(min(dur - 0.08, c + 0.12), 3))

    # Add midpoint between consecutive major cuts
    sorted_cuts = sorted({0.0, *cuts, dur})
    for a, b in zip(sorted_cuts, sorted_cuts[1:]):
        if b - a >= 0.8:
            candidates.add(round((a + b) * 0.5, 3))

    # Ensure no long segment lacks at least a floor sample every floor_step seconds
    t = 0.5
    while t < dur - 0.2:
        candidates.add(round(t, 3))
        t += floor_step

    ordered = sorted(candidates)
    deduped: list[float] = []
    for ts in ordered:
        if not deduped or (ts - deduped[-1]) >= min_gap or ts == ordered[-1]:
            deduped.append(ts)

    # If clip is long and still exceeds max_frames, thin non-cut floor points first
    if len(deduped) > max_frames:
        cut_anchors = {round(min(dur - 0.08, c + 0.12), 3) for c in cuts} | {deduped[0], deduped[-1]}
        keep = [x for x in deduped if x in cut_anchors]
        extras = [x for x in deduped if x not in cut_anchors]
        need = max(0, max_frames - len(keep))
        if need > 0 and extras:
            step = len(extras) / float(need)
            for i in range(need):
                keep.append(extras[int(i * step)])
        deduped = sorted(set(keep))[:max_frames]

    return deduped


def extract_tiles(mp4: Path, out_dir: Path, timestamps: list[float], prefix: str = "ref") -> list[Path]:
    frames_dir = out_dir / f"_{prefix}_frames"
    if frames_dir.exists():
        shutil.rmtree(frames_dir)
    frames_dir.mkdir(parents=True, exist_ok=True)

    for idx, ts in enumerate(timestamps):
        dst = frames_dir / f"f_{idx:03d}.png"
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error",
                "-ss", f"{ts:.3f}",
                "-i", str(mp4),
                "-frames:v", "1",
                "-vf", "scale=360:640",
                str(dst),
            ],
            check=True,
        )

    sheets: list[Path] = []
    per_sheet = 30
    total_sheets = max(1, math.ceil(len(timestamps) / per_sheet))
    for s_idx in range(total_sheets):
        start_num = s_idx * per_sheet
        batch_n = min(per_sheet, len(timestamps) - start_num)
        cols = 6 if batch_n >= 6 else batch_n
        rows = math.ceil(batch_n / cols)
        sheet_path = out_dir / (f"{prefix}_sheet.jpg" if total_sheets == 1 else f"{prefix}_sheet_{s_idx + 1}.jpg")
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error",
                "-start_number", str(start_num),
                "-i", str(frames_dir / "f_%03d.png"),
                "-vf", f"tile={cols}x{rows}",
                "-frames:v", "1", "-q:v", "3",
                str(sheet_path),
            ],
            check=True,
        )
        sheets.append(sheet_path)

    shutil.rmtree(frames_dir, ignore_errors=True)
    return sheets


def extract_burst(mp4: Path, out_dir: Path, start: float, dur: float, fps: int = 6) -> Path:
    n = max(2, int(round(dur * fps)))
    cols = min(6, n)
    rows = math.ceil(n / cols)
    burst_path = out_dir / f"burst_{start:.1f}s_{fps}fps.jpg"
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-ss", f"{start:.3f}", "-t", f"{dur:.3f}",
            "-i", str(mp4),
            "-vf", f"fps={fps},scale=360:640,tile={cols}x{rows}",
            "-frames:v", "1", "-q:v", "3",
            str(burst_path),
        ],
        check=True,
    )
    return burst_path


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("mp4", type=Path, help="Reference video path")
    ap.add_argument("out_dir", type=Path, help="Output directory for cut-aware contact sheets + cuts.json")
    ap.add_argument("--threshold", type=float, default=12.0, help="scdet cut sensitivity (default 12.0)")
    ap.add_argument("--max-frames", type=int, default=60, help="Max total keyframes across sheets (default 60)")
    ap.add_argument("--burst", nargs=2, type=float, metavar=("START", "DUR"), default=None, help="Optional fast burst window in seconds")
    ap.add_argument("--burst-fps", type=int, default=6, help="FPS for --burst strip (default 6)")
    args = ap.parse_args()

    args.out_dir.mkdir(parents=True, exist_ok=True)
    dur = probe_duration(args.mp4)

    if args.burst:
        burst_path = extract_burst(args.mp4, args.out_dir, args.burst[0], args.burst[1], args.burst_fps)
        print(json.dumps({"burst_sheet": str(burst_path)}, indent=2))
        return 0

    cuts = detect_cuts(args.mp4, threshold=args.threshold)
    timestamps = pick_timestamps(dur, cuts, max_frames=args.max_frames)
    sheets = extract_tiles(args.mp4, args.out_dir, timestamps, prefix="ref")

    meta = {
        "source": str(args.mp4),
        "duration_s": round(dur, 3),
        "detected_cuts": cuts,
        "sampled_timestamps": timestamps,
        "sheets": [str(s) for s in sheets],
    }
    (args.out_dir / "ref_cuts.json").write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(meta, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
