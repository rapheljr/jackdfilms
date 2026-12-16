#!/usr/bin/env python3
"""Build 102.4s 9x19mm Cartridge & Pistol Cycle audio mix, subtitles.json & src/cue_map.json."""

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
DUR = 102.4
N = int(round(DUR * SR))
BEATS_PER_LOOP = 256
BEAT = DUR / BEATS_PER_LOOP  # 0.4000s -> exact 150.00 BPM (64 bars of 4/4)
VO_TEMPO = 1.15

# Verified silence bounds via detect_vo_bounds.py
PART1_TEXTS = [
    ("M01", 0.30, 0.00, 8.36, "ഇത് വെറുമൊരു ബുള്ളറ്റ് അല്ല! ഇതിന്റെ മുന്നിലെ ചെറിയ അറ്റം മാത്രമാണ് ബുള്ളറ്റ്; മുഴുവൻ കാർട്രിഡ്ജ് എന്നാണ് അറിയപ്പെടുന്നത്."),
    ("M02", 8.05, 8.94, 17.90, "9 mm വീതിയും 19 mm നീളവുമുള്ള ബ്രാസ് കേസിങ്ങിലാണ് ബുള്ളറ്റ്; അങ്ങനെയാണ് '9×19' എന്ന പേര് വരുന്നത്."),
    ("M03", 16.35, 18.36, 29.39, "ഇപ്പോൾ ഇതൊരു കാലി ട്യൂബ് മാത്രമാണ്! ഇതിൽ ഗൺപൗഡർ നിറയ്ക്കണം; അത് പൊട്ടിത്തെറിക്കുകയല്ല, വേഗത്തിൽ കത്തി വാതകമാവുകയാണ്."),
    ("M04", 26.45, 29.76, 40.62, "പുറത്തുനിന്ന് തീകൊളുത്താൻ വഴിയില്ലാത്തതിനാൽ അടിയിൽ പ്രൈമർ ക്യാപ്പ് വെച്ചിട്ടുണ്ട്; പിൻ ഇടിക്കുമ്പോൾ സ്പാർക്ക് പൗഡറിനെ കത്തിക്കും."),
]

PART2_TEXTS = [
    ("M05", 36.40, 0.00, 9.86, "നിമിഷങ്ങൾക്കുള്ളിൽ പ്രഷർ 34,000 PSI ആയി കുതിച്ചുയരും! അത് ബുള്ളറ്റിനെ ബാരലിലൂടെ മുന്നോട്ട് ശക്തിയായി തള്ളിവിടും."),
    ("M06", 45.50, 10.43, 19.99, "ഫുട്ബോൾ കറക്കി എറിയുന്നത് പോലെ! ബാരലിലെ 'റൈഫ്ലിങ്' വരകൾ ബുള്ളറ്റിന് 90,000 RPM കറക്കം കൊടുക്കും."),
    ("M07", 54.35, 20.58, 26.88, "ഏറ്റവും അത്ഭുതം: ഒരു മില്ലിസെക്കൻഡിൽ (<1 ms) താഴെ സമയത്തിൽ ബുള്ളറ്റ് ബാരൽ കടക്കും!"),
    ("M08", 60.35, 27.35, 40.46, "വാതകം പുറകോട്ടും തള്ളും; എന്നിട്ടും കേസിങ് തെറിക്കാത്തതെന്താണ്? വൻ പ്രഷറിൽ ബ്രാസ് ചുവർ വികസിച്ച് ബാരലിൽ ഒട്ടിച്ചേരും!"),
    ("M09", 72.25, 40.84, 48.92, "കുപ്പിയുടെ കോർക്ക് പോലെ! ബുള്ളറ്റ് പോയി പ്രഷർ കുറയുമ്പോൾ ബ്രാസ് ചുരുങ്ങി പുറത്തേക്ക് ഊർന്നു വരും."),
]

