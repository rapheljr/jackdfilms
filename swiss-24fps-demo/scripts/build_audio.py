#!/usr/bin/env python3
"""Build Swiss 24 FPS score, extract librosa beats, generate Kore TTS + Foley, and mix to 48 kHz float WAV."""

from __future__ import annotations

import json
import os
import signal
import sys
import wave
from pathlib import Path

import librosa
import numpy as np
import soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import resample_poly

PROJECT = Path(__file__).resolve().parent.parent
LEMO_LIB = Path(os.environ.get("LEMO_OPUSCAR_HOME", Path.home() / "lemo-opuscar"))
sys.path.insert(0, str(LEMO_LIB / "core" / "audio"))
for _beats_dir in (
    PROJECT.parent / ".agents" / "skills" / "librosa-beatsync" / "scripts",
    Path.home() / ".gemini" / "config" / "skills" / "librosa-beatsync" / "scripts",
):
    if _beats_dir.exists():
        sys.path.insert(0, str(_beats_dir))
        break

import sfx  # noqa: E402
from analyze_beats import analyze_audio  # noqa: E402

SR = sfx.SR  # 48000
DUR = 24.0
N = int(round(DUR * SR))
BPM = 128.0
BEAT = 60.0 / BPM  # 0.46875s

SCRIPT_LINES = [
    {
        "id": "L1",
        "target_t": 0.12,
        "max_t": 2.35,
        "text": "Sixteen frames a second.",
    },
    {
        "id": "L2",
        "target_t": 2.55,
        "max_t": 6.20,
        "text": "Silent film survived. Sound broke it.",
    },
    {
        "id": "L3",
        "target_t": 6.55,
        "max_t": 10.65,
        "text": "Optical audio smeared below eighteen inches a second.",
    },
    {
        "id": "L4",
        "target_t": 11.00,
        "max_t": 14.80,
        "text": "Rotating to twenty-four frames solved the physics.",
    },
    {
        "id": "L5",
        "target_t": 15.10,
        "max_t": 19.90,
        "text": "Sixty frames glides smoothly. One knife cut restores rhythm.",
    },
    {
        "id": "L6",
        "target_t": 20.20,
        "max_t": 23.75,
        "text": "Twenty-four still holds the grid.",
    },
]


def load_api_key() -> str:
    if os.environ.get("GEMINI_API_KEY"):
        return os.environ["GEMINI_API_KEY"]
    env_path = PROJECT.parent / ".env"
    if env_path.exists():
        for raw in env_path.read_text(encoding="utf-8").splitlines():
            line = raw.strip()
            if line and not line.startswith("#") and line.startswith("GEMINI_API_KEY="):
                val = line.split("=", 1)[1].strip().strip('"').strip("'")
                if val:
                    return val
    raise RuntimeError("GEMINI_API_KEY not found in environment or parent .env")


