#!/usr/bin/env python3
"""Build 104.0s Kerala Drone Explainer seamless loop audio & cue_map.json."""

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
BEATS_PER_LOOP = 180
BEAT = DUR / BEATS_PER_LOOP  # 0.57778s -> exact 103.846 BPM (45 bars of 4/4)
VO_TEMPO = 1.15

# Verified clean silence bounds from detect_vo_bounds.py + listening check on vo_part1.wav (55.09s) & vo_part2.wav (60.29s)
PART1_TEXTS = [
    ("M01", 0.25, 0.00, 12.25, "ഒരു പലകയിൽ നാല് പ്രൊപ്പല്ലറുകൾ വെച്ചാൽ ഒരു ഡ്രോൺ ആകും. പക്ഷേ പലകയ്ക്ക് ഭാരം കൂടുതലാണ്, കാറ്റ് താഴേക്ക് പോകാനും തടസ്സമാകും. അതുകൊണ്ട് ആവശ്യമില്ലാത്ത ഭാഗമെല്ലാം മുറിച്ചുമാറ്റി, നാല് അറ്റത്തും പ്രൊപ്പല്ലറുള്ള ഒരു എക്സ് രൂപം ഉണ്ടാക്കി. ഇതാണ് ഫ്രെയിം."),
    ("M02", 11.20, 12.50, 21.20, "പക്ഷേ ഇവയെങ്ങനെ കറക്കും? ഓരോന്നിന്റെയും അടിയിൽ ഒരു മോട്ടോർ വെച്ചു. ഉള്ളിലെ കോയിലുകൾ അനങ്ങാതെ നിൽക്കും, പുറത്തുള്ള കാന്തങ്ങൾ ചുറ്റും കറങ്ങും; തേഞ്ഞുതീരുന്ന ബ്രഷുകളൊന്നുമില്ല."),
    ("M03", 19.05, 21.35, 29.95, "പക്ഷേ ബാറ്ററിയിൽ നേരിട്ട് കണക്ട് ചെയ്താൽ ഇത് കറങ്ങില്ല. കോയിലുകളെ ഓരോന്നായി ഓൺ ആക്കി കാന്തങ്ങളെ കറക്കാൻ ഒരു സർക്യൂട്ട് വേണം. ഇതാണ് സ്പീഡ് കൺട്രോളർ, അഥവാ ഇ.എസ്.സി."),
    ("M04", 26.85, 30.10, 43.65, "പക്ഷേ പറന്നുയരുമ്പോൾ, സർപ്രൈസ്! ഇതൊരു ഫിഡ്ജറ്റ് സ്പിന്നർ പോലെ കറങ്ങാൻ തുടങ്ങും. എല്ലാ പ്രൊപ്പല്ലറുകളും ഒരേ ദിശയിൽ കറങ്ങുമ്പോൾ, ഡ്രോൺ എതിർദിശയിൽ കറങ്ങും. ഇതിന് പരിഹാരം? എതിർകോണുകളിലെ രണ്ടെണ്ണം ഒരു ദിശയിലും, മറ്റേ രണ്ടെണ്ണം എതിർദിശയിലും കറക്കും."),
    ("M05", 38.95, 43.90, 55.09, "പക്ഷേ ഇപ്പോൾ രണ്ടെണ്ണം കാറ്റ് മുകളിലേക്കാണ് തള്ളുന്നത്, നിലത്തുനിന്ന് പൊങ്ങില്ല! അപ്പോൾ ആ രണ്ടെണ്ണത്തിനെ മിറർ ഡിസൈനുള്ള പ്രൊപ്പല്ലറുകളാക്കി മാറ്റും; നാലും താഴേക്ക് കാറ്റ് തള്ളും. തെറ്റി വെച്ചാൽ ഡ്രോൺ മറിഞ്ഞുവീഴും."),
]

