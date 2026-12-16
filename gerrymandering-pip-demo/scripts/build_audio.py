#!/usr/bin/env python3
"""Build 120 BPM warm mallet/pizzicato score, extract librosa beats, layer Gemini Charon TTS & tabletop Foley."""

from __future__ import annotations

import base64
import json
import os
import signal
import sys
from pathlib import Path

import librosa
import numpy as np
import soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import resample_poly

PROJECT = Path(__file__).resolve().parent.parent
LEMO_LIB = Path(os.environ.get("LEMO_OPUSCAR_HOME", Path.home() / "lemo-opuscar"))
sys.path.insert(0, str(LEMO_LIB / "core" / "audio"))
sys.path.insert(0, str(PROJECT.parent / ".agents" / "skills" / "librosa-beatsync" / "scripts"))

import sfx  # noqa: E402
from analyze_beats import analyze_audio  # noqa: E402

SR = sfx.SR
DUR = 28.0
N = int(round(DUR * SR))
BPM = 120.0
BEAT = 60.0 / BPM  # 0.50s — cleanly divides 24 fps!

LINES = [
    ("G1", 0.10, 3.15, "Fifty voters sit on one board. Thirty Cobalt. Twenty Tomato."),
    ("G2", 3.45, 9.50, "With fair lines, Cobalt wins three to two. In eighteen twelve, a twisted Massachusetts map inspired the name gerrymandering."),
    ("G3", 9.80, 15.35, "Slice straight horizontal stripes, and Tomato voters get cracked thinly, handing Cobalt a five-to-zero sweep."),
    ("G4", 15.65, 22.65, "Now pack twenty Cobalt voters into two packed blocks, crack the rest, and the forty-percent minority wins three to two."),
    ("G5", 22.95, 25.10, "Same voters. Opposite winner."),
]


def load_api_key() -> str:
    if os.environ.get("GEMINI_API_KEY"):
        return os.environ["GEMINI_API_KEY"]
    for p in (PROJECT.parent / ".env", PROJECT / ".env"):
        if p.exists():
            for raw in p.read_text(encoding="utf-8").splitlines():
                line = raw.strip()
                if line and not line.startswith("#") and line.startswith("GEMINI_API_KEY="):
                    val = line.split("=", 1)[1].strip().strip('"').strip("'")
                    if val:
                        return val
    raise RuntimeError("GEMINI_API_KEY not found in .env")


