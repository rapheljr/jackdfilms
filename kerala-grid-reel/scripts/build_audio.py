#!/usr/bin/env python3
"""Build 104s Kerala Power Grid seamless loop audio: natural Malayalam VO (Puck v2), 118 BPM groove, librosa cues & Foley."""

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

PROJECT = Path(__file__).resolve().parent.parent
LEMO_LIB = Path(os.environ.get("LEMO_OPUSCAR_HOME", Path.home() / "lemo-opuscar"))
sys.path.insert(0, str(LEMO_LIB / "core" / "audio"))
sys.path.insert(0, str(PROJECT.parent / ".agents" / "skills" / "librosa-beatsync" / "scripts"))

import sfx  # noqa: E402
from analyze_beats import analyze_audio  # noqa: E402

SR = sfx.SR  # 48000
DUR = 104.0
N = int(round(DUR * SR))
BPM = 118.0
BEAT = 60.0 / BPM
VO_TEMPO = 1.12

# Verified clean silence bounds inside gemini-3.8-flash-tts vo_part1_v2.wav (48.28s) & vo_part2_v2.wav (58.97s)
PART1_TEXTS = [
    ("M01", 0.15, 0.00, 4.20, "നിങ്ങളുടെ മുറി ഇരുട്ടിലാണ്. അപ്പോൾ ഒരു ചക്രം കറക്കി നോക്കി; പക്ഷേ കാറ്റ് മാത്രമേ ഉണ്ടായുള്ളൂ."),
    ("M02", 4.40, 4.60, 13.71, "അപ്പോൾ ചക്രത്തിൽ ഒരു കാന്തവും, അടുത്ത് ചെമ്പുകമ്പി ചുറ്റിയ കോയിലും വെച്ചു. കാന്തം അടുത്തുകൂടി പോകുമ്പോഴൊക്കെ കമ്പിയിലെ കറന്റിന് ഒരു തള്ളൽ കിട്ടും, അപ്പോൾ ബൾബ് ഒന്ന് മിന്നും. ഇതാണ് കാന്തം."),
    ("M03", 13.10, 14.25, 22.08, "മിന്നുന്ന വെളിച്ചത്തിൽ വായിക്കാൻ പറ്റില്ല. അപ്പോൾ ചുറ്റിലും കൂടുതൽ കാന്തങ്ങളും കോയിലുകളും വെച്ചു. ഇപ്പോൾ മിന്നലുകൾ വേഗത്തിലായി, തെളിഞ്ഞ ഒറ്റ വെളിച്ചമായി മാറി. ഇതാണ് ജനറേറ്റർ."),
    ("M04", 20.70, 22.60, 30.38, "പക്ഷേ കൈ തളർന്നാൽ ഉടനെ ലൈറ്റ് പോകും. അതുകൊണ്ട് ചക്രം ഒരു പുഴയുടെ അടുത്ത് കൊണ്ടുപോയി, കുറുകെ ഒരു ഭിത്തി കെട്ടി, വീഴുന്ന വെള്ളം കൊണ്ട് ചക്രം കറക്കി. ഇതാണ് ഡാം."),
    ("M05", 28.25, 30.95, 48.28, "പക്ഷേ പുഴ വീട്ടിൽ നിന്നും കിലോമീറ്ററുകൾ അകലെയാണ്. നീളമുള്ള കമ്പി വഴിയിൽ ചൂടായി പവർ നഷ്ടമാകും. അതുകൊണ്ട് ഒരു ഇരുമ്പ് റിംഗിന്റെ ഒരറ്റത്ത് കുറച്ചു ചുറ്റും, മറ്റേ അറ്റത്ത് നിറയെ ചുറ്റും കൊടുത്തു. ഇപ്പോൾ കുറച്ച് കറന്റ് മാത്രമേ ഒഴുകൂ, പക്ഷേ പിന്നിൽ വലിയൊരു വോൾട്ടേജ് തള്ളൽ ഉണ്ട്; കമ്പി ചൂടാകില്ല. ഇതാണ് സ്റ്റെപ്പ്-അപ്പ് ട്രാൻസ്‌ഫോർമർ."),
]