PART2_TEXTS = [
    ("M06", 49.25, 0.00, 11.20, "ഇപ്പോൾ ഡ്രോൺ ഉയരും, പക്ഷേ തിരിക്കാൻ പറ്റില്ല. കയ്യിലുള്ള റിമോട്ട് എടുത്ത് സ്റ്റിക്ക് തള്ളിയാലും ഒന്നും നടക്കില്ല. അപ്പോൾ ഓരോ മോട്ടോറും എത്ര വേഗത്തിൽ കറങ്ങണമെന്ന് തീരുമാനിക്കാൻ ഒരു കമ്പ്യൂട്ടർ വെച്ചു. ഇതാണ് ബ്രെയിൻ."),
    ("M07", 59.40, 11.40, 24.75, "മുന്നോട്ട് പോകണോ? പിന്നിലെ മോട്ടോറുകൾ വേഗത്തിൽ കറങ്ങി ഡ്രോൺ മുന്നോട്ട് ചരിയും. തിരിയണോ? ഒരു ഡയഗണൽ ജോഡി വേഗം കൂട്ടും, മറ്റേത് കുറയ്ക്കും. നേരത്തെ കണ്ട ആ ഫിഡ്ജറ്റ് സ്പിന്നർ തന്നെ സ്റ്റിയറിങ് വീലാകും! പക്ഷേ ഒരു ചെറിയ കാറ്റ് വീശിയാൽ മറിഞ്ഞുപോകും."),
    ("M08", 71.30, 24.85, 37.70, "അപ്പോൾ ഒരു ജൈറോസ്കോപ്പ് വെച്ചു; ഉള്ളിലെ സൂക്ഷ്മമായ ഭാഗങ്ങൾ വിറച്ച് ഏത് ചെറിയ ചെരിവും തിരിച്ചറിയുന്ന ഒരു ചിപ്പ്. ചില ഡ്രോണുകളിൽ സെക്കൻഡിൽ എണ്ണായിരം തവണ ഇത് ചെക്ക് ചെയ്യും, ബ്രെയിൻ ഉടനെ എല്ലാ മോട്ടോറുകളും അഡ്ജസ്റ്റ് ചെയ്യും."),
    ("M09", 82.75, 38.05, 45.55, "ഇനി മറിഞ്ഞുവീഴില്ല, പക്ഷേ കാറ്റടിച്ചാൽ ദൂരേക്ക് ഒഴുകിപ്പോകും. വീടിന് പുറത്ത് ജി.പി.എസ് ഡ്രോണിന്റെ സ്ഥാനം ട്രാക്ക് ചെയ്യും."),
    ("M10a", 89.85, 45.65, 55.85, "പക്ഷേ വീടിനുള്ളിൽ ജി.പി.എസ് സിഗ്നൽ തീരെ കിട്ടില്ല. അപ്പോൾ താഴെ തറ നോക്കിയിരിക്കാൻ ഒരു ക്യാമറ വെച്ചു. തറയിലെ ഡിസൈനുകൾ മാറുന്നത് കണ്ടാൽ ഡ്രോൺ തെന്നിമാറുകയാണെന്ന് മനസ്സിലാക്കി തിരിച്ചു പറക്കും."),
    ("M10b", 99.10, 56.10, 60.29, "പുറത്ത് കവർ കൂടി ഇട്ടാൽ ഒരിടത്ത് കൃത്യമായി പറന്നുനിൽക്കും. അങ്ങനെയാണ്..."),
]


