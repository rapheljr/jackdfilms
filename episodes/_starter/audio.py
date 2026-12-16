#!/usr/bin/env python3
"""Minimal starter episode testing both shared/tts.py and shared/audio_mix.py."""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[2]
EP_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / "shared"))

import audio_mix  # noqa: E402
from tts import synthesize_tts_parts  # noqa: E402

BEATS = [
    ("M01", "ഇത് നമ്മുടെ പുതിയ ത്രീ-ഡി എക്സ്പ്ലെയ്നർ സ്റ്റാർട്ടർ ടെംപ്ലേറ്റ് ആണ്."),
]

if __name__ == "__main__":
    out_dir = EP_DIR / "out"
    wavs = synthesize_tts_parts(
        [("vo_part1.wav", BEATS, "crisp, warm, energetic Kerala Malayalam explainer narrator")],
        out_dir=out_dir,
        role="male",
        episode_dir=EP_DIR,
    )
    info = sf.info(str(wavs[0]))
    dur = 8.0
    sr = audio_mix.SR
    n = int(round(dur * sr))
    vo_buf = np.zeros((n, 2), dtype=np.float64)
    vad = np.zeros(n, dtype=np.float64)
    music = np.zeros((n, 2), dtype=np.float64)
    foley = np.zeros((n, 2), dtype=np.float64)
    subs: list[dict] = []

    placed = audio_mix.place_slices(
        [("M01", 0.30, 0.0, float(info.duration), BEATS[0][1])],
        wavs[0],
        vo_buf,
        vad,
        subs,
        tempo=1.08,
    )
    audio_mix.finalize_audio_and_cues(
        episode_dir=EP_DIR,
        dur=dur,
        music=music,
        vo_buf=vo_buf,
        foley=foley,
        vad=vad,
        subtitles=subs,
        placed=placed,
        stamps={},
        events={},
        bpm_override=120.0,
        fps=24,
    )