PART2_TEXTS = [
    ("M06", 44.30, 0.00, 10.81, "പക്ഷേ ഇത്രയും വലിയ വോൾട്ടേജ് വായുവിലൂടെ ചാടി അടുത്തു നിൽക്കുന്നവരെ ഷോക്കടിക്കാം. അതുകൊണ്ട് കറന്റ് കടക്കാത്ത ഗ്ലാസ് ഇൻസുലേറ്ററുകളിൽ തൂക്കി, വലിയ സ്റ്റീൽ ടവറുകളിൽ കമ്പി ഉയർത്തിക്കെട്ടി. ഇതാണ് ഇലക്ട്രിക് ടവർ."),
    ("M07", 54.50, 11.05, 21.07, "പക്ഷേ ഇത്രയും പവർ നേരെ വീട്ടിലെത്തിയാൽ ബൾബ് പൊട്ടിത്തെറിക്കും. അതുകൊണ്ട് വീടിന് പുറത്തെ പോസ്റ്റിൽ ഇതേ വിദ്യ തിരിച്ചു വെച്ചു; അകത്തേക്ക് നിറയെ ചുറ്റുകൾ, പുറത്തേക്ക് കുറച്ചു ചുറ്റുകൾ. ഇതാണ് സ്റ്റെപ്പ്-ഡൗൺ ട്രാൻസ്‌ഫോർമർ."),
    ("M08", 64.00, 21.35, 27.01, "പക്ഷേ ഇപ്പോൾ ലൈറ്റ് എപ്പോഴും ഓൺ ആയിരിക്കും. അപ്പോൾ ചുവരിലെ വയറിൽ ചെറിയൊരു ഗ്യാപ്പ് ഇട്ട് ഒരു ബട്ടൺ വെച്ചു. ഇതാണ് സ്വിച്ച്."),
    ("M09", 69.60, 27.20, 37.10, "പക്ഷേ അടുക്കളയിൽ കെറ്റിലും മിക്സിയും ഹീറ്ററും അയൺ ബോക്സും എല്ലാം ഒരേ പ്ലഗ്ഗിൽ കുത്തിയാൽ, ചുവരിലെ വയർ ചൂടായി തീപിടിക്കും. അതുകൊണ്ട് തനിയെ ഓഫ് ആകുന്ന ഒരു സ്വിച്ച് വെച്ചു. ഇതാണ് എം.സി.ബി."),
    ("M10a", 79.00, 37.55, 49.44, "പക്ഷേ വൈകുന്നേരം നാട്ടുകാരെല്ലാം ലൈറ്റ് ഇടുമ്പോൾ, ഓരോ ബൾബും ആ ചക്രത്തെ പിടിച്ചു വലിക്കും, ചക്രം പതുക്കെയാകും. അപ്പോൾ ഡാമിന്റെ ഷട്ടർ കൂടുതൽ തുറക്കും, വെള്ളം ഇരച്ചുകയറി ചക്രം വേഗം നിലനിർത്തും. ഇതാണ് ഡാം ഷട്ടർ."),
    ("M10b", 95.30, 50.05, 58.97, "അഭിനന്ദനങ്ങൾ! നിങ്ങളുടെ മുറിയിൽ വെളിച്ചമായി. ഈ ബൾബിലെ വെളിച്ചം ഉണ്ടായത് കണ്ണിമയ്ക്കുന്നതിനും മുൻപ് കിലോമീറ്ററുകൾ അകലെ കറങ്ങുന്ന ഒരു ചക്രത്തിൽ നിന്നാണ്. അതെല്ലാം തുടങ്ങുന്നത്..."),
]


