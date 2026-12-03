#!/usr/bin/env python3
"""Analyze tempo, beats, onsets, and energy curve from an audio file using librosa."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import librosa
import numpy as np


def analyze_audio(audio_path: Path, min_peak_gap: float = 0.8) -> dict:
    y, sr = librosa.load(str(audio_path), sr=None, mono=True)
    duration = float(librosa.get_duration(y=y, sr=sr))

    tempo, beat_frames = librosa.beat.beat_track(y=y, sr=sr)
    if isinstance(tempo, np.ndarray):
        tempo_val = float(tempo.item())
    else:
        tempo_val = float(tempo)

    beat_times = [round(float(t), 4) for t in librosa.frames_to_time(beat_frames, sr=sr)]
    half_beats: list[float] = []
    for a, b in zip(beat_times, beat_times[1:]):
        half_beats.append(round((a + b) * 0.5, 4))

    onset_frames = librosa.onset.onset_detect(y=y, sr=sr, backtrack=True)
    onsets = [round(float(t), 4) for t in librosa.frames_to_time(onset_frames, sr=sr)]

    # 20 Hz RMS envelope for smooth visual reactivity and drop detection
    hop = max(1, int(sr / 20))
    rms = librosa.feature.rms(y=y, frame_length=hop * 2, hop_length=hop)[0]
    rms_max = float(np.max(rms)) if len(rms) and float(np.max(rms)) > 0 else 1.0
    rms_norm = rms / rms_max
    env_times = librosa.frames_to_time(np.arange(len(rms_norm)), sr=sr, hop_length=hop)

    peaks: list[dict[str, float]] = []
    order = np.argsort(rms_norm)[::-1]
    for idx in order:
        t = float(env_times[idx])
        val = float(rms_norm[idx])
        if val < 0.35:
            break
        if all(abs(t - p["time"]) >= min_peak_gap for p in peaks):
            peaks.append({"time": round(t, 4), "energy": round(val, 4)})
    peaks.sort(key=lambda item: item["time"])

    return {
        "file": str(audio_path),
        "duration": round(duration, 4),
        "sample_rate": int(sr),
        "tempo_bpm": round(tempo_val, 2),
        "beats": beat_times,
        "half_beats": half_beats,
        "onsets": onsets,
        "peaks": peaks,
        "energy_curve": [
            {"t": round(float(t), 3), "e": round(float(v), 4)}
            for t, v in zip(env_times, rms_norm)
        ],
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Extract beats and energy envelope via librosa")
    parser.add_argument("audio", type=Path, help="Input WAV/MP3/M4A file")
    parser.add_argument("--out", "-o", type=Path, default=None, help="Optional JSON output path")
    parser.add_argument("--min-peak-gap", type=float, default=0.8, help="Minimum seconds between peaks")
    args = parser.parse_args()

    result = analyze_audio(args.audio, min_peak_gap=args.min_peak_gap)
    payload = json.dumps(result, indent=2)
    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(payload + "\n", encoding="utf-8")
        print(
            f"Wrote {args.out} (duration={result['duration']}s, "
            f"bpm={result['tempo_bpm']}, beats={len(result['beats'])}, onsets={len(result['onsets'])})"
        )
    else:
        print(payload)


if __name__ == "__main__":
    main()
