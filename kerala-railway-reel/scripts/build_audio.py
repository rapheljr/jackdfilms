#!/usr/bin/env python3
"""Build 80.0s Kerala Railway Thermal Expansion Explainer audio mix & src/cue_map.json."""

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
DUR = 80.0
N = int(round(DUR * SR))
BEATS_PER_LOOP = 120
BEAT = DUR / BEATS_PER_LOOP  # 0.66667s -> exact 90.00 BPM (30 bars of 4/4)
VO_TEMPO = 1.18

# Verified silence bounds from gen_tts_ml.py + listening check on vo_part1.wav (50.72s) & vo_part2.wav (43.24s)
PART1_TEXTS = [
    ("M01", 0.25, 0.00, 4.95, "ഇവൻ റെയിൽവേ പാളത്തിൽ ഓരോ മുപ്പത്തൊമ്പത് അടി കൂടുമ്പോഴും ഒരു വിടവിട്ട് മുറിച്ചു വെച്ചു."),
    ("M02", 4.90, 5.45, 13.55, "രണ്ട് കമ്പനികൾ ഒരു ആഴമേറിയ മലയിടുക്കിലൂടെ ട്രെയിൻ പാളം പണിയാൻ മത്സരിക്കുകയാണ്. ആദ്യം തീർക്കുന്നവർക്ക് രാജ്യത്തെ മുഴുവൻ ബിസിനസ്സും കിട്ടും."),
    ("M03", 12.10, 14.10, 30.75, "ടീമിലെ ഏറ്റവും പ്രായം കുറഞ്ഞ എൻജിനീയറായിരുന്നു ഇവൻ. ഓരോ റെയിലിനും ഇടയിൽ ഒരു വിരൽ കയറുന്ന വിടവ് കണ്ടതും, മുതലാളിയുടെ മുഖം ദേഷ്യം കൊണ്ട് പർപ്പിൾ നിറമായി! 'നീ എന്റെ പാളം നശിപ്പിക്കുകയാണോ?' പക്ഷേ ഒരൊറ്റ വിടവ് പോലും അടയ്ക്കാൻ അവൻ തയ്യാറായില്ല."),
    ("M04", 26.55, 31.35, 50.72, "എതിർ കമ്പനി പാളങ്ങൾ തൊട്ടുരുമ്മി കൃത്യമായി വെച്ച്, ആദ്യം പണി തീർത്തു. അവരുടെ ട്രെയിൻ ഒരു ശബ്ദവുമില്ലാതെ ഒഴുകിപ്പോയി! പക്ഷേ ഇവന്റെ ട്രെയിൻ ഓരോ വിടവിലും 'കടക്-മടക്' എന്ന് കുലുങ്ങി! പത്രങ്ങളെല്ലാം അതിനെ 'കടക്-മടക് ലൈൻ' എന്ന് കളിയാക്കി; യാത്രക്കാരെല്ലാം ശബ്ദമില്ലാത്ത ട്രെയിനിലേക്ക് മാറി."),
]

