#!/usr/bin/env python3
"""Cross-platform 48kHz audio mixing, word-exact subtitle alignment, .srt, _post.md & cue_map.json builder."""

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
from tts import load_env_key  # noqa: E402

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


def align_words_gemini(vo_wav: Path, episode_dir: Path | None = None) -> list[dict]:
    """Use gemini-transcribe-1 word_info offsets on the clean VO stem for exact spoken-frame subtitles."""
    try:
        from google import genai
        api_key = load_env_key(episode_dir)
    except Exception:
        return []

    client = genai.Client(api_key=api_key, http_options={"api_version": "v1beta"})
    up = client.files.upload(file=str(vo_wav))
    res = client.interactions.create(
        model="gemini-transcribe-1",
        input=[{"type": "audio", "uri": up.uri, "mime_type": up.mime_type}],
        generation_config={
            "transcription_config": {
                "mode": {"type": "verbatim", "timestamp_granularities": ["word"]},
                "language_codes": ["ml-IN", "en-IN"],
            }
        },
    )

    def _sec(val: str | float) -> float:
        if isinstance(val, (int, float)):
            return float(val)
        return float(str(val).rstrip("s"))

    words: list[dict] = []
    d = res.model_dump(exclude_none=True)
    for step in d.get("steps", []):
        for item in step.get("content", []):
            for ann in item.get("annotations", []):
                if ann.get("type") == "word_info" and ann.get("text"):
                    words.append({
                        "text": ann["text"].strip(),
                        "t0": round(_sec(ann.get("start_offset", 0)), 3),
                        "t1": round(_sec(ann.get("end_offset", 0)), 3),
                    })

    if not words:
        return []

    grouped: list[dict] = []
    i = 0
    while i < len(words):
        w0 = words[i]
        if i + 1 < len(words):
            w1 = words[i + 1]
            # Group adjacent short words unless pause gap > 0.25s
            if len(w0["text"]) + len(w1["text"]) <= 20 and (w1["t0"] - w0["t1"]) <= 0.25:
                grouped.append({"id": f"W{len(grouped)+1:03d}", "t0": w0["t0"], "t1": w1["t1"], "text": f"{w0['text']} {w1['text']}"})
                i += 2
                continue
        grouped.append({"id": f"W{len(grouped)+1:03d}", "t0": w0["t0"], "t1": w0["t1"], "text": w0["text"]})
        i += 1
    return grouped


def _fmt_srt_time(sec: float) -> str:
    ms = max(0, int(round(sec * 1000)))
    hh, rem = divmod(ms, 3_600_000)
    mm, rem = divmod(rem, 60_000)
    ss, mmm = divmod(rem, 1000)
    return f"{hh:02d}:{mm:02d}:{ss:02d},{mmm:03d}"


def write_srt(subtitles: list[dict], out_srt: Path) -> None:
    lines: list[str] = []
    for idx, s in enumerate(subtitles, start=1):
        lines.append(str(idx))
        lines.append(f"{_fmt_srt_time(s['t0'])} --> {_fmt_srt_time(s['t1'])}")
        lines.append(s["text"])
        lines.append("")
    out_srt.parent.mkdir(parents=True, exist_ok=True)
    out_srt.write_text("\n".join(lines), encoding="utf-8")


def write_post_bundle(
    episode_dir: Path,
    dur: float,
    subtitles: list[dict],
    tags: list[str] | None = None,
    genre_label: str | None = None,
) -> Path:
    slug = episode_dir.name
    out_md = episode_dir / "output" / f"{slug}_post.md"
    out_md.parent.mkdir(parents=True, exist_ok=True)

    brand_file = ROOT / "brand.json"
    brand = json.loads(brand_file.read_text(encoding="utf-8")) if brand_file.is_file() else {}
    handle = brand.get("handle", "@jackdfilms")
    channel_name = brand.get("name", "JackdFilms")
    label = genre_label or "Malayalam 3D Story"
    tag_line = " ".join(
        t if t.startswith("#") else f"#{t}"
        for t in (tags or ["malayalam", "kerala", "3d", "shorts", "explainer"])
    )

    hook = " ".join(s["text"] for s in subtitles[:4]) if subtitles else slug
    sources_md = episode_dir / "SOURCES.md"
    sources_excerpt = sources_md.read_text(encoding="utf-8")[:900] if sources_md.is_file() else "_Add verified citations or Creative/Opinion note in SOURCES.md_"

    content = f"""# Upload Package — `{slug}` ({dur:.1f}s)

## YouTube Shorts Title Ideas
- `{hook}` — {channel_name} ({label}) #shorts #malayalam
- എന്തുകൊണ്ടാണ് ഇത് ഇങ്ങനെ സംഭവിച്ചത്? | {channel_name} Malayalam

## Instagram Reels Caption Draft *(polish with ig-caption + ig-human before posting)*
{hook}

ഇതിന്റെ മുഴുവൻ കഥയും കാരണവും 3D-യിൽ കണ്ടുനോക്കൂ ({handle}).

നിങ്ങളുടെ അഭിപ്രായം കമന്റ് ചെയ്യൂ 👇

{tag_line}

## Verified Sources / Notes
{sources_excerpt}
"""
    out_md.write_text(content, encoding="utf-8")
    return out_md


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
    word_align: bool = True,
    post_tags: list[str] | None = None,
    post_genre: str | None = None,
) -> Path:
    out_dir = episode_dir / "out"
    src_dir = episode_dir / "src"
    output_dir = episode_dir / "output"
    out_dir.mkdir(parents=True, exist_ok=True)
    src_dir.mkdir(parents=True, exist_ok=True)
    output_dir.mkdir(parents=True, exist_ok=True)

    # Save clean VO stem for exact word alignment if requested
    vo_stem_wav = out_dir / "vo_stem.wav"
    sf.write(str(vo_stem_wav), vo_buf.astype(np.float32), SR)
    if word_align:
        try:
            aligned = align_words_gemini(vo_stem_wav, episode_dir=episode_dir)
            if len(aligned) >= max(2, len(subtitles) // 3):
                subtitles = aligned
                print(f"Word-exact ASR alignment enabled ({len(subtitles)} timed cues via gemini-transcribe-1)")
        except Exception as exc:
            print(f"Word alignment skipped (using proportional fallback): {exc}")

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
    write_srt(subtitles, output_dir / f"{episode_dir.name}.srt")
    post_md = write_post_bundle(episode_dir, dur, subtitles, tags=post_tags, genre_label=post_genre)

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
    print(f"Saved {mix_wav}, subtitles.json ({len(subtitles)} cues), .srt, {post_md.name}, cue_map.json")
    return mix_wav
