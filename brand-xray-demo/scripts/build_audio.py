#!/usr/bin/env python3
"""Build 28s hardware-lab music stem, librosa beat grid, tactile Foley, and EN/ML Gemini TTS masters."""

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

SR = sfx.SR  # 48000
DUR = 28.0
N = int(round(DUR * SR))
BPM = 124.0
BEAT = 60.0 / BPM  # 0.48387s

SEGMENTS = {
    "en": [
        ("E1", 0.15, 3.15, "An ATM checks your cash in zero point two seconds."),
        ("E2", 3.30, 9.70, "First, ultraviolet light hits hidden phosphor fibers woven straight into real cotton paper."),
        ("E3", 9.90, 16.40, "Then brass rollers measure thickness to a tenth of a millimeter while magnetic heads read iron ink."),
        ("E4", 16.65, 22.90, "Feed it fake paper, the laser turns red, and a solenoid slams the bill into a locked trapdoor."),
        ("E5", 23.15, 27.60, "Five stacked physical tests before the slot ever opens."),
    ],
    "ml": [
        ("M1", 0.15, 3.15, "ഒരു എ.ടി.എം നോട്ട് വെറും പൂജ്യം പോയിന്റ് രണ്ട് സെക്കൻഡിൽ ചെക്ക് ചെയ്യും."),
        ("M2", 3.30, 9.70, "ആദ്യം അൾട്രാവയലറ്റ് ലൈറ്റ് ഒറിജിനൽ പേപ്പറിലെ രഹസ്യ ഫൈബറുകൾ കണ്ടെത്തും."),
        ("M3", 9.90, 16.40, "പിന്നെ ബ്രാസ് റോളറുകൾ കനവും, മാഗ്നെറ്റിക് ഹെഡ് ഇരുമ്പ് മഷിയും അളക്കും."),
        ("M4", 16.65, 22.90, "വ്യാജനോട്ട് കയറിയാൽ ലേസർ ചുവക്കും, സോളിനോയിഡ് അതിനെ താഴെ ലോക്ക് ചെയ്യും."),
        ("M5", 23.15, 27.60, "ക്യാഷ് ഇറങ്ങുന്നതിന് മുൻപ് ഇങ്ങനെ അഞ്ച് ടെസ്റ്റുകൾ കഴിഞ്ഞേ പറ്റൂ."),
    ],
}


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