PART2_TEXTS = [
    ("M05", 43.30, 0.00, 19.10, "പിന്നെ വേനൽക്കാലം വന്നു! അവിടെയൊരു വിചിത്ര കാര്യം സംഭവിച്ചു: ചൂടേറും തോറും ഇവന്റെ പാളത്തിലെ വിടവുകൾ ചുരുങ്ങാൻ തുടങ്ങി. മെയ് മാസത്തിൽ ഒരു കോയിൻ മാത്രം കയറുന്ന അത്രയും ആയി; ജൂലൈ ആയപ്പോൾ വെറും ഒരു കടലാസ് കഷ്ണം മാത്രം! ഇത് കണ്ട് മുതലാളിക്ക് സന്തോഷമായി: 'കണ്ടോ, നിന്റെ വിടവുകൾക്ക് പോലും തെറ്റ് മനസ്സിലായി!'"),
    ("M06", 59.75, 19.70, 27.75, "അതേസമയം, പെർഫെക്റ്റ് എന്ന് പറഞ്ഞ എതിർ പാളങ്ങൾ ഉച്ചവെയിലിൽ ഞെരങ്ങാൻ തുടങ്ങി. വികസിക്കാൻ സ്ഥലമില്ലാതെ ഇരുമ്പ് തമ്മിൽ തള്ളാൻ തുടങ്ങി."),
    ("M07", 66.85, 27.95, 43.24, "ഏറ്റവും ചൂടേറിയ ആ ദിവസം, ഇവന്റെ പാളങ്ങളിലെ വിടവ് പൂർണ്ണമായി അടഞ്ഞ് പാളം നേരെ നിന്നു! എന്നാൽ താഴ്‌വരയുടെ നടുവിൽ വെച്ച്, എതിർ കമ്പനിയുടെ പാളം ഒരു പാമ്പ് പോലെ വശത്തേക്ക് വളഞ്ഞു; നേരെ ഒരു ട്രെയിൻ കയറിവരുന്ന അതേ നിമിഷം!"),
]