def build_mallet_score() -> np.ndarray:
    """120 BPM warm tabletop mallets (marimba, vibes, pizzicato bass, woodblock — zero drum kit)."""
    buf = np.zeros((N, 2), dtype=np.float64)
    rng = np.random.default_rng(1812)

    def marimba(freq: float, dur=0.28, v=0.36):
        tt = sfx.t_(dur)
        x = (
            np.sin(2 * np.pi * freq * tt) * sfx.env_exp(dur, 0.10)
            + 0.30 * np.sin(2 * np.pi * freq * 3.98 * tt) * sfx.env_exp(dur, 0.014)
        )
        return sfx.norm(x) * v

    def vibraphone(freq: float, dur=0.55, v=0.22):
        tt = sfx.t_(dur)
        trem = 0.85 + 0.15 * np.sin(2 * np.pi * 5.2 * tt)
        x = (np.sin(2 * np.pi * freq * tt) + 0.15 * np.sin(2 * np.pi * freq * 2 * tt) * sfx.env_exp(dur, 0.12)) * sfx.env_exp(dur, 0.24) * trem
        return sfx.norm(x) * v

    def pizzicato(freq: float, dur=0.35, v=0.38):
        tt = sfx.t_(dur)
        x = (
            np.sin(2 * np.pi * freq * tt) * sfx.env_exp(dur, 0.13)
            + 0.45 * np.sin(2 * np.pi * freq * 2 * tt) * sfx.env_exp(dur, 0.06)
            + 0.18 * np.sin(2 * np.pi * freq * 3 * tt) * sfx.env_exp(dur, 0.03)
        )
        return sfx.norm(x) * v

    def woodblock(freq=940.0, v=0.26):
        d = 0.045
        tt = sfx.t_(d)
        x = np.sin(2 * np.pi * freq * tt) * sfx.env_exp(d, 0.008) + sfx.bp(sfx.noise(d), 700, 2400) * sfx.env_exp(d, 0.002) * 0.3
        return sfx.norm(x) * v

    def shaker(v=0.10):
        d = 0.05
        return sfx.norm(sfx.bp(sfx.noise(d), 4500, 11000) * np.sin(np.pi * sfx.t_(d) / d) ** 2) * v

    # C major pentatonic warm tabletop tones: C4, D4, E4, G4, A4, C5, D5
    m_scale = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33]
    pizz_roots = [130.81, 146.83, 164.81, 110.00]  # C3, D3, E3, A2

    total_beats = int(DUR / BEAT)
    for b in range(total_beats):
        t = b * BEAT
        # Hold silence cleanly during the final 2.6s verdict hold (t >= 25.5s -> beat 51+)
        if b >= 51:
            continue

        # Pizzicato anchor on beats 1 & 3
        if b % 2 == 0:
            root = pizz_roots[(b // 4) % len(pizz_roots)]
            sfx.add(buf, pizzicato(root, v=0.38), t, 1.0, 0.0)
            sfx.add(buf, woodblock(880 if b % 4 == 0 else 1040, v=0.24), t, 1.0, -0.08)

        # Light brushed shaker on eighths
        if b >= 2:
            sfx.add(buf, shaker(0.08), t + BEAT * 0.5, 1.0, 0.14)

        # Warm marimba pattern stepping up in tension across Fair -> Crack -> Pack/Crack
        if b >= 4:
            note_idx = (b * 2 + (b // 8)) % len(m_scale)
            sfx.add(buf, marimba(m_scale[note_idx], v=0.30), t + BEAT * 0.5, 1.0, float(rng.uniform(-0.22, 0.22)))
        if b % 4 == 0 and b >= 8:
            sfx.add(buf, vibraphone(m_scale[(b // 4 + 2) % len(m_scale)], v=0.20), t, 1.0, 0.18)

    # Gentle final mallet chime at 25.0s right as chart verdict settles
    sfx.add(buf, vibraphone(523.25, dur=0.75, v=0.26), 25.0, 1.0, 0.0)
    sfx.add(buf, pizzicato(130.81, dur=0.45, v=0.36), 25.0, 1.0, 0.0)

    pk = np.abs(buf).max()
    if pk > 0.88:
        buf *= 0.88 / pk
    return buf


def generate_tts(out_wav: Path) -> Path:
    if out_wav.exists() and out_wav.stat().st_size > 15000:
        return out_wav

    from google import genai
    from google.genai import types

    api_key = load_api_key()
    client = genai.Client(api_key=api_key, http_options=types.HttpOptions(api_version="v1beta", timeout=25_000))
    prompt_text = " ... ".join(line[3] for line in LINES)
    print(f"Calling gemini-3.8-flash-lite-tts (Charon) ({len(prompt_text)} chars)...")

    def _timeout(_s, _f):
        raise TimeoutError("Gemini TTS exceeded 30s timeout")

    old = signal.signal(signal.SIGALRM, _timeout)
    signal.alarm(30)
    try:
        interaction = client.interactions.create(
            model="gemini-3.8-flash-lite-tts",
            input=[{
                "type": "user_input",
                "content": [{
                    "type": "text",
                    "text": prompt_text,
                    "annotations": [{
                        "type": "speech_metadata",
                        "style": "calm, clear, unbiased educational documentary narrator with crisp brief pauses at ellipses",
                    }],
                }],
            }],
            response_format={"type": "audio"},
            generation_config={"speech_config": [{"voice": "Charon"}]},
        )
        raw_audio = getattr(interaction, "output_audio", None)
        if not raw_audio or not getattr(raw_audio, "data", None):
            raise RuntimeError("No audio bytes returned by Gemini TTS")
        out_wav.write_bytes(base64.b64decode(raw_audio.data))
    finally:
        signal.alarm(0)
        signal.signal(signal.SIGALRM, old)
    return out_wav


def split_and_align_tts(tts_wav: Path):
    y, sr = sf.read(str(tts_wav))
    if y.ndim > 1:
        y = y.mean(axis=1)
    y48 = resample_poly(y, SR, sr)

    intervals = librosa.effects.split(y48, top_db=28, frame_length=2048, hop_length=512)
    merged: list[list[int]] = []
    for s, e in intervals:
        if not merged:
            merged.append([int(s), int(e)])
        else:
            gap = (int(s) - merged[-1][1]) / SR
            if gap < 0.16 or (len(merged) >= len(LINES) and gap < 0.35):
                merged[-1][1] = int(e)
            else:
                merged.append([int(s), int(e)])
    while len(merged) > len(LINES):
        gaps = [(merged[i + 1][0] - merged[i][1], i) for i in range(len(merged) - 1)]
        _, idx = min(gaps)
        merged[idx][1] = merged[idx + 1][1]
        merged.pop(idx + 1)
    if len(merged) < len(LINES):
        non_silent = np.concatenate([y48[s:e] for s, e in merged]) if len(merged) else y48
        tot = sum(len(l[3]) for l in LINES)
        cur = 0
        merged = []
        for idx, l in enumerate(LINES):
            sh = int(round(len(non_silent) * (len(l[3]) / tot)))
            end = len(non_silent) if idx == len(LINES) - 1 else min(len(non_silent), cur + sh)
            merged.append([cur, end])
            cur = end
        y48 = non_silent

    vo_buf = np.zeros((N, 2), dtype=np.float64)
    vad = np.zeros(N, dtype=np.float64)
    subtitles = []
    for idx, (bounds, (sid, t0, t1, text)) in enumerate(zip(merged, LINES)):
        chunk = y48[bounds[0] : bounds[1]].astype(np.float64)
        fade = min(len(chunk) // 8, int(0.012 * SR))
        if fade > 0:
            chunk[:fade] *= np.linspace(0, 1, fade)
            chunk[-fade:] *= np.linspace(1, 0, fade)
        chunk = sfx.hp(chunk, 90)
        chunk = sfx.compress(chunk / (np.abs(chunk).max() + 1e-9), thr=0.28, ratio=3.2, att=0.003, rel=0.09)
        chunk = sfx.norm(chunk, 0.90)

        max_d = t1 - t0
        dur = len(chunk) / SR
        if dur > max_d and max_d > 0.5:
            chunk = librosa.effects.time_stretch(chunk, rate=min(1.5, dur / max_d))
            dur = len(chunk) / SR

        sfx.add(vo_buf, chunk, t0, gain=0.82, pan=0.0)
        si = int(t0 * SR)
        vad[si : min(N, si + len(chunk))] = 1.0
        next_t0 = LINES[idx + 1][1] - 0.06 if idx + 1 < len(LINES) else 25.40
        sub_t1 = round(min(next_t0, max(t0 + dur + 0.12, t1)), 3)
        subtitles.append({"id": sid, "t0": t0, "t1": sub_t1, "text": text})
        print(f"  {sid} [{t0:.2f}s..{t0+dur:.2f}s]: {text}")
    return vo_buf, vad, subtitles


def build_tabletop_foley(shots: dict) -> np.ndarray:
    buf = np.zeros((N, 2), dtype=np.float64)
    # Soft felt hops during chart assembly & opening crane
    for k in range(12):
        at = shots["chart"] + k * 0.14
        pitch = 330.0 * (1.0 + k * 0.045)
        tt = sfx.t_(0.06)
        pop = np.sin(2 * np.pi * pitch * tt) * sfx.env_exp(0.06, 0.016) * 0.22
        sfx.add(buf, pop, at, 1.0, pan=(k % 5 - 2) * 0.12)

    # Wooden fence drops on fair, crack, pack_crack beats
    for key in ("fair", "crack", "pack_crack"):
        t = shots[key]
        sfx.add(buf, sfx.thump(v=0.45, f=115), t, 1.0, 0.0)
        sfx.add(buf, sfx.clack(pitch=0.88, v=0.35), t + 0.04, 1.0, -0.1)
    return buf


def main() -> None:
    out_dir = PROJECT / "out"
    out_dir.mkdir(parents=True, exist_ok=True)

    music = build_mallet_score()
    mus_wav = out_dir / "music_stem.wav"
    sf.write(str(mus_wav), music.astype(np.float32), SR)

    beats_data = analyze_audio(mus_wav, min_peak_gap=1.5)
    beats = beats_data["beats"]
    print(f"Librosa detected tempo={beats_data['tempo_bpm']} BPM, beats={len(beats)}")

    def nearest_beat(target: float) -> float:
        return min(beats, key=lambda b: abs(b - target)) if beats else target

    shots = {
        "hook": 0.0,
        "fair": nearest_beat(3.26),
        "crack": nearest_beat(9.76),
        "pack_crack": nearest_beat(15.26),
        "chart": nearest_beat(22.76),
        "hold": 25.45,
    }
    print("Beat-snapped map transitions:", shots)

    vo_raw = out_dir / "vo_raw.wav"
    generate_tts(vo_raw)
    vo_buf, vad, subtitles = split_and_align_tts(vo_raw)
    foley = build_tabletop_foley(shots)

    vad_f = uniform_filter1d(maximum_filter1d(vad, size=int(0.14 * SR)), size=int(0.24 * SR))
    duck = 1.0 - 0.68 * vad_f
    mix = music * duck[:, None] * 0.72 + vo_buf + foley
    for ch in range(2):
        mix[:, ch] = sfx.limit(mix[:, ch], ceil=0.92)

    mix_wav = out_dir / "mix.wav"
    sf.write(str(mix_wav), mix.astype(np.float32), SR, subtype="FLOAT")

    cue_map = {
        "dur": DUR,
        "fps": 24,
        "tempo_bpm": beats_data["tempo_bpm"],
        "beats": beats,
        "shots": shots,
        "subtitles": subtitles,
    }
    (PROJECT / "src" / "cue_map.json").write_text(json.dumps(cue_map, indent=2) + "\n", encoding="utf-8")
    (PROJECT / "subtitles.json").write_text(
        json.dumps([{"t0": s["t0"], "t1": s["t1"], "text": s["text"]} for s in subtitles], indent=2) + "\n",
        encoding="utf-8",
    )

    def _srt_ts(sec: float) -> str:
        ms = int(round(sec * 1000))
        h, ms = divmod(ms, 3600_000)
        m, ms = divmod(ms, 60_000)
        s, ms = divmod(ms, 1000)
        return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"

    srt_lines = [
        f"{i}\n{_srt_ts(s['t0'])} --> {_srt_ts(s['t1'])}\n{s['text']}\n"
        for i, s in enumerate(subtitles, 1)
    ]
    (out_dir / "subtitles_en.srt").write_text("\n".join(srt_lines), encoding="utf-8")
    print(f"Wrote {mix_wav}, src/cue_map.json & out/subtitles_en.srt")


if __name__ == "__main__":
    main()
