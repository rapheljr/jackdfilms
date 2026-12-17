#!/usr/bin/env python3
"""Cross-platform 48kHz audio mixing, VO tempo slicing, ducking & cue_map.json builder."""

from __future__ import annotations

import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d

ROOT = Path(__file__).resolve().parent.parent
LEMO_LIB = Path(os.environ.get("LEMO_OPUSCAR_HOME", Path.home() / "lemo-opuscar"))
sys.path.insert(0, str(LEMO_LIB / "core" / "audio"))
sys.path.insert(0, str(ROOT / ".agents" / "skills" / "librosa-beatsync" / "scripts"))

import sfx  # noqa: E402
from analyze_beats import analyze_audio  # noqa: E402

SR = sfx.SR  # 48000


def stretch_wav(in_path: Path, t0: float, t1: float, tempo: float = 1.15) -> np.ndarray:
    data, sr = sf.read(str(in_path), dtype="float32")
    if data.ndim > 1:
        data = data.mean(axis=1)
    s0 = max(0, int(round(t0 * sr)))
    s1 = min(len(data), int(round(t1 * sr)))
    seg = data[s0:s1]

    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf_in:
        in_tmp = Path(tf_in.name)
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf_out:
        out_tmp = Path(tf_out.name)
    try:
        sf.write(str(in_tmp), seg, sr)
        subprocess.run(
            [
                "ffmpeg", "-y", "-loglevel", "error",
                "-i", str(in_tmp),
                "-filter:a", f"atempo={tempo:.4f},aresample={SR}",
                str(out_tmp),
            ],
            check=True,
        )
        out, _ = sf.read(str(out_tmp), dtype="float64")
        if out.ndim > 1:
            out = out.mean(axis=1)
        return out
    finally:
        in_tmp.unlink(missing_ok=True)
        out_tmp.unlink(missing_ok=True)


def place_slices(
    spec: list[tuple[str, float, float, float, str]],
    src_wav: Path,
    vo_buf: np.ndarray,
    vad: np.ndarray,
    subtitles: list[dict],
    tempo: float = 1.15,
) -> dict[str, tuple[float, float]]:
    placed: dict[str, tuple[float, float]] = {}
    n_samples = len(vad)
    for sid, place_t0, s0, s1, text in spec:
        chunk = stretch_wav(src_wav, s0, s1, tempo=tempo)
        fade = min(int(0.014 * SR), len(chunk) // 6)
        if fade > 0:
            chunk[:fade] *= np.linspace(0, 1, fade)
            chunk[-fade:] *= np.linspace(1, 0, fade)
        chunk = sfx.norm(chunk, 0.90)

        dur = len(chunk) / SR
        sfx.add(vo_buf, chunk, place_t0, gain=0.92, pan=0.0)
        si = int(place_t0 * SR)
        vad[si : min(n_samples, si + len(chunk))] = 1.0
        placed[sid] = (place_t0, place_t0 + dur)

        words = text.split()
        groups: list[str] = []
        i = 0
        while i < len(words):
            take = 2 if (i + 1 < len(words) and len(words[i]) + len(words[i + 1]) <= 20) else 1
            groups.append(" ".join(words[i : i + take]))
            i += take

        total_chars = max(1, sum(len(g) for g in groups))
        cur_t = place_t0
        for g_txt in groups:
            gdur = dur * (len(g_txt) / total_chars)
            subtitles.append({
                "id": sid,
                "t0": round(cur_t, 3),
                "t1": round(cur_t + gdur, 3),
                "text": g_txt,
            })
            cur_t += gdur
        print(f"  {sid:4s} [{place_t0:6.2f}s..{place_t0+dur:6.2f}s] ({dur:5.2f}s): {text[:52]}...")
    return placed


def finalize_audio_and_cues(
    episode_dir: Path,
    dur: float,
    music: np.ndarray,
    vo_buf: np.ndarray,
    foley: np.ndarray,
    vad: np.ndarray,
    subtitles: list[dict],
    placed: dict[str, tuple[float, float]],
    stamps: dict[str, float],
    events: dict[str, float],
    bpm_override: float | None = None,
    fps: int = 24,
    include_vo_amp: bool = True,
) -> Path:
    out_dir = episode_dir / "out"
    src_dir = episode_dir / "src"
    out_dir.mkdir(parents=True, exist_ok=True)
    src_dir.mkdir(parents=True, exist_ok=True)

    mus_wav = out_dir / "music_stem.wav"
    sf.write(str(mus_wav), music.astype(np.float32), SR)
    beats_data = analyze_audio(mus_wav, min_peak_gap=1.0)
    beats = beats_data["beats"]

    vad_hold = maximum_filter1d(vad, size=int(0.18 * SR))
    vad_env = uniform_filter1d(vad_hold, size=int(0.24 * SR))
    mus_gain = 1.0 - 0.62 * vad_env

    raw_mix = vo_buf + music * mus_gain[:, None] * 0.42 + foley * (1.0 - 0.14 * vad_env[:, None]) * 0.72
    peak = max(1.0, float(np.max(np.abs(raw_mix))))
    mix = np.tanh((raw_mix / peak) * 1.15) / np.tanh(1.15) * 0.94

    raw_wav = out_dir / "mix_raw.wav"
    mix_wav = out_dir / "mix.wav"
    sf.write(str(raw_wav), mix.astype(np.float32), SR)
    subprocess.run(
        [
            "ffmpeg", "-y", "-loglevel", "error",
            "-i", str(raw_wav),
            "-af", "loudnorm=I=-14.8:TP=-1.0:LRA=9",
            "-ar", str(SR),
            str(mix_wav),
        ],
        check=True,
    )
    raw_wav.unlink(missing_ok=True)

    (episode_dir / "subtitles.json").write_text(
        json.dumps(subtitles, ensure_ascii=False, indent=2) + "\n", encoding="utf-8",
    )
    vo_amp_list: list[float] = []
    if include_vo_amp:
        vo_mono = np.mean(np.abs(vo_buf), axis=1)
        hop = max(1, int(round(SR / float(fps))))
        n_frames = int(round(dur * fps))
        raw_env = [
            float(np.mean(vo_mono[i * hop : min(len(vo_mono), (i + 1) * hop)]))
            for i in range(n_frames)
        ]
        max_v = max(1e-5, float(np.percentile(raw_env, 98)) if raw_env else 1.0)
        vo_amp_list = [round(min(1.0, v / max_v), 2) for v in raw_env]

    cue_map = {
        "duration": dur,
        "fps": fps,
        "bpm": bpm_override or beats_data["tempo_bpm"],
        "beats": [round(float(x), 4) for x in beats],
        "VO": {k: [round(v[0], 3), round(v[1], 3)] for k, v in placed.items()},
        "STAMPS": stamps,
        "EVENTS": events,
        **({"vo_amp": vo_amp_list} if vo_amp_list else {}),
    }
    (src_dir / "cue_map.json").write_text(
        json.dumps(cue_map, ensure_ascii=False, indent=2) + "\n", encoding="utf-8",
    )
    print(f"Saved {mix_wav} ({dur}s), subtitles.json ({len(subtitles)} cues), src/cue_map.json")
    return mix_wav