def build_music_stem() -> np.ndarray:
    """124 BPM minimalist dark hardware-lab pulse (sub kick, brushed metallic hats, glass marimba)."""
    buf = np.zeros((N, 2), dtype=np.float64)
    rng = np.random.default_rng(42)

    def kick(v=0.82):
        d = 0.25
        tt = sfx.t_(d)
        f = 48.0 + 110.0 * np.exp(-tt / 0.024)
        body = np.sin(2 * np.pi * np.cumsum(f) / SR) * sfx.env_exp(d, 0.09)
        ck = sfx.hp(sfx.noise(d), 2600) * sfx.env_exp(d, 0.002) * 0.18
        return sfx.norm(body + ck) * v

    def hat(v=0.18):
        d = 0.045
        return sfx.norm(sfx.hp(sfx.noise(d), 7200) * sfx.env_exp(d, 0.009)) * v

    def rim(v=0.42):
        d = 0.06
        tt = sfx.t_(d)
        x = sfx.bp(sfx.noise(d), 1600, 4800) * sfx.env_exp(d, 0.004)
        x += np.sin(2 * np.pi * 1950 * tt) * sfx.env_exp(d, 0.009) * 0.6
        return sfx.norm(x) * v

    def glass_pluck(freq: float, dur=0.26, v=0.28):
        tt = sfx.t_(dur)
        x = (
            np.sin(2 * np.pi * freq * tt) * sfx.env_exp(dur, 0.095)
            + 0.30 * np.sin(2 * np.pi * freq * 3.0 * tt) * sfx.env_exp(dur, 0.02)
        )
        return sfx.norm(x) * v

    def bass(freq: float, dur=0.32, v=0.34):
        tt = sfx.t_(dur)
        x = (
            np.sin(2 * np.pi * freq * tt)
            + 0.40 * np.sin(2 * np.pi * freq * 2.0 * tt)
            + 0.15 * np.sin(2 * np.pi * freq * 3.0 * tt)
        ) * sfx.env_exp(dur, 0.14)
        return sfx.norm(x) * v

    # F# minor minimalist tech scale: F#3, A3, C#4, E4, F#4, G#4
    plucks = [369.99, 440.00, 554.37, 659.25, 739.99, 830.61]
    roots = [92.50, 92.50, 110.00, 82.41]  # F#2, F#2, A2, E2

    total_beats = int(DUR / BEAT)
    for b in range(total_beats):
        t = b * BEAT
        # Short suspense drop right before counterfeit slam (~16.45s -> beat 34) and before end lock (~23.2s -> beat 48)
        if b in (34, 48):
            continue
        if b % 2 == 0:
            sfx.add(buf, kick(0.84 if b % 4 == 0 else 0.70), t, 1.0, 0.0)
        if b >= 4 and b % 4 in (1, 3):
            sfx.add(buf, rim(0.42), t, 1.0, 0.08)
        if b >= 2:
            sfx.add(buf, hat(0.16), t, 1.0, -0.14)
            sfx.add(buf, hat(0.14), t + BEAT * 0.5, 1.0, 0.14)
        if b >= 6:
            root = roots[(b // 4) % len(roots)]
            sfx.add(buf, bass(root, dur=0.30, v=0.32), t, 1.0, 0.0)
            p_freq = plucks[(b * 3 + (1 if b > 30 else 0)) % len(plucks)]
            sfx.add(buf, glass_pluck(p_freq, v=0.25), t + BEAT * 0.5, 1.0, float(rng.uniform(-0.22, 0.22)))

    # Subtle dark lab ambient hum
    tt_all = np.arange(N) / SR
    hum = 0.012 * np.sin(2 * np.pi * 62.0 * tt_all)
    buf[:, 0] += hum
    buf[:, 1] += hum

    pk = np.abs(buf).max()
    if pk > 0.9:
        buf *= 0.9 / pk
    return buf


def generate_tts(lang: str, out_wav: Path) -> Path:
    if out_wav.exists() and out_wav.stat().st_size > 15000:
        print(f"Using cached {lang} TTS: {out_wav}")
        return out_wav

    from google import genai
    from google.genai import types

    api_key = load_api_key()
    client = genai.Client(api_key=api_key, http_options=types.HttpOptions(api_version="v1beta", timeout=25_000))

    segs = SEGMENTS[lang]
    prompt_text = " ... ".join(s[3] for s in segs)
    voice = "Charon" if lang == "en" else "Puck"
    style = (
        "sleek, authoritative, fast-paced tech documentary narrator with brief clean pauses at ellipses"
        if lang == "en"
        else "natural, crisp, energetic Malayalam tech storyteller with clear pronunciation and brief pauses at ellipses"
    )
    print(f"Calling gemini-3.8-flash-lite-tts ({lang}, voice={voice})...")

    def _timeout(_s, _f):
        raise TimeoutError("Gemini TTS exceeded 30s timeout")

    old = signal.signal(signal.SIGALRM, _timeout)
    signal.alarm(30)
    try:
        interaction = client.interactions.create(
            model="gemini-3.8-flash-lite-tts",
            input=[
                {
                    "type": "user_input",
                    "content": [{"type": "text", "text": prompt_text, "annotations": [{"type": "speech_metadata", "style": style}]}],
                }
            ],
            response_format={"type": "audio"},
            generation_config={"speech_config": [{"voice": voice}]},
        )
        raw_audio = getattr(interaction, "output_audio", None)
        if not raw_audio or not getattr(raw_audio, "data", None):
            raise RuntimeError(f"No audio bytes returned for {lang}")
        out_wav.write_bytes(base64.b64decode(raw_audio.data))
    finally:
        signal.alarm(0)
        signal.signal(signal.SIGALRM, old)
    return out_wav


def split_and_align_tts(lang: str, tts_wav: Path):
    segs = SEGMENTS[lang]
    y, sr = sf.read(str(tts_wav))
    if y.ndim > 1:
        y = y.mean(axis=1)
    y48 = resample_poly(y, SR, sr)

    # Energy-based split to match exact 5 spoken beats
    intervals = librosa.effects.split(y48, top_db=28, frame_length=2048, hop_length=512)
    merged: list[list[int]] = []
    for s, e in intervals:
        if not merged:
            merged.append([int(s), int(e)])
        else:
            gap = (int(s) - merged[-1][1]) / SR
            if gap < 0.16 or (len(merged) >= len(segs) and gap < 0.35):
                merged[-1][1] = int(e)
            else:
                merged.append([int(s), int(e)])
    while len(merged) > len(segs):
        gaps = [(merged[i + 1][0] - merged[i][1], i) for i in range(len(merged) - 1)]
        _, idx = min(gaps)
        merged[idx][1] = merged[idx + 1][1]
        merged.pop(idx + 1)
    if len(merged) < len(segs):
        non_silent = np.concatenate([y48[s:e] for s, e in merged]) if len(merged) else y48
        tot = sum(len(s[3]) for s in segs)
        cur = 0
        merged = []
        for idx, s in enumerate(segs):
            sh = int(round(len(non_silent) * (len(s[3]) / tot)))
            end = len(non_silent) if idx == len(segs) - 1 else min(len(non_silent), cur + sh)
            merged.append([cur, end])
            cur = end
        y48 = non_silent

    vo_buf = np.zeros((N, 2), dtype=np.float64)
    vad = np.zeros(N, dtype=np.float64)
    meta = []
    for bounds, (sid, t0, t1, text) in zip(merged, segs):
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
            rate = min(1.38, dur / max_d)
            chunk = librosa.effects.time_stretch(chunk, rate=rate)
            dur = len(chunk) / SR

        sfx.add(vo_buf, chunk, t0, gain=0.80, pan=0.0)
        si = int(t0 * SR)
        ei = min(N, si + len(chunk))
        vad[si:ei] = 1.0
        meta.append({"id": sid, "t0": t0, "t1": round(max(t1, t0 + dur), 3), "text": text})
        print(f"  [{lang}] {sid} {t0:.2f}s..{t0+dur:.2f}s: {text}")
    return vo_buf, vad, meta


def build_hardware_foley(shots: dict) -> np.ndarray:
    buf = np.zeros((N, 2), dtype=np.float64)

    # 1. Acrylic banknote feed slide
    sfx.add(buf, sfx.whoosh(d=0.45, v=0.35), 0.35, 1.0, -0.1)
    # 2. Lid explode upward (metallic unlatch + crisp glass/acrylic whoosh)
    sfx.add(buf, sfx.clack(pitch=1.25, v=0.55), shots["explode"], 1.0, 0.0)
    sfx.add(buf, sfx.whoosh(d=0.38, v=0.42), shots["explode"], 1.0, 0.1)
    # 3. UV laser sweep hum
    gd = 4.2
    tt = sfx.t_(gd)
    laser = (
        np.sin(2 * np.pi * (420 + 180 * np.sin(tt * 3.5)) * tt) * 0.25
        + np.sin(2 * np.pi * 840 * tt) * 0.08
    ) * np.sin(np.pi * tt / gd) ** 0.7
    sfx.add(buf, laser * 0.22, shots["uv_scan"] + 0.35, 1.0, 0.0)
    # 4. Exploded brass roller / mag coil servo whirr + snap
    sfx.add(buf, sfx.creak(v=0.28), shots["rollers"], 1.0, 0.12)
    sfx.add(buf, sfx.quindar(v=0.22, f=1680), shots["rollers"] + 1.8, 1.0, 0.0)
    # 5. Counterfeit alarm beeps + pneumatic solenoid slam + trapdoor clack
    sfx.add(buf, sfx.quindar(v=0.32, f=1320), shots["counterfeit"] + 0.45, 1.0, 0.0)
    sfx.add(buf, sfx.quindar(v=0.32, f=1320), shots["counterfeit"] + 0.68, 1.0, 0.0)
    sfx.add(buf, sfx.thump(v=0.75, f=64), shots["solenoid"], 1.0, 0.0)
    sfx.add(buf, sfx.clack(pitch=0.72, v=0.65), shots["solenoid"] + 0.02, 1.0, 0.0)
    sfx.add(buf, sfx.click(pitch=0.95, v=0.45), shots["solenoid"] + 0.35, 1.0, -0.15)
    # 6. End reassembly clicks + final lock thump
    for k in range(4):
        sfx.add(buf, sfx.click(pitch=1.0 + 0.08 * k, v=0.40), shots["relock"] + k * 0.24, 1.0, 0.0)
    sfx.add(buf, sfx.thump(v=0.62, f=58), shots["relock"] + 1.10, 1.0, 0.0)
    sfx.add(buf, sfx.ding(v=0.22), shots["relock"] + 1.25, 1.0, 0.0)
    return buf


def main() -> None:
    out_dir = PROJECT / "out"
    out_dir.mkdir(parents=True, exist_ok=True)

    # 1. Music + librosa beat extraction
    music = build_music_stem()
    mus_wav = out_dir / "music_stem.wav"
    sf.write(str(mus_wav), music.astype(np.float32), SR)

    beats_data = analyze_audio(mus_wav, min_peak_gap=1.5)
    beats = beats_data["beats"]
    print(f"Librosa detected tempo={beats_data['tempo_bpm']} BPM, beats={len(beats)}")

    def nearest_beat(target: float) -> float:
        return min(beats, key=lambda b: abs(b - target)) if beats else target

    shots = {
        "hook": 0.0,
        "explode": nearest_beat(2.90),
        "uv_scan": nearest_beat(3.38),
        "rollers": nearest_beat(9.85),
        "counterfeit": nearest_beat(16.65),
        "solenoid": nearest_beat(19.50),
        "relock": nearest_beat(23.20),
    }
    print("Beat-snapped hardware events:", shots)

    foley = build_hardware_foley(shots)
    captions = {}
    for lang in ("en", "ml"):
        vo_raw = out_dir / f"vo_raw_{lang}.wav"
        generate_tts(lang, vo_raw)
        vo_buf, vad, meta = split_and_align_tts(lang, vo_raw)
        captions[lang] = meta

        vad_f = uniform_filter1d(maximum_filter1d(vad, size=int(0.14 * SR)), size=int(0.24 * SR))
        duck = 1.0 - 0.65 * vad_f
        mix = music * duck[:, None] * 0.72 + vo_buf + foley
        for ch in range(2):
            mix[:, ch] = sfx.limit(mix[:, ch], ceil=0.92)
        mix_path = out_dir / f"mix_{lang}.wav"
        sf.write(str(mix_path), mix.astype(np.float32), SR, subtype="FLOAT")
        print(f"Wrote {mix_path}")

    cue_map = {
        "dur": DUR,
        "tempo_bpm": beats_data["tempo_bpm"],
        "beats": beats,
        "half_beats": beats_data["half_beats"],
        "energy_curve": beats_data["energy_curve"],
        "shots": shots,
        "captions": captions,
    }
    (PROJECT / "src").mkdir(parents=True, exist_ok=True)
    (PROJECT / "src" / "cue_map.json").write_text(json.dumps(cue_map, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print("Wrote src/cue_map.json")


if __name__ == "__main__":
    main()