def build_groove_music() -> np.ndarray:
    """118 BPM crisp storytelling acoustic-plucked bass + marimba/kalimba groove with seamless loop crossfade."""
    buf = np.zeros((N, 2), dtype=np.float64)
    rng = np.random.default_rng(19)

    def bass_note(freq: float, dur=0.38, v=0.36):
        tt = sfx.t_(dur)
        w = (
            np.sin(2 * np.pi * freq * tt)
            + 0.35 * np.sin(2 * np.pi * freq * 2.0 * tt) * np.exp(-tt / 0.14)
        ) * sfx.env_exp(dur, 0.16)
        return sfx.norm(w) * v

    def kalimba(freq: float, dur=0.28, v=0.22):
        tt = sfx.t_(dur)
        w = (
            np.sin(2 * np.pi * freq * tt) * sfx.env_exp(dur, 0.11)
            + 0.25 * np.sin(2 * np.pi * freq * 2.75 * tt) * sfx.env_exp(dur, 0.022)
        )
        return sfx.norm(w) * v

    def kick(v=0.44):
        d = 0.16
        tt = sfx.t_(d)
        f = 55.0 + 90.0 * np.exp(-tt / 0.018)
        return sfx.norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * sfx.env_exp(d, 0.06)) * v

    def brush_hat(v=0.14):
        d = 0.04
        return sfx.norm(sfx.bp(sfx.noise(d), 3200, 9000) * sfx.env_exp(d, 0.008)) * v

    chords = [
        (130.81, [261.63, 329.63, 392.00, 523.25]),  # C
        (98.00,  [246.94, 293.66, 392.00, 493.88]),  # G
        (110.00, [261.63, 329.63, 440.00, 523.25]),  # Am
        (87.31,  [261.63, 349.23, 440.00, 523.25]),  # F
    ]

    total_beats = int(DUR / BEAT)
    for b in range(total_beats):
        t = b * BEAT
        bar_idx = (b // 4) % len(chords)
        root, notes = chords[bar_idx]

        if b % 2 == 0:
            sfx.add(buf, kick(0.45 if b % 4 == 0 else 0.34), t, 1.0, 0.0)
        if b % 2 == 1:
            sfx.add(buf, brush_hat(0.16), t, 1.0, float(rng.uniform(-0.18, 0.18)))

        if b % 4 in (0, 2):
            sfx.add(buf, bass_note(root), t, 1.0, 0.0)
        elif b % 4 == 3:
            sfx.add(buf, bass_note(root * 1.5, dur=0.22, v=0.26), t + BEAT * 0.5, 1.0, 0.0)

        n1 = notes[b % len(notes)]
        n2 = notes[(b + 2) % len(notes)]
        sfx.add(buf, kalimba(n1), t, 1.0, -0.22 if b % 2 == 0 else 0.22)
        sfx.add(buf, kalimba(n2, dur=0.22, v=0.16), t + BEAT * 0.5, 1.0, 0.26 if b % 2 == 0 else -0.26)

    fade_s = int(0.15 * SR)
    buf[:fade_s] *= np.linspace(0.45, 1.0, fade_s)[:, None]
    buf[-fade_s:] *= np.linspace(1.0, 0.45, fade_s)[:, None]

    pk = np.abs(buf).max()
    if pk > 0.85:
        buf *= 0.85 / pk
    return buf


def time_stretch_wav(src_wav: Path, tempo: float) -> np.ndarray:
    """Pitch-preserving crisp time-scale via ffmpeg atempo, returned at 48kHz float64 mono."""
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp_path = tmp.name
    try:
        subprocess.run(
            ["ffmpeg", "-y", "-i", str(src_wav), "-af", f"atempo={tempo}", "-ar", str(SR), "-ac", "1", tmp_path],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        y, _ = sf.read(tmp_path)
        return y.astype(np.float64)
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


def place_slices(
    entries: list[tuple[str, float, float, float, str]],
    tts_wav: Path,
    vo_buf: np.ndarray,
    vad: np.ndarray,
    subtitles: list[dict],
) -> dict[str, tuple[float, float]]:
    y48 = time_stretch_wav(tts_wav, VO_TEMPO)
    placed: dict[str, tuple[float, float]] = {}

    for sid, place_t0, src_s, src_e, text in entries:
        i0 = max(0, int((src_s / VO_TEMPO) * SR))
        i1 = min(len(y48), int((src_e / VO_TEMPO) * SR))
        chunk = y48[i0:i1].astype(np.float64)

        nz = np.where(np.abs(chunk) > 0.008)[0]
        if len(nz) > 200:
            chunk = chunk[max(0, nz[0] - 480) : min(len(chunk), nz[-1] + 720)]

        fade = min(len(chunk) // 8, int(0.015 * SR))
        if fade > 0:
            chunk[:fade] *= np.linspace(0, 1, fade)
            chunk[-fade:] *= np.linspace(1, 0, fade)

        chunk = sfx.hp(chunk, 85)
        chunk = sfx.compress(chunk / (np.abs(chunk).max() + 1e-9), thr=0.28, ratio=3.2, att=0.003, rel=0.09)
        chunk = sfx.norm(chunk, 0.90)

        dur = len(chunk) / SR
        sfx.add(vo_buf, chunk, place_t0, gain=0.88, pan=0.0)
        si = int(place_t0 * SR)
        vad[si : min(N, si + len(chunk))] = 1.0
        placed[sid] = (place_t0, place_t0 + dur)

        words = text.split()
        groups = []
        i = 0
        while i < len(words):
            take = 2 if (i + 1 < len(words) and len(words[i]) + len(words[i + 1]) <= 18) else 1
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

        print(f"  {sid:4s} [{place_t0:5.2f}s..{place_t0+dur:5.2f}s] ({dur:4.2f}s): {text[:56]}...")
    return placed


def build_foley(stamps: dict, events: dict) -> np.ndarray:
    buf = np.zeros((N, 2), dtype=np.float64)

    def chime(t: float, base=660.0):
        for k, m in enumerate((1.0, 1.25, 1.5)):
            tt = sfx.t_(0.22)
            tone = np.sin(2 * np.pi * base * m * tt) * sfx.env_exp(0.22, 0.06) * 0.16
            sfx.add(buf, tone, t + k * 0.045, 1.0, (k - 1) * 0.15)

    def zap(t: float, v=0.55):
        d = 0.24
        tt = sfx.t_(d)
        buzz = (np.sign(np.sin(2 * np.pi * 115 * tt)) * 0.5 + sfx.bp(sfx.noise(d), 900, 4800) * 0.7) * sfx.env_exp(d, 0.07)
        sfx.add(buf, sfx.norm(buzz) * v, t, 1.0, 0.0)

    def firework(t: float, pan=0.0):
        d1 = 0.22
        tt1 = sfx.t_(d1)
        f = 700 + 1800 * (tt1 / d1)
        wh = np.sin(2 * np.pi * np.cumsum(f) / SR) * sfx.env_exp(d1, 0.09) * 0.14
        sfx.add(buf, wh, t, 1.0, pan)
        burst = sfx.norm(sfx.bp(sfx.noise(0.35), 250, 3200) * sfx.env_exp(0.35, 0.08)) * 0.34
        sfx.add(buf, burst, t + 0.20, 1.0, pan)

    for at in (0.7, 2.0, 18.2, 92.8, 102.9):
        sfx.add(buf, sfx.norm(sfx.bp(sfx.noise(0.24), 280, 1100) * sfx.env_exp(0.24, 0.08)) * 0.24, at, 1.0, 0.0)

    for stamp_t in stamps.values():
        sfx.add(buf, sfx.thump(v=0.36, f=130), stamp_t, 1.0, 0.0)
        chime(stamp_t + 0.02, 740.0)

    sfx.add(buf, sfx.clack(pitch=1.35, v=0.34), events["blink"], 1.0, 0.0)
    chime(events["steady"], 880.0)
    for k in range(4):
        sfx.add(buf, sfx.thump(v=0.42, f=95), events["dam_drop"] + k * 0.24, 1.0, (k % 2 - 0.5) * 0.2)
    zap(events["zap"], 0.60)
    sfx.add(buf, sfx.thump(v=0.56, f=82), events["bulb_blow"], 1.0, 0.0)
    sfx.add(buf, sfx.clack(pitch=1.55, v=0.45), events["switch"], 1.0, 0.0)
    zap(events["fire"], 0.40)
    sfx.add(buf, sfx.clack(pitch=0.82, v=0.50), events["trip"], 1.0, 0.0)
    firework(91.4, -0.35)
    firework(92.8, 0.35)
    firework(94.1, -0.15)
    return buf


def main() -> None:
    out_dir = PROJECT / "out"
    out_dir.mkdir(parents=True, exist_ok=True)

    music = build_groove_music()
    mus_wav = out_dir / "music_stem.wav"
    sf.write(str(mus_wav), music.astype(np.float32), SR)

    beats_data = analyze_audio(mus_wav, min_peak_gap=1.0)
    beats = beats_data["beats"]
    print(f"Librosa detected tempo={beats_data['tempo_bpm']} BPM, beats={len(beats)}")

    def nearest_beat(target: float) -> float:
        return round(min(beats, key=lambda b: abs(b - target)), 4) if beats else target

    vo_buf = np.zeros((N, 2), dtype=np.float64)
    vad = np.zeros(N, dtype=np.float64)
    subtitles: list[dict] = []

    p1 = place_slices(PART1_TEXTS, out_dir / "vo_part1_v2.wav", vo_buf, vad, subtitles)
    p2 = place_slices(PART2_TEXTS, out_dir / "vo_part2_v2.wav", vo_buf, vad, subtitles)
    placed = {**p1, **p2}

    # Verify zero VO overlap
    order = ["M01", "M02", "M03", "M04", "M05", "M06", "M07", "M08", "M09", "M10a", "M10b"]
    for a, b in zip(order, order[1:]):
        gap = placed[b][0] - placed[a][1]
        assert gap >= 0.15, f"Insufficient gap {a}->{b}: {gap:.3f}s"

    # Beat-snap every stacked title stamp right onto "ഇതാണ് <item>." phrase!
    stamps = {
        "magnet": nearest_beat(placed["M02"][1] - 0.9),
        "generator": nearest_beat(placed["M03"][1] - 0.9),
        "dam": nearest_beat(placed["M04"][1] - 0.9),
        "booster": nearest_beat(placed["M05"][1] - 1.3),
        "tower": nearest_beat(placed["M06"][1] - 1.0),
        "grey_box": nearest_beat(placed["M07"][1] - 1.3),
        "switch": nearest_beat(placed["M08"][1] - 0.9),
        "breaker": nearest_beat(placed["M09"][1] - 0.9),
        "gate": nearest_beat(placed["M10a"][1] - 1.0),
    }

    events = {
        "blink": 10.6,
        "steady": 18.2,
        "dam_drop": 25.2,
        "zap": 47.0,
        "bulb_blow": 56.5,
        "switch": 67.5,
        "fire": 74.6,
        "trip": 77.3,
    }

    shots = {
        "dark": 0.0,
        "magnet": 4.2,
        "generator": 12.9,
        "dam": 20.5,
        "booster": 28.0,
        "tower": 44.1,
        "grey_box": 54.3,
        "switch": 63.8,
        "breaker": 69.4,
        "gate": 78.8,
        "finale": 90.0,
    }

    foley = build_foley(stamps, events)
    vad_f = uniform_filter1d(maximum_filter1d(vad, size=int(0.14 * SR)), size=int(0.24 * SR))
    duck = 1.0 - 0.65 * vad_f
    mix = music * duck[:, None] * 0.68 + vo_buf + foley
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
        "stamps": stamps,
        "events": events,
        "subtitles": subtitles,
    }
    (PROJECT / "src" / "cue_map.json").write_text(json.dumps(cue_map, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    (PROJECT / "subtitles.json").write_text(json.dumps(subtitles, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print("Events:", events)
    print("Stamps:", stamps)
    print(f"Wrote {mix_wav} ({DUR}s), src/cue_map.json ({len(subtitles)} pop captions)")


if __name__ == "__main__":
    main()
