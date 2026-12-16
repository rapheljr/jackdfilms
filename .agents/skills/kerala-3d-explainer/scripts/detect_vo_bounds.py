#!/usr/bin/env python3
"""Inspect inter-phrase silence gaps in multi-beat Gemini TTS WAV files using librosa."""

from __future__ import annotations

import argparse
from pathlib import Path

import librosa
import soundfile as sf


def main() -> None:
    ap = argparse.ArgumentParser(description="Print speech pause boundaries in a WAV file.")
    ap.add_argument("wav", type=Path, help="Input WAV path")
    ap.add_argument("--top-db", type=float, default=30.0, help="Silence threshold below peak (dB)")
    ap.add_argument("--min-gap", type=float, default=0.22, help="Minimum pause duration in seconds")
    args = ap.parse_args()

    y, sr = sf.read(str(args.wav))
    if y.ndim > 1:
        y = y.mean(axis=1)
    total = len(y) / sr
    ints = librosa.effects.split(y, top_db=args.top_db, frame_length=1024, hop_length=256)

    print(f"{args.wav.name}: total={total:.2f}s (sr={sr} Hz), gaps >= {args.min_gap:.2f}s:")
    for i in range(1, len(ints)):
        prev_end = ints[i - 1][1] / sr
        next_start = ints[i][0] / sr
        gap = next_start - prev_end
        if gap >= args.min_gap:
            print(f"  gap {prev_end:6.3f} -> {next_start:6.3f} (dur={gap:.3f}s)")


if __name__ == "__main__":
    main()