def build_railway_music() -> np.ndarray:
    """90.0 BPM upbeat railway storytelling groove: locomotive brushed shuffle + warm acoustic pluck + upright bass."""
    buf = np.zeros((N, 2), dtype=np.float64)
    rng = np.random.default_rng(77)

    def bass_note(freq: float, dur: float = 0.42, v: float = 0.34) -> np.ndarray:
        tt = sfx.t_(dur)
        w = (
            np.sin(2 * np.pi * freq * tt)
            + 0.28 * np.sin(2 * np.pi * freq * 2.0 * tt) * np.exp(-tt / 0.14)
        ) * sfx.env_exp(dur, 0.18)
        return sfx.norm(w) * v

    def pluck(freq: float, dur: float = 0.24, v: float = 0.19) -> np.ndarray:
        tt = sfx.t_(dur)
        w = (
            np.sin(2 * np.pi * freq * tt) * sfx.env_exp(dur, 0.09)
            + 0.32 * np.sin(2 * np.pi * freq * 2.0 * tt) * sfx.env_exp(dur, 0.05)
            + 0.14 * np.sin(2 * np.pi * freq * 3.0 * tt) * sfx.env_exp(dur, 0.025)
        )
        return sfx.norm(w) * v

    def kick(v: float = 0.40) -> np.ndarray:
        d = 0.16
        tt = sfx.t_(d)
        f = 52.0 + 90.0 * np.exp(-tt / 0.018)
        return sfx.norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * sfx.env_exp(d, 0.06)) * v

    def brush_hat(v: float = 0.13) -> np.ndarray:
        d = 0.055
        return sfx.norm(sfx.bp(sfx.noise(d), 2800, 8800) * sfx.env_exp(d, 0.014)) * v

    # Adventurous C-G-Am-F railway race progression
    chords = [
        (130.81, [261.63, 329.63, 392.00, 523.25]),  # C
        (98.00,  [246.94, 293.66, 392.00, 493.88]),  # G
        (110.00, [261.63, 329.63, 440.00, 523.25]),  # Am
        (87.31,  [261.63, 349.23, 440.00, 523.25]),  # F
    ]

    for b in range(BEATS_PER_LOOP):
        t = b * BEAT
        bar_idx = (b // 4) % len(chords)
        root, notes = chords[bar_idx]

        # Classic locomotive chug rhythm ("chug-a-chug-a")
        if b % 2 == 0:
            sfx.add(buf, kick(0.42 if b % 4 == 0 else 0.30), t, 1.0, 0.0)
        for sub in (0.0, 0.25, 0.5, 0.75):
            v = 0.15 if sub in (0.0, 0.5) else 0.08
            sfx.add(buf, brush_hat(v), t + sub * BEAT, 1.0, float(rng.uniform(-0.15, 0.15)))

        if b % 4 in (0, 2):
            sfx.add(buf, bass_note(root), t, 1.0, 0.0)
        elif b % 4 == 3:
            sfx.add(buf, bass_note(root * 1.5, dur=0.22, v=0.24), t + BEAT * 0.5, 1.0, 0.0)

        n1 = notes[b % len(notes)]
        n2 = notes[(b + 1) % len(notes)]
        sfx.add(buf, pluck(n1), t, 1.0, -0.20 if b % 2 == 0 else 0.20)
        sfx.add(buf, pluck(n2, dur=0.18, v=0.13), t + BEAT * 0.5, 1.0, 0.22 if b % 2 == 0 else -0.22)

    fade_s = int(0.14 * SR)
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
        sfx.add(vo_buf, chunk, place_t0, gain=0.92, pan=0.0)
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
            tt = sfx.t_(0.22)
            tone = np.sin(2 * np.pi * base * m * tt) * sfx.env_exp(0.22, 0.06) * v
            sfx.add(buf, tone, t + k * 0.045, 1.0, (k - 1) * 0.15)

    def whoosh(t: float, d: float = 0.28, f0: float = 300, f1: float = 1200, v: float = 0.26, pan: float = 0.0):
        n = sfx.noise(d)
        env = np.sin(np.linspace(0, np.pi, len(n))) ** 1.2
        w = sfx.norm(sfx.bp(n, min(f0, f1), max(f0, f1))) * env * v
        sfx.add(buf, w, t, 1.0, pan)

    def steam_whistle(t: float, dur: float = 0.85, base: float = 520.0, v: float = 0.22):
        tt = sfx.t_(dur)
        w = (
            np.sin(2 * np.pi * base * tt) * 0.45
            + np.sin(2 * np.pi * (base * 1.26) * tt) * 0.35
            + np.sin(2 * np.pi * (base * 1.5) * tt) * 0.25
        )
        env = np.minimum(1.0, tt / 0.08) * np.minimum(1.0, (dur - tt) / 0.18)
        sfx.add(buf, sfx.norm(w) * env * v, t, 1.0, -0.1)

    def clickety_clack(t0: float, reps: int = 4):
        for k in range(reps):
            bt = t0 + k * 0.72
            sfx.add(buf, sfx.clack(pitch=1.55, v=0.34), bt, 1.0, -0.15)
            sfx.add(buf, sfx.clack(pitch=1.25, v=0.30), bt + 0.16, 1.0, 0.15)

    # M01: Handsaw metal cut + oncoming steam whistle
    for k in range(3):
        whoosh(events["saw_cut"] + k * 0.38, d=0.20, f0=1800, f1=4200, v=0.22)
    steam_whistle(events["hook_train"], dur=0.95, base=510.0, v=0.24)

    # M02: Beam spike hammer clangs + cash jackpot chime
    for k in range(3):
        sfx.add(buf, sfx.clack(pitch=1.8, v=0.30), events["spike_hammer"] + k * 0.28, 1.0, 0.0)
    chime(events["prize_reveal"], base=780.0, v=0.20)

    # M03: Angry Boss teapot steam whistle
    steam_whistle(events["boss_purple"], dur=0.75, base=1180.0, v=0.20)
    sfx.add(buf, sfx.thump(v=0.40, f=95), events["boss_purple"] + 0.04, 1.0, 0.0)

    # M04: Rival rail snaps + velvet glide + Hero clickety-clack + crowd transition whoosh
    for k in range(3):
        sfx.add(buf, sfx.clack(pitch=1.45, v=0.26), events["rival_rail_drop"] + k * 0.22, 1.0, 0.0)
    whoosh(events["rival_glide"], d=0.65, f0=220, f1=880, v=0.18)
    clickety_clack(events["clickety_clack"], reps=4)
    whoosh(events["paper_headline"], d=0.28, f0=900, f1=2800, v=0.22)

    # M05: Summer heat transition + crisp metallic coin clink + paper slip + boss cane tap
    whoosh(events["summer_heat"], d=0.45, f0=420, f1=1600, v=0.22)
    tt_c = sfx.t_(0.28)
    coin = (np.sin(2 * np.pi * 2450 * tt_c) + 0.45 * np.sin(2 * np.pi * 3920 * tt_c)) * sfx.env_exp(0.28, 0.10)
    sfx.add(buf, sfx.norm(coin) * 0.28, events["coin_drop"], 1.0, 0.0)
    whoosh(events["paper_slide"], d=0.22, f0=2400, f1=5200, v=0.18)
    sfx.add(buf, sfx.clack(pitch=1.2, v=0.28), events["boss_thrilled"], 1.0, 0.0)

    # M06: Rising strained metallic groan of tight rival rails
    gd = 3.2
    tt_g = sfx.t_(gd)
    gf = 98.0 + 48.0 * (tt_g / gd)
    groan = np.sin(2 * np.pi * np.cumsum(gf) / SR) * 0.55 + np.sin(2 * np.pi * np.cumsum(gf * 2.02) / SR) * 0.30
    genv = np.minimum(1.0, tt_g / 0.35) * np.minimum(1.0, (gd - tt_g) / 0.40)
    sfx.add(buf, sfx.norm(groan) * genv * 0.24, events["rail_groan"], 1.0, 0.0)

    # M07: Safe gap clink shut -> giant metallic Sun-Kink SNAP & derailment crash!
    sfx.add(buf, sfx.clack(pitch=1.9, v=0.34), events["gaps_close"], 1.0, 0.0)
    chime(events["gaps_close"] + 0.05, base=880.0, v=0.16)
    sfx.add(buf, sfx.thump(v=0.62, f=68), events["sun_kink"], 1.0, 0.0)
    sfx.add(buf, sfx.clack(pitch=0.75, v=0.45), events["sun_kink"] + 0.05, 1.0, 0.0)
    whoosh(events["train_derail"], d=0.75, f0=1400, f1=220, v=0.34)
    sfx.add(buf, sfx.thump(v=0.65, f=58), events["train_derail"] + 0.35, 1.0, 0.0)

    # Every stacked stamp gets punchy thump + chime
    for stamp_t in stamps.values():
        sfx.add(buf, sfx.thump(v=0.36, f=128), stamp_t, 1.0, 0.0)
        chime(stamp_t + 0.02, 740.0)

    return buf


def main() -> None:
    out_dir = PROJECT / "out"
    out_dir.mkdir(parents=True, exist_ok=True)

    music = build_railway_music()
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

    order = ["M01", "M02", "M03", "M04", "M05", "M06", "M07"]
    for a, b in zip(order, order[1:]):
        gap = placed[b][0] - placed[a][1]
        print(f"  gap {a:4s}->{b:4s} = {gap:.3f}s")
        assert gap >= 0.15, f"Insufficient gap {a}->{b}: {gap:.3f}s"

    stamps = {
        "gap":       nearest_beat(placed["M01"][0] + 2.4),
        "clickety":  nearest_beat(placed["M04"][0] + 8.0),
        "expansion": nearest_beat(placed["M05"][0] + 2.5),
        "sunkink":   nearest_beat(placed["M07"][0] + 7.5),
    }

    events = {
        "saw_cut":         0.40,
        "hook_train":      2.30,
        "spike_hammer":    6.80,
        "prize_reveal":    9.80,
        "boss_purple":     18.20,
        "rival_rail_drop": 26.80,
        "rival_glide":     30.20,
        "clickety_clack":  33.60,
        "paper_headline":  37.20,
        "summer_heat":     43.40,
        "coin_drop":       48.60,
        "paper_slide":     51.80,
        "boss_thrilled":   55.40,
        "rail_groan":      60.60,
        "gaps_close":      69.60,
        "sun_kink":        74.20,
        "train_derail":    76.80,
    }

    shots = {
        "hook":     0.0,
        "race":     4.6,
        "boss":     11.8,
        "rival":    26.2,
        "summer":   43.0,
        "groan":    59.4,
        "derail":   66.6,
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