PART3_TEXTS = [
    ("M10", 79.80, 0.00, 7.51, "തോക്കിനുള്ളിൽ ആരാണ് ഇതിനെ പുറത്തെടുക്കുന്നത്? വെടിയുടെ തള്ളലിൽ സ്ലൈഡും ബാരലും ഒരുമിച്ച് പിന്നോട്ട് നീങ്ങും."),
    ("M11", 86.80, 7.81, 13.01, "അല്പം പിന്നിൽ ബാരലിന്റെ പിൻഭാഗം താഴ്ന്ന് ലോക്കഴിയും; പക്ഷേ സ്ലൈഡ് വീണ്ടും പിന്നിലേക്ക് നീങ്ങും."),
    ("M12", 91.80, 13.49, 18.70, "സ്ലൈഡിലെ എക്സ്ട്രാക്ടർ കാലി കേസിങ് വലിച്ചെടുക്കും; താഴെയുള്ള ഇജക്ടർ അതിനെ പുറത്തേക്ക് തെറിപ്പിക്കും!"),
    ("M13", 96.80, 19.03, 25.28, "ഒടുവിൽ റീകോയിൽ സ്പ്രിങ് സ്ലൈഡിനെ മുന്നോട്ട് തള്ളുമ്പോൾ അടുത്ത കാർട്രിഡ്ജ് ചേംബറിലേക്ക് കയറും; വീണ്ടും ആദ്യം മുതൽ!"),
]