def build_groove_music() -> np.ndarray:
    """103.85 BPM upbeat warm marimba/kalimba + muted pluck bass + crisp percussive groove (exact 180-beat loop)."""
    buf = np.zeros((N, 2), dtype=np.float64)
    rng = np.random.default_rng(42)

    def bass_note(freq: float, dur: float = 0.36, v: float = 0.34) -> np.ndarray:
        tt = sfx.t_(dur)
        w = (
            np.sin(2 * np.pi * freq * tt)
            + 0.32 * np.sin(2 * np.pi * freq * 2.0 * tt) * np.exp(-tt / 0.12)
        ) * sfx.env_exp(dur, 0.15)
        return sfx.norm(w) * v

    def marimba(freq: float, dur: float = 0.26, v: float = 0.21) -> np.ndarray:
        tt = sfx.t_(dur)
        w = (
            np.sin(2 * np.pi * freq * tt) * sfx.env_exp(dur, 0.10)
            + 0.22 * np.sin(2 * np.pi * freq * 3.98 * tt) * sfx.env_exp(dur, 0.018)
        )
        return sfx.norm(w) * v

    def kick(v: float = 0.42) -> np.ndarray:
        d = 0.15
        tt = sfx.t_(d)
        f = 54.0 + 95.0 * np.exp(-tt / 0.016)
        return sfx.norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * sfx.env_exp(d, 0.055)) * v

    def hat(v: float = 0.14) -> np.ndarray:
        d = 0.042
        return sfx.norm(sfx.bp(sfx.noise(d), 3600, 9500) * sfx.env_exp(d, 0.009)) * v

    def rim(v: float = 0.18) -> np.ndarray:
        d = 0.045
        tt = sfx.t_(d)
        w = np.sin(2 * np.pi * 820 * tt) * sfx.env_exp(d, 0.010) + sfx.bp(sfx.noise(d), 1400, 3200) * sfx.env_exp(d, 0.008)
        return sfx.norm(w) * v

    # Sunny F-C-Dm-Bb tutorial progression (4 bars per cycle, warm & curious)
    chords = [
        (87.31,  [349.23, 440.00, 523.25, 698.46]),  # F
        (130.81, [329.63, 392.00, 523.25, 659.25]),  # C
        (146.83, [349.23, 440.00, 587.33, 698.46]),  # Dm
        (116.54, [349.23, 466.16, 587.33, 698.46]),  # Bb
    ]

    for b in range(BEATS_PER_LOOP):
        t = b * BEAT
        bar_idx = (b // 4) % len(chords)
        root, notes = chords[bar_idx]

        if b % 2 == 0:
            sfx.add(buf, kick(0.44 if b % 4 == 0 else 0.32), t, 1.0, 0.0)
        if b % 4 in (1, 3):
            sfx.add(buf, hat(0.15), t, 1.0, float(rng.uniform(-0.18, 0.18)))
        if b % 4 == 2:
            sfx.add(buf, rim(0.14), t, 1.0, 0.12)

        if b % 4 in (0, 2):
            sfx.add(buf, bass_note(root), t, 1.0, 0.0)
        elif b % 4 == 3:
            sfx.add(buf, bass_note(root * 1.5, dur=0.21, v=0.25), t + BEAT * 0.5, 1.0, 0.0)

        n1 = notes[b % len(notes)]
        n2 = notes[(b + 2) % len(notes)]
        sfx.add(buf, marimba(n1), t, 1.0, -0.22 if b % 2 == 0 else 0.22)
        sfx.add(buf, marimba(n2, dur=0.20, v=0.14), t + BEAT * 0.5, 1.0, 0.25 if b % 2 == 0 else -0.25)

    # Smooth boundary crossfade at 104.0s -> 0.0s for seamless loop
    fade_s = int(0.12 * SR)
    buf[:fade_s] *= np.linspace(0.55, 1.0, fade_s)[:, None]
    buf[-fade_s:] *= np.linspace(1.0, 0.55, fade_s)[:, None]

    pk = np.abs(buf).max()
    if pk > 0.85:
        buf *= 0.85 / pk
    return buf


def time_stretch_wav(src_wav: Path, tempo: float) -> np.ndarray:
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
        sfx.add(vo_buf, chunk, place_t0, gain=0.90, pan=0.0)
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

        print(f"  {sid:4s} [{place_t0:5.2f}s..{place_t0+dur:5.2f}s] ({dur:4.2f}s): {text[:52]}...")
    return placed


def build_foley(stamps: dict, events: dict) -> np.ndarray:
    buf = np.zeros((N, 2), dtype=np.float64)

    def chime(t: float, base=660.0, v=0.16):
        for k, m in enumerate((1.0, 1.25, 1.5)):
            tt = sfx.t_(0.20)
            tone = np.sin(2 * np.pi * base * m * tt) * sfx.env_exp(0.20, 0.055) * v
            sfx.add(buf, tone, t + k * 0.042, 1.0, (k - 1) * 0.14)

    def whoosh(t: float, d: float = 0.28, f0: float = 320, f1: float = 1150, v: float = 0.26, pan: float = 0.0):
        n = sfx.noise(d)
        env = np.sin(np.linspace(0, np.pi, len(n))) ** 1.2
        w = sfx.norm(sfx.bp(n, min(f0, f1), max(f0, f1))) * env * v
        sfx.add(buf, w, t, 1.0, pan)

    def esc_beep(t: float):
        for k, f in enumerate((1175.0, 1318.0, 1568.0)):
            d = 0.11 if k < 2 else 0.22
            tt = sfx.t_(d)
            w = (np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(4 * np.pi * f * tt)) * sfx.env_exp(d, 0.06 if k < 2 else 0.11)
            sfx.add(buf, sfx.norm(w) * 0.22, t + k * 0.13, 1.0, 0.0)

    def spin_drone(t: float, d: float = 2.4, pitch_mult: float = 1.0, v: float = 0.16):
        tt = sfx.t_(d)
        f = 165.0 * pitch_mult * (0.75 + 0.30 * np.sin(tt * 3.0))
        buzz = (np.sin(2 * np.pi * f * tt) * 0.5 + 0.35 * np.sin(4 * np.pi * f * tt) + sfx.bp(sfx.noise(d), 220, 950) * 0.35)
        env = np.minimum(1.0, tt / 0.18) * np.minimum(1.0, (d - tt) / 0.25)
        sfx.add(buf, sfx.norm(buzz) * env * v, t, 1.0, 0.0)

    def spring_boing(t: float):
        d = 0.42
        tt = sfx.t_(d)
        f = 240.0 + 180.0 * np.sin(2 * np.pi * 16.0 * tt) * np.exp(-tt / 0.18)
        w = np.sin(2 * np.pi * np.cumsum(f) / SR) * sfx.env_exp(d, 0.15)
        sfx.add(buf, sfx.norm(w) * 0.32, t, 1.0, 0.0)

    def wind_gust(t: float, pan: float = 0.0):
        d = 0.72
        n = sfx.bp(sfx.noise(d), 260, 1450)
        env = np.sin(np.linspace(0, np.pi, len(n))) ** 1.3
        sfx.add(buf, sfx.norm(n) * env * 0.28, t, 1.0, pan)

    # Prop attach snaps (M01)
    for k in range(4):
        sfx.add(buf, sfx.clack(pitch=1.25 + k * 0.08, v=0.28), events["props_attach"] + k * 0.18, 1.0, (k % 2 - 0.5) * 0.25)

    # Excess wood trim cut away
    whoosh(events["wood_cut"], d=0.38, f0=420, f1=1800, v=0.30)
    sfx.add(buf, sfx.thump(v=0.35, f=110), events["wood_cut"] + 0.15, 1.0, 0.0)

    # Motors attach + brushless zoom whine
    for k in range(4):
        sfx.add(buf, sfx.thump(v=0.28, f=145), events["motors_snap"] + k * 0.12, 1.0, (k % 2 - 0.5) * 0.3)
    spin_drone(events["motor_whir"], d=2.0, pitch_mult=1.3, v=0.14)

    # ESC battery + power-up beep
    sfx.add(buf, sfx.thump(v=0.36, f=120), events["battery_snap"], 1.0, 0.0)
    esc_beep(events["esc_drop"] + 0.10)

    # Take-off crazy spin + slow-motion pitch drop
    spin_drone(events["takeoff_spin"], d=3.2, pitch_mult=1.65, v=0.20)
    whoosh(events["slowmo_on"], d=0.45, f0=1200, f1=220, v=0.32)

    # Counter-torque balanced hover + wrong prop crash
    chime(events["torque_balance"], base=740.0, v=0.18)
    sfx.add(buf, sfx.clack(pitch=1.4, v=0.28), events["prop_mirror"], 1.0, 0.0)
    sfx.add(buf, sfx.thump(v=0.52, f=78), events["flip_crash"], 1.0, 0.0)
    whoosh(events["flip_crash"] - 0.12, d=0.22, f0=300, f1=900, v=0.24)

    # Controller spring boing + Brain PCB drop
    spring_boing(events["stick_boing"])
    sfx.add(buf, sfx.clack(pitch=1.5, v=0.30), events["brain_drop"], 1.0, 0.0)

    # Wind gusts destabilize hover
    wind_gust(events["wind_tilt"], pan=-0.28)
    wind_gust(events["wind_tilt"] + 1.15, pan=0.28)

    # MEMS resonator high-frequency pulse + rapid HUD ticks
    mems_d = 1.8
    tt_m = sfx.t_(mems_d)
    mems_w = (np.sin(2 * np.pi * 1950 * tt_m) * 0.4 + np.sin(2 * np.pi * 2450 * tt_m) * 0.3) * np.sin(np.linspace(0, np.pi, len(tt_m)))
    sfx.add(buf, sfx.norm(mems_w) * 0.12, events["gyro_mems"], 1.0, 0.0)
    for k in range(6):
        sfx.add(buf, sfx.clack(pitch=1.9, v=0.16), events["gyro_counter"] + k * 0.14, 1.0, 0.0)

    # GPS satellite sonar pings
    for k in range(3):
        tt_g = sfx.t_(0.22)
        ping = np.sin(2 * np.pi * (1280 + k * 140) * tt_g) * sfx.env_exp(0.22, 0.09)
        sfx.add(buf, sfx.norm(ping) * 0.18, events["gps_beam"] + k * 0.28, 1.0, (k - 1) * 0.3)

    # Indoor cut + optical flow shutter + sleek shell snap + loop swoosh
    whoosh(events["indoor_cut"], d=0.26, f0=360, f1=1200, v=0.26)
    sfx.add(buf, sfx.clack(pitch=1.75, v=0.32), events["flow_cam"], 1.0, 0.0)
    sfx.add(buf, sfx.thump(v=0.34, f=135), events["shell_snap"], 1.0, 0.0)
    chime(events["shell_snap"] + 0.05, base=880.0, v=0.18)
    whoosh(103.55, d=0.32, f0=320, f1=1100, v=0.22)

    # Every stacked stamp gets punchy thump + chime
    for stamp_t in stamps.values():
        sfx.add(buf, sfx.thump(v=0.36, f=128), stamp_t, 1.0, 0.0)
        chime(stamp_t + 0.02, 740.0)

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
        return round(min(beats, key=lambda b: abs(b - target)), 4) if beats else round(target, 4)

    vo_buf = np.zeros((N, 2), dtype=np.float64)
    vad = np.zeros(N, dtype=np.float64)
    subtitles: list[dict] = []

    p1 = place_slices(PART1_TEXTS, out_dir / "vo_part1.wav", vo_buf, vad, subtitles)
    p2 = place_slices(PART2_TEXTS, out_dir / "vo_part2.wav", vo_buf, vad, subtitles)
    placed = {**p1, **p2}

    order = ["M01", "M02", "M03", "M04", "M05", "M06", "M07", "M08", "M09", "M10a", "M10b"]
    for a, b in zip(order, order[1:]):
        gap = placed[b][0] - placed[a][1]
        print(f"  gap {a:4s}->{b:4s} = {gap:.3f}s")
        assert gap >= 0.15, f"Insufficient gap {a}->{b}: {gap:.3f}s"

    # Beat-snap every title stamp to "ഇതാണ് ..." / signature moment
    stamps = {
        "frame": nearest_beat(placed["M01"][1] - 0.9),
        "esc":   nearest_beat(placed["M03"][1] - 1.3),
        "brain": nearest_beat(placed["M06"][1] - 0.9),
        "gyro":  nearest_beat(placed["M08"][0] + 0.8),
        "gps":   nearest_beat(placed["M09"][1] - 1.1),
    }

    events = {
        "props_attach": 1.25,
        "wood_cut":     5.75,
        "motors_snap":  12.40,
        "motor_whir":   15.20,
        "battery_snap": 19.60,
        "esc_drop":     24.30,
        "takeoff_spin": 27.20,
        "slowmo_on":    30.80,
        "torque_balance": 35.10,
        "prop_mirror":  42.60,
        "flip_crash":   47.40,
        "stick_boing":  53.40,
        "brain_drop":   56.50,
        "pitch_fwd":    60.30,
        "yaw_turn":     63.40,
        "wind_tilt":    68.40,
        "gyro_mems":    74.20,
        "gyro_counter": 77.50,
        "wind_drift":   83.80,
        "gps_beam":     86.60,
        "indoor_cut":   89.70,
        "flow_cam":     93.10,
        "drift_fix":    95.60,
        "shell_snap":   99.40,
    }

    shots = {
        "frame":        0.0,
        "motors":       11.0,
        "esc":          18.8,
        "spintorque":   26.6,
        "mirrored":     38.7,
        "controller":   49.0,
        "maneuvers":    59.2,
        "gyro":         71.0,
        "gps":          82.5,
        "indoor":       89.6,
        "shell":        98.8,
    }

    foley = build_foley(stamps, events)
    vad_f = uniform_filter1d(maximum_filter1d(vad, size=int(0.14 * SR)), size=int(0.24 * SR))
    duck = 1.0 - 0.65 * vad_f
    mix = music * duck[:, None] * 0.66 + vo_buf + foley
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
        "placed": {k: [round(v[0], 3), round(v[1], 3)] for k, v in placed.items()},
        "subtitles": subtitles,
    }
    (PROJECT / "src" / "cue_map.json").write_text(json.dumps(cue_map, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    (PROJECT / "subtitles.json").write_text(json.dumps(subtitles, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print("Shots:", shots)
    print("Stamps:", stamps)
    print(f"Wrote {mix_wav} ({DUR}s), src/cue_map.json ({len(subtitles)} pop captions)")


if __name__ == "__main__":
    main()