def build_music_stem() -> np.ndarray:
    """Synthesize a crisp 128 BPM Swiss grid score (kick, woodblock, hat, sub, marimba, sine exception)."""
    buf = np.zeros((N, 2), dtype=np.float64)
    rng = np.random.default_rng(24)

    def kick(v=0.85):
        d = 0.24
        tt = sfx.t_(d)
        f = 52.0 + 115.0 * np.exp(-tt / 0.022)
        body = np.sin(2 * np.pi * np.cumsum(f) / SR) * sfx.env_exp(d, 0.08)
        click_hi = sfx.hp(sfx.noise(d), 2200) * sfx.env_exp(d, 0.002) * 0.25
        return sfx.norm(body + click_hi) * v

    def rim(v=0.55):
        d = 0.055
        tt = sfx.t_(d)
        x = sfx.bp(sfx.noise(d), 1400, 4200) * sfx.env_exp(d, 0.004)
        x += np.sin(2 * np.pi * 1680 * tt) * sfx.env_exp(d, 0.009) * 0.7
        return sfx.norm(x) * v

    def hat(v=0.22, open_hat=False):
        d = 0.14 if open_hat else 0.04
        tau = 0.045 if open_hat else 0.009
        return sfx.norm(sfx.hp(sfx.noise(d), 6500) * sfx.env_exp(d, tau)) * v

    def marimba(freq: float, dur=0.24, v=0.35):
        tt = sfx.t_(dur)
        x = (
            np.sin(2 * np.pi * freq * tt) * sfx.env_exp(dur, 0.085)
            + 0.35 * np.sin(2 * np.pi * freq * 4.0 * tt) * sfx.env_exp(dur, 0.015)
            + 0.20 * np.sin(2 * np.pi * freq * 2.0 * tt) * sfx.env_exp(dur, 0.04)
        )
        return sfx.norm(x) * v

    def bass_note(freq: float, dur=0.28, v=0.38):
        tt = sfx.t_(dur)
        x = (
            np.sin(2 * np.pi * freq * tt)
            + 0.45 * np.sin(2 * np.pi * freq * 2.0 * tt)
            + 0.20 * np.sin(2 * np.pi * freq * 3.0 * tt)
        ) * sfx.env_exp(dur, 0.12)
        return sfx.norm(x) * v

    # D minor Swiss minimalist pitch row: D3, F3, A3, C4, D4, E4, F4, A4
    notes = [293.66, 349.23, 440.00, 523.25, 587.33, 659.25, 698.46, 880.00]
    bass_roots = [73.42, 73.42, 87.31, 65.41]  # D2, D2, F2, C2

    total_beats = int(DUR / BEAT)
    for b in range(total_beats):
        t = b * BEAT
        # Hard drop silence around Shot 3 entry (~6.09s - 6.56s) and Knife Cut pause (~18.75s - 19.69s)
        if b in (13, 40, 41):
            continue
        is_exception = 33 <= b <= 39  # ~15.47s - 18.28s: drums mute, sine sings

        if not is_exception:
            if b % 2 == 0:
                sfx.add(buf, kick(0.88 if b % 4 == 0 else 0.72), t, 1.0, pan=0.0)
            if b % 4 in (1, 3) and b >= 4:
                sfx.add(buf, rim(0.55), t, 1.0, pan=0.08)
            # Closed hat on 8ths
            if b >= 2:
                sfx.add(buf, hat(0.20), t, 1.0, pan=-0.12)
                sfx.add(buf, hat(0.16), t + BEAT * 0.5, 1.0, pan=0.12)

            # Bass pulse enters at bar 2 (t >= 1.875s)
            if b >= 4:
                root = bass_roots[(b // 4) % len(bass_roots)]
                sfx.add(buf, bass_note(root, dur=0.30, v=0.34), t, 1.0, pan=0.0)

            # Marimba minimal ostinato enters on Shot 2 and blooms after Shot 4 rotation
            if b >= 5:
                step_freq = notes[(b * 3) % len(notes)]
                sfx.add(buf, marimba(step_freq, v=0.30), t + BEAT * 0.5, 1.0, pan=float(rng.uniform(-0.22, 0.22)))
                if b >= 22:
                    high_freq = notes[(b * 5 + 2) % len(notes)]
                    sfx.add(buf, marimba(high_freq, dur=0.18, v=0.22), t + BEAT * 0.25, 1.0, pan=float(rng.uniform(-0.28, 0.28)))
        else:
            # Sparse soft marimba pulse under Exception sine glide
            if b % 2 == 0:
                sfx.add(buf, marimba(587.33 if b % 4 == 0 else 440.00, dur=0.20, v=0.20), t, 1.0, pan=0.0)

    # Pure Exception sine glide during Shot 5 (15.40s -> 18.70s), stopped by knife cut!
    g_start, g_end = 15.40, 18.70
    gd = g_end - g_start
    tt = sfx.t_(gd)
    freq_sweep = 260.0 + 380.0 * (tt / gd)
    glide = np.sin(2 * np.pi * np.cumsum(freq_sweep) / SR)
    fade = np.minimum(1.0, tt / 0.08) * np.minimum(1.0, (gd - tt) / 0.04)
    sfx.add(buf, glide * fade * 0.16, g_start, 1.0, pan=0.0)

    # Final cadence hit on last bar (~23.4375s)
    sfx.add(buf, kick(0.95), 23.4375, 1.0, pan=0.0)
    sfx.add(buf, marimba(587.33, dur=0.45, v=0.38), 23.4375, 1.0, pan=0.0)

    # Soft clip safety on stem
    peak = np.abs(buf).max()
    if peak > 0.9:
        buf = buf * (0.9 / peak)
    return buf


def generate_single_shot_tts(out_wav: Path) -> Path:
    """Call Gemini TTS once (single-shot) to respect free-tier RPM limits cleanly."""
    if out_wav.exists() and out_wav.stat().st_size > 10000:
        print(f"Using cached TTS WAV: {out_wav}")
        return out_wav

    import base64
    from google import genai
    from google.genai import types

    api_key = load_api_key()
    client = genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(api_version="v1beta", timeout=20_000),
    )
    prompt_text = " ... ".join(line["text"] for line in SCRIPT_LINES)
    print(f"Calling gemini-3.8-flash-lite-tts (Kore) with prompt ({len(prompt_text)} chars)...")

    def _timeout(_signum, _frame):
        raise TimeoutError("Gemini TTS exceeded 30s timeout")

    old_handler = signal.signal(signal.SIGALRM, _timeout)
    signal.alarm(30)
    try:
        interaction = client.interactions.create(
            model="gemini-3.8-flash-lite-tts",
            input=[
                {
                    "type": "user_input",
                    "content": [
                        {
                            "type": "text",
                            "text": prompt_text,
                            "annotations": [
                                {
                                    "type": "speech_metadata",
                                    "style": "cool, crisp, precise editorial documentary narrator with clean brief pauses at ellipses",
                                }
                            ],
                        }
                    ],
                }
            ],
            response_format={"type": "audio"},
            generation_config={"speech_config": [{"voice": "Kore"}]},
        )
        raw_audio = getattr(interaction, "output_audio", None)
        if not raw_audio or not getattr(raw_audio, "data", None):
            raise RuntimeError("No audio bytes returned by Gemini TTS")
        out_wav.write_bytes(base64.b64decode(raw_audio.data))
    finally:
        signal.alarm(0)
        signal.signal(signal.SIGALRM, old_handler)

    print(f"Saved raw Gemini TTS: {out_wav}")
    return out_wav


def split_tts_into_lines(tts_wav: Path) -> list[dict]:
    """Split single-shot TTS WAV into 6 segments matching SCRIPT_LINES."""
    y, sr = sf.read(str(tts_wav))
    if y.ndim > 1:
        y = y.mean(axis=1)
    y48 = resample_poly(y, SR, sr)
    # Trim edges and find active intervals
    intervals = librosa.effects.split(y48, top_db=28, frame_length=2048, hop_length=512)
    # Merge intervals that are tiny gaps (< 0.16s) until we approach 6 chunks
    merged: list[list[int]] = []
    for s, e in intervals:
        if not merged:
            merged.append([int(s), int(e)])
        else:
            gap = (int(s) - merged[-1][1]) / SR
            if gap < 0.14 or (len(merged) >= len(SCRIPT_LINES) and gap < 0.30):
                merged[-1][1] = int(e)
            else:
                merged.append([int(s), int(e)])

    # If still > 6 chunks, merge closest pair iteratively
    while len(merged) > len(SCRIPT_LINES):
        gaps = [(merged[i + 1][0] - merged[i][1], i) for i in range(len(merged) - 1)]
        _, idx = min(gaps)
        merged[idx][1] = merged[idx + 1][1]
        merged.pop(idx + 1)

    # If < 6 chunks, split largest pause or evenly slice proportional to char counts
    if len(merged) < len(SCRIPT_LINES):
        non_silent = np.concatenate([y48[s:e] for s, e in merged]) if len(merged) else y48
        total_chars = sum(len(l["text"]) for l in SCRIPT_LINES)
        cursor = 0
        merged = []
        for idx, line in enumerate(SCRIPT_LINES):
            share = int(round(len(non_silent) * (len(line["text"]) / total_chars)))
            end = len(non_silent) if idx == len(SCRIPT_LINES) - 1 else min(len(non_silent), cursor + share)
            merged.append([cursor, end])
            cursor = end
        y48 = non_silent

    placed: list[dict] = []
    for idx, (seg_bounds, line) in enumerate(zip(merged, SCRIPT_LINES)):
        s, e = seg_bounds
        chunk = y48[s:e].astype(np.float64)
        # Soft fade edges + highpass + compress for broadcast presence
        fade = min(len(chunk) // 6, int(0.012 * SR))
        if fade > 0:
            chunk[:fade] *= np.linspace(0, 1, fade)
            chunk[-fade:] *= np.linspace(1, 0, fade)
        chunk = sfx.hp(chunk, 90)
        chunk = sfx.compress(chunk / (np.abs(chunk).max() + 1e-9), thr=0.28, ratio=3.2, att=0.003, rel=0.09)
        chunk = sfx.norm(chunk, 0.90)

        max_allowed = line["max_t"] - line["target_t"]
        dur = len(chunk) / SR
        if dur > max_allowed and max_allowed > 0.5:
            rate = dur / max_allowed
            if rate <= 1.25:
                chunk = librosa.effects.time_stretch(chunk, rate=rate)
                dur = len(chunk) / SR

        placed.append(
            {
                "id": line["id"],
                "text": line["text"],
                "t": round(line["target_t"], 3),
                "speech_end": round(line["target_t"] + dur, 3),
                "sub_t0": round(line["target_t"], 3),
                "sub_t1": round(max(line["target_t"] + max(1.85, dur + 0.60), line["max_t"]), 3),
                "audio": chunk,
            }
        )
    return placed


def foley_type_clack(v=1.0, big=False):
    rng = np.random.default_rng(11 if big else 7)
    d = 0.11 if big else 0.065
    tt = sfx.t_(d)
    x = sfx.hp(sfx.noise(d), 2400) * sfx.env_exp(d, 0.0012) * 0.85
    x += sum(
        a * np.sin(2 * np.pi * f * tt + rng.random() * 6) * sfx.env_exp(d, tau)
        for f, a, tau in [(3200, 0.45, 0.010), (5000, 0.25, 0.006), (1200, 0.35, 0.015)]
    )
    x += np.sin(2 * np.pi * (135 if big else 410) * tt) * sfx.env_exp(d, 0.025) * (0.85 if big else 0.32)
    return sfx.norm(x) * v


def foley_knife(d=0.38, v=1.0):
    n = sfx.noise(d)
    tt = sfx.t_(d)
    out = np.zeros_like(n)
    hop = 240
    for i in range(0, len(n), hop):
        f = 1500 + 4800 * (i / len(n)) ** 1.4
        seg = sfx.bp(n[max(0, i - 1200) : i + hop], f * 0.8, min(f * 1.25, 19500))[-hop:]
        out[i : i + len(seg)] = seg
    out *= np.minimum(1, tt / (d * 0.68)) ** 1.5 * np.exp(-np.maximum(0, tt - d * 0.78) / 0.02)
    sn = sfx.t_(0.075)
    snick = np.sin(2 * np.pi * 4300 * sn) * sfx.env_exp(0.075, 0.011) + sfx.hp(sfx.noise(0.075), 3900) * sfx.env_exp(0.075, 0.003)
    out[-len(sn) :] += snick[: len(sn)] * 0.85
    return sfx.norm(out) * v


def foley_paper(v=1.0):
    d = 0.22
    tt = sfx.t_(d)
    x = sfx.lp(sfx.noise(d), 950) * sfx.env_exp(d, 0.03) + np.sin(2 * np.pi * 105 * tt) * sfx.env_exp(d, 0.04) * 0.55
    return sfx.norm(x) * v


def foley_stamp(v=1.0):
    d = 0.28
    tt = sfx.t_(d)
    x = np.sin(2 * np.pi * 68 * tt * (1 - 0.3 * tt)) * sfx.env_exp(d, 0.06) + sfx.bp(sfx.noise(d), 300, 2000) * sfx.env_exp(d, 0.008) * 0.55
    return sfx.norm(x) * v


def main() -> None:
    out_dir = PROJECT / "out"
    out_dir.mkdir(parents=True, exist_ok=True)

    # 1. Generate music stem & extract exact librosa beats
    music = build_music_stem()
    music_wav = out_dir / "music_stem.wav"
    sf.write(str(music_wav), music.astype(np.float32), SR)

    beats_data = analyze_audio(music_wav, min_peak_gap=1.2)
    beats = beats_data["beats"]
    print(f"Librosa detected tempo={beats_data['tempo_bpm']} BPM, beats={len(beats)}, first5={beats[:5]}")

    def nearest_beat(target: float) -> float:
        return min(beats, key=lambda b: abs(b - target)) if beats else target

    # Snap our 6 structural transitions cleanly onto real librosa beats!
    shots = {
        "hook": 0.0,
        "crank": nearest_beat(2.35),
        "bottleneck": nearest_beat(6.50),
        "rotate90": nearest_beat(10.80),
        "exception": nearest_beat(15.05),
        "knife_cut": nearest_beat(18.75),
        "lock24": nearest_beat(19.90),
    }
    print("Beat-snapped transitions:", shots)

    # 2. Voiceover via single-shot Gemini Kore TTS
    vo_raw = out_dir / "vo_raw.wav"
    generate_single_shot_tts(vo_raw)
    lines = split_tts_into_lines(vo_raw)

    vo_buf = np.zeros((N, 2), dtype=np.float64)
    vad = np.zeros(N, dtype=np.float64)
    subtitles = []
    for L in lines:
        chunk = L.pop("audio")
        sfx.add(vo_buf, chunk, L["t"], gain=0.76, pan=0.0)
        s = int(L["t"] * SR)
        e = min(N, s + len(chunk))
        vad[s:e] = 1.0
        subtitles.append({"t0": L["sub_t0"], "t1": L["sub_t1"], "text": L["text"]})
        print(f"  {L['id']} t={L['t']:.2f}..{L['speech_end']:.2f} (sub -> {L['sub_t1']:.2f}): {L['text']}")

    # 3. Procedural dry print Foley synced to librosa beats
    fol_buf = np.zeros((N, 2), dtype=np.float64)
    ev = []
    for idx, b in enumerate(beats):
        # Dry grid snap tick on shot arrivals and every 2nd beat in active sequences
        if b < shots["crank"]:
            sfx.add(fol_buf, foley_type_clack(v=0.65), b, 0.24, pan=-0.12 if idx % 2 == 0 else 0.12)
            ev.append({"t": round(b, 4), "type": "clack"})
        elif b >= shots["rotate90"] and b < shots["exception"]:
            sfx.add(fol_buf, foley_type_clack(v=0.55), b, 0.18, pan=0.10 if idx % 2 else -0.10)
            ev.append({"t": round(b, 4), "type": "clack"})

    for key, ftype, fn, gain in [
        ("crank", "paper", foley_paper(), 0.34),
        ("bottleneck", "clackBig", foley_type_clack(big=True), 0.36),
        ("rotate90", "clackBig", foley_type_clack(big=True), 0.38),
        ("exception", "paper", foley_paper(), 0.28),
        ("knife_cut", "knife", foley_knife(d=0.34), 0.42),
        ("lock24", "stamp", foley_stamp(), 0.45),
    ]:
        at = shots[key]
        sfx.add(fol_buf, fn, at - (0.28 if key == "knife_cut" else 0.0), gain, pan=0.0)
        ev.append({"t": round(at, 4), "type": ftype})

    # Also add gentle paper snap at 23.4375 downbeat
    sfx.add(fol_buf, foley_stamp(), 23.4375, 0.35, pan=0.0)

    # 4. Duck music under voice (~ -9.5 dB) & mix
    vad = maximum_filter1d(vad, size=int(0.14 * SR))
    vad = uniform_filter1d(vad, size=int(0.24 * SR))
    duck = 1.0 - 0.66 * vad

    mix = music * duck[:, None] * 0.72 + vo_buf + fol_buf
    for ch in range(2):
        mix[:, ch] = sfx.limit(mix[:, ch], ceil=0.92)

    mix_wav = out_dir / "mix.wav"
    sf.write(str(mix_wav), mix.astype(np.float32), SR, subtype="FLOAT")

    # 5. Write cue_map.json + subtitles.json for picture & SRT
    cue_map = {
        "dur": DUR,
        "tempo_bpm": beats_data["tempo_bpm"],
        "beats": beats,
        "half_beats": beats_data["half_beats"],
        "onsets": beats_data["onsets"],
        "peaks": beats_data["peaks"],
        "energy_curve": beats_data["energy_curve"],
        "shots": shots,
        "lines": lines,
        "subtitles": subtitles,
        "ev": sorted(ev, key=lambda item: item["t"]),
    }
    (PROJECT / "src" / "cue_map.json").write_text(json.dumps(cue_map, indent=2) + "\n", encoding="utf-8")
    (PROJECT / "subtitles.json").write_text(json.dumps(subtitles, indent=2) + "\n", encoding="utf-8")

    # Subtle peak check
    peak_db = 20 * np.log10(max(1e-9, float(np.abs(mix).max())))
    print(f"Wrote {mix_wav} (peak={peak_db:.2f} dBFS) and src/cue_map.json")


if __name__ == "__main__":
    main()