def build_engineering_groove() -> np.ndarray:
    """150.0 BPM tight precision mechanical marimba/synth-bass & clockwork percussion bed."""
    buf = np.zeros((N, 2), dtype=np.float64)
    rng = np.random.default_rng(109)

    def sub_bass(freq: float, dur: float = 0.28, v: float = 0.30) -> np.ndarray:
        tt = sfx.t_(dur)
        w = (
            np.sin(2 * np.pi * freq * tt)
            + 0.25 * np.sin(2 * np.pi * freq * 2.0 * tt) * np.exp(-tt / 0.09)
        ) * sfx.env_exp(dur, 0.14)
        return sfx.norm(w) * v

    def marimba_pluck(freq: float, dur: float = 0.19, v: float = 0.16) -> np.ndarray:
        tt = sfx.t_(dur)
        w = (
            np.sin(2 * np.pi * freq * tt) * sfx.env_exp(dur, 0.075)
            + 0.22 * np.sin(2 * np.pi * freq * 3.98 * tt) * sfx.env_exp(dur, 0.018)
        )
        return sfx.norm(w) * v

    def tight_kick(v: float = 0.36) -> np.ndarray:
        d = 0.13
        tt = sfx.t_(d)
        f = 50.0 + 95.0 * np.exp(-tt / 0.016)
        return sfx.norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * sfx.env_exp(d, 0.05)) * v

    def rim_tick(v: float = 0.14, pitch: float = 1.0) -> np.ndarray:
        d = 0.045
        tt = sfx.t_(d)
        w = (
            np.sin(2 * np.pi * 920 * pitch * tt) * 0.55
            + sfx.norm(sfx.bp(sfx.noise(d), 2200, 6800)) * 0.45
        ) * sfx.env_exp(d, 0.012)
        return sfx.norm(w) * v

    # Energetic Dm - Bb - F - C precision cycling progression
    chords = [
        (73.42, [293.66, 349.23, 440.00, 587.33]),  # Dm
        (58.27, [233.08, 293.66, 349.23, 466.16]),  # Bb
        (87.31, [261.63, 349.23, 440.00, 523.25]),  # F
        (65.41, [261.63, 329.63, 392.00, 523.25]),  # C
    ]

    for b in range(BEATS_PER_LOOP):
        t = b * BEAT
        bar_idx = (b // 8) % len(chords)  # 2 bars per chord = 8 beats
        root, notes = chords[bar_idx]
        step = b % 4

        # Kick on 0 & 2; crisp rim/clockwork click on offbeats
        if step in (0, 2):
            sfx.add(buf, tight_kick(0.32), t, 1.0, 0.0)
        if step in (1, 3):
            sfx.add(buf, rim_tick(0.15, pitch=1.18 if step == 3 else 0.96), t, 1.0, 0.08)

        # Light 16th-style hi-hat shimmer on half-beats
        if step % 2 == 1:
            sfx.add(buf, rim_tick(0.08, pitch=1.8), t + BEAT * 0.5, 1.0, rng.uniform(-0.25, 0.25))

        # Tight pumping sub-bass
        if step in (0, 2, 3):
            bf = root if step == 0 else (root * 1.5 if step == 2 else root * 1.25)
            sfx.add(buf, sub_bass(bf, v=0.25 if step == 0 else 0.17), t, 1.0, 0.0)

        # Crisp marimba pulse driving forward momentum
        n_freq = notes[(b * 3 + bar_idx) % len(notes)]
        sfx.add(buf, marimba_pluck(n_freq, v=0.14), t, 1.0, -0.18 if step % 2 == 0 else 0.18)
        if step in (0, 2):
            sfx.add(buf, marimba_pluck(notes[(step + 2) % len(notes)], dur=0.14, v=0.09), t + BEAT * 0.5, 1.0, 0.20)

    return buf


def stretch_wav(in_path: Path, t0: float, t1: float, tempo: float) -> np.ndarray:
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
) -> dict[str, tuple[float, float]]:
    placed: dict[str, tuple[float, float]] = {}
    for sid, place_t0, s0, s1, text in spec:
        chunk = stretch_wav(src_wav, s0, s1, VO_TEMPO)
        fade = min(int(0.014 * SR), len(chunk) // 6)
        if fade > 0:
            chunk[:fade] *= np.linspace(0, 1, fade)
            chunk[-fade:] *= np.linspace(1, 0, fade)
        chunk = sfx.norm(chunk, 0.90)

        dur = len(chunk) / SR
        sfx.add(vo_buf, chunk, place_t0, gain=0.92, pan=0.0)
        si = int(place_t0 * SR)
        vad[si : min(N, si + len(chunk))] = 1.0
        placed[sid] = (place_t0, place_t0 + dur)

        words = text.split()
        groups = []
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


def build_foley(stamps: dict, events: dict) -> np.ndarray:
    buf = np.zeros((N, 2), dtype=np.float64)

    def brass_clink(t: float, freq: float = 2900.0, v: float = 0.24, pan: float = 0.0):
        d = 0.24
        tt = sfx.t_(d)
        w = (
            np.sin(2 * np.pi * freq * tt) * 0.55
            + np.sin(2 * np.pi * freq * 1.48 * tt) * 0.30
            + np.sin(2 * np.pi * freq * 2.13 * tt) * 0.15
        ) * sfx.env_exp(d, 0.07)
        sfx.add(buf, sfx.norm(w) * v, t, 1.0, pan)

    def whoosh(t: float, d: float = 0.28, f0: float = 350, f1: float = 1600, v: float = 0.26, pan: float = 0.0):
        n = sfx.noise(d)
        env = np.sin(np.linspace(0, np.pi, len(n))) ** 1.15
        w = sfx.norm(sfx.bp(n, min(f0, f1), max(f0, f1))) * env * v
        sfx.add(buf, w, t, 1.0, pan)

    def pop_cork(t: float, v: float = 0.34):
        d = 0.11
        tt = sfx.t_(d)
        f = 220.0 + 620.0 * np.exp(-tt / 0.015)
        w = np.sin(2 * np.pi * np.cumsum(f) / SR) * sfx.env_exp(d, 0.03)
        sfx.add(buf, sfx.norm(w) * v, t, 1.0, 0.0)

    def chime(t: float, base: float = 720.0, v: float = 0.14):
        for k, m in enumerate((1.0, 1.25, 1.5)):
            tt = sfx.t_(0.20)
            tone = np.sin(2 * np.pi * base * m * tt) * sfx.env_exp(0.20, 0.05) * v
            sfx.add(buf, tone, t + k * 0.04, 1.0, (k - 1) * 0.15)

    # M01: Brass cartridge clink, X error buzz/thump, upright flip snap
    brass_clink(events["cartridge_drop"], freq=2850.0, v=0.22)
    sfx.add(buf, sfx.thump(v=0.36, f=110), events["cross_x"], 1.0, 0.0)
    whoosh(events["cartridge_flip"], d=0.24, f0=400, f1=1500, v=0.22)
    brass_clink(events["cartridge_flip"] + 0.24, freq=3200.0, v=0.22)

    # M02: Caliper zip & clamp, vertical ruler slide, 9x19 lock
    whoosh(events["caliper_in"], d=0.22, f0=1200, f1=3800, v=0.18)
    sfx.add(buf, sfx.clack(pitch=1.85, v=0.28), events["caliper_in"] + 0.22, 1.0, 0.0)
    sfx.add(buf, sfx.clack(pitch=1.65, v=0.26), events["ruler_in"], 1.0, 0.0)
    chime(events["name_9x19"], base=840.0, v=0.16)

    # M03: Cutaway split, pouring pellets rattle, explosion rumble vs fast burn hiss
    sfx.add(buf, sfx.clack(pitch=1.45, v=0.28), events["cutaway_open"], 1.0, 0.0)
    for k in range(6):
        sfx.add(buf, sfx.clack(pitch=2.4 + (k % 3) * 0.3, v=0.15), events["powder_pour"] + k * 0.13, 1.0, (-0.15 + 0.06 * k))
    sfx.add(buf, sfx.thump(v=0.45, f=68), events["explode_demo"], 1.0, -0.1)
    whoosh(events["deflagrate_burn"], d=0.95, f0=950, f1=4400, v=0.26)

    # M04: Primer pop-in, firing pin mechanical snap, sharp spark crack
    sfx.add(buf, sfx.clack(pitch=1.9, v=0.26), events["primer_pop"], 1.0, 0.0)
    sfx.add(buf, sfx.clack(pitch=2.1, v=0.42), events["pin_strike"], 1.0, 0.0)
    sfx.add(buf, sfx.thump(v=0.42, f=140), events["pin_strike"] + 0.02, 1.0, 0.0)
    whoosh(events["powder_ignite"], d=0.55, f0=700, f1=3800, v=0.30)

    # M05: 34,000 PSI pressure buildup roar + shove launch
    whoosh(events["psi_surge"], d=1.80, f0=180, f1=2400, v=0.28)
    sfx.add(buf, sfx.thump(v=0.58, f=62), events["psi_peak"], 1.0, 0.0)
    whoosh(events["bullet_shove"], d=0.45, f0=500, f1=3200, v=0.32)

    # M06: Ball spin swoosh + tape rewind zip + rifling helical hum
    whoosh(events["football_spin"], d=0.45, f0=420, f1=1800, v=0.22)
    whoosh(events["rewind_zip"], d=0.42, f0=2600, f1=520, v=0.26)
    whoosh(events["rifling_spin"], d=0.95, f0=1200, f1=4800, v=0.24)

    # M07: < 1 ms supersonic whip crack + cartoon blink pop
    sfx.add(buf, sfx.clack(pitch=2.3, v=0.36), events["exit_crack"], 1.0, 0.0)
    whoosh(events["exit_crack"], d=0.32, f0=2200, f1=450, v=0.30)
    pop_cork(events["eye_blink"], v=0.20)

    # M08 & M09: Gas push & brass stretch flex -> cork pop & clean brass slide
    sfx.add(buf, sfx.thump(v=0.44, f=88), events["gas_backward"], 1.0, 0.0)
    sfx.add(buf, sfx.clack(pitch=1.5, v=0.28), events["obturation_seal"], 1.0, 0.0)
    pop_cork(events["cork_pop"], v=0.32)
    whoosh(events["casing_shrink"], d=0.36, f0=1100, f1=2600, v=0.20)

    # M10..M13: Semi-auto mechanical orchestra — slide recoil clack, barrel unlock drop, extractor yank, ejector ping + bouncing brass, spring forward rack!
    sfx.add(buf, sfx.clack(pitch=1.25, v=0.38), events["slide_back"], 1.0, 0.0)
    sfx.add(buf, sfx.clack(pitch=0.95, v=0.32), events["barrel_drop"], 1.0, 0.0)
    whoosh(events["extractor_pull"], d=0.28, f0=1400, f1=3200, v=0.22)
    sfx.add(buf, sfx.clack(pitch=1.75, v=0.34), events["ejector_kick"], 1.0, 0.0)
    # Two floor bounces of spent brass casing!
    brass_clink(events["ejector_kick"] + 0.55, freq=3400.0, v=0.22, pan=0.25)
    brass_clink(events["ejector_kick"] + 0.85, freq=3620.0, v=0.14, pan=0.30)
    # Recoil spring forward rack & chamber lock
    whoosh(events["recoil_forward"], d=0.35, f0=420, f1=1900, v=0.24)
    sfx.add(buf, sfx.clack(pitch=1.35, v=0.40), events["chamber_lock"], 1.0, 0.0)
    chime(events["loop_handoff"], base=880.0, v=0.14)

    for stamp_t in stamps.values():
        sfx.add(buf, sfx.thump(v=0.32, f=132), stamp_t, 1.0, 0.0)
        chime(stamp_t + 0.02, 760.0, v=0.11)

    return buf


def main() -> None:
    out_dir = PROJECT / "out"
    out_dir.mkdir(parents=True, exist_ok=True)

    music = build_engineering_groove()
    mus_wav = out_dir / "music_stem.wav"
    sf.write(str(mus_wav), music.astype(np.float32), SR)

    beats_data = analyze_audio(mus_wav, min_peak_gap=1.0)
    beats = beats_data["beats"]
    print(f"Librosa detected tempo={beats_data['tempo_bpm']} BPM, beats={len(beats)}")

    def nearest_beat(target: float) -> float:
        return round(min(beats, key=lambda b: abs(b - target)), 4) if beats else round(target, 4)

    vo_buf = np.zeros((N, 2), dtype=np.float64)
    vad = np.zeros(N, dtype=np.float64)
    subtitles: list[dict] = []

    p1 = place_slices(PART1_TEXTS, out_dir / "vo_part1.wav", vo_buf, vad, subtitles)
    p2 = place_slices(PART2_TEXTS, out_dir / "vo_part2.wav", vo_buf, vad, subtitles)
    p3 = place_slices(PART3_TEXTS, out_dir / "vo_part3.wav", vo_buf, vad, subtitles)
    placed = {**p1, **p2, **p3}

    order = [f"M{i:02d}" for i in range(1, 14)]
    for a, b in zip(order, order[1:]):
        gap = placed[b][0] - placed[a][1]
        print(f"  gap {a}->{b} = {gap:.3f}s")
        assert gap >= 0.15, f"Insufficient gap {a}->{b}: {gap:.3f}s"

    stamps = {
        "cartridge":   nearest_beat(placed["M01"][0] + 4.8),
        "nine_by_19":  nearest_beat(placed["M02"][0] + 5.2),
        "gunpowder":   nearest_beat(placed["M03"][0] + 2.8),
        "deflagration":nearest_beat(placed["M03"][0] + 6.4),
        "primer":      nearest_beat(placed["M04"][0] + 3.2),
        "psi34k":      nearest_beat(placed["M05"][0] + 2.5),
        "rifling":     nearest_beat(placed["M06"][0] + 3.2),
        "rpm90k":      nearest_beat(placed["M06"][0] + 5.8),
        "sub1ms":      nearest_beat(placed["M07"][0] + 1.8),
        "obturation":  nearest_beat(placed["M08"][0] + 7.2),
        "slide":       nearest_beat(placed["M10"][0] + 3.8),
        "extractor":   nearest_beat(placed["M12"][0] + 0.8),
        "ejector":     nearest_beat(placed["M12"][0] + 2.6),
        "recoil_spring":nearest_beat(placed["M13"][0] + 1.0),
    }

    events = {
        "cartridge_drop":   0.15,
        "cross_x":          nearest_beat(1.30),
        "cartridge_flip":   nearest_beat(4.80),
        "caliper_in":       nearest_beat(8.20),
        "ruler_in":         nearest_beat(10.60),
        "name_9x19":        nearest_beat(13.80),
        "cutaway_open":     nearest_beat(16.40),
        "powder_pour":      nearest_beat(18.00),
        "explode_demo":     nearest_beat(20.80),
        "deflagrate_burn":  nearest_beat(23.00),
        "primer_pop":       nearest_beat(28.20),
        "pin_strike":       nearest_beat(31.20),
        "powder_ignite":    nearest_beat(32.00),
        "psi_surge":        nearest_beat(36.80),
        "psi_peak":         nearest_beat(39.40),
        "bullet_shove":     nearest_beat(41.80),
        "football_spin":    nearest_beat(45.80),
        "rewind_zip":       nearest_beat(47.80),
        "rifling_spin":     nearest_beat(49.20),
        "exit_crack":       nearest_beat(55.00),
        "eye_blink":        nearest_beat(57.20),
        "gas_backward":     nearest_beat(61.20),
        "obturation_seal":  nearest_beat(66.80),
        "cork_pop":         nearest_beat(72.60),
        "casing_shrink":    nearest_beat(75.20),
        "slide_back":       nearest_beat(82.40),
        "barrel_drop":      nearest_beat(87.60),
        "extractor_pull":   nearest_beat(92.40),
        "ejector_kick":     nearest_beat(94.40),
        "recoil_forward":   nearest_beat(97.60),
        "chamber_lock":     nearest_beat(99.60),
        "loop_handoff":     nearest_beat(101.20),
    }

    foley = build_foley(stamps, events)

    # Smooth speech-ducked bed + foley mix
    vad_hold = maximum_filter1d(vad, size=int(0.18 * SR))
    vad_env = uniform_filter1d(vad_hold, size=int(0.24 * SR))
    mus_gain = 1.0 - 0.62 * vad_env
    music_ducked = music * mus_gain[:, None] * 0.42
    foley_ducked = foley * (1.0 - 0.14 * vad_env[:, None]) * 0.72

    raw_mix = vo_buf + music_ducked + foley_ducked
    peak = max(1.0, float(np.max(np.abs(raw_mix))))
    mix = np.tanh((raw_mix / peak) * 1.15) / np.tanh(1.15) * 0.94
    raw_wav = out_dir / "mix_raw.wav"
    mix_wav = out_dir / "mix.wav"
    sf.write(str(raw_wav), mix.astype(np.float32), SR)

    # Mastering loudnorm to -14.8 LUFS, true-peak <= -1.0 dBTP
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

    with open(PROJECT / "subtitles.json", "w", encoding="utf-8") as f:
        json.dump(subtitles, f, ensure_ascii=False, indent=2)

    cue_map = {
        "duration": DUR,
        "bpm": beats_data["tempo_bpm"],
        "beats": [round(float(x), 4) for x in beats],
        "VO": {k: [round(v[0], 3), round(v[1], 3)] for k, v in placed.items()},
        "STAMPS": stamps,
        "EVENTS": events,
    }
    with open(PROJECT / "src" / "cue_map.json", "w", encoding="utf-8") as f:
        json.dump(cue_map, f, ensure_ascii=False, indent=2)

    print(f"Saved {mix_wav} ({DUR}s), subtitles.json ({len(subtitles)} cues), src/cue_map.json")


if __name__ == "__main__":
    main()
