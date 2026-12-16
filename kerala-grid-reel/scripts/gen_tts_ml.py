#!/usr/bin/env python3
"""Generate crisp Kerala Malayalam narration (single-shot per part) via Gemini TTS and auto-place phrases."""

from __future__ import annotations

import base64
import json
import os
import re
import signal
import sys
from pathlib import Path

import librosa
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly

PROJECT = Path(__file__).resolve().parent.parent
ROOT = PROJECT.parent


def load_env_key() -> str | None:
    if os.environ.get("GEMINI_API_KEY"):
        return os.environ["GEMINI_API_KEY"]
    for p in (PROJECT / ".env", ROOT / ".env", Path.home() / ".config/watch/.env", Path.home() / ".env"):
        if p.is_file():
            for line in p.read_text(encoding="utf-8").splitlines():
                line = line.strip()
                if line.startswith("GEMINI_API_KEY="):
                    val = line.split("=", 1)[1].strip().strip('"').strip("'")
                    if val:
                        return val
    return None


# Ideal conversational Kerala Malayalam script using everyday Kerala terminology
BEATS = [
    ("M01", 0.15, "നിങ്ങളുടെ മുറി ഇരുട്ടിലാണ്. അപ്പോൾ ഒരു ചക്രം കറക്കി നോക്കി; പക്ഷേ കാറ്റ് മാത്രമേ ഉണ്ടായുള്ളൂ."),
    ("M02", 6.20, "അപ്പോൾ ചക്രത്തിൽ ഒരു കാന്തവും, അടുത്ത് ചെമ്പുകമ്പി ചുറ്റിയ കോയിലും വെച്ചു. കാന്തം അടുത്തുകൂടി പോകുമ്പോഴൊക്കെ കമ്പിയിലെ കറന്റിന് ഒരു തള്ളൽ കിട്ടും, അപ്പോൾ ബൾബ് ഒന്ന് മിന്നും. ഇതാണ് കാന്തം."),
    ("M03", 15.80, "മിന്നുന്ന വെളിച്ചത്തിൽ വായിക്കാൻ പറ്റില്ല. അപ്പോൾ ചുറ്റിലും കൂടുതൽ കാന്തങ്ങളും കോയിലുകളും വെച്ചു. ഇപ്പോൾ മിന്നലുകൾ വേഗത്തിലായി, തെളിഞ്ഞ ഒറ്റ വെളിച്ചമായി മാറി. ഇതാണ് ജനറേറ്റർ."),
    ("M04", 25.00, "പക്ഷേ കൈ തളർന്നാൽ ഉടനെ ലൈറ്റ് പോകും. അതുകൊണ്ട് ചക്രം ഒരു പുഴയുടെ അടുത്ത് കൊണ്ടുപോയി, കുറുകെ ഒരു ഭിത്തി കെട്ടി, വീഴുന്ന വെള്ളം കൊണ്ട് ചക്രം കറക്കി. ഇതാണ് ഡാം."),
    ("M05", 34.80, "പക്ഷേ പുഴ വീട്ടിൽ നിന്നും കിലോമീറ്ററുകൾ അകലെയാണ്. നീളമുള്ള കമ്പി വഴിയിൽ ചൂടായി പവർ നഷ്ടമാകും. അതുകൊണ്ട് ഒരു ഇരുമ്പ് റിംഗിന്റെ ഒരറ്റത്ത് കുറച്ചു ചുറ്റും, മറ്റേ അറ്റത്ത് നിറയെ ചുറ്റും കൊടുത്തു. ഇപ്പോൾ കുറച്ച് കറന്റ് മാത്രമേ ഒഴുകൂ, പക്ഷേ പിന്നിൽ വലിയൊരു വോൾട്ടേജ് തള്ളൽ ഉണ്ട്; കമ്പി ചൂടാകില്ല. ഇതാണ് സ്റ്റെപ്പ്-അപ്പ് ട്രാൻസ്‌ഫോർമർ."),
    ("M06", 48.20, "പക്ഷേ ഇത്രയും വലിയ വോൾട്ടേജ് വായുവിലൂടെ ചാടി അടുത്തു നിൽക്കുന്നവരെ ഷോക്കടിക്കാം. അതുകൊണ്ട് കറന്റ് കടക്കാത്ത ഗ്ലാസ് ഇൻസുലേറ്ററുകളിൽ തൂക്കി, വലിയ സ്റ്റീൽ ടവറുകളിൽ കമ്പി ഉയർത്തിക്കെട്ടി. ഇതാണ് ഇലക്ട്രിക് ടവർ."),
    ("M07", 57.60, "പക്ഷേ ഇത്രയും പവർ നേരെ വീട്ടിലെത്തിയാൽ ബൾബ് പൊട്ടിത്തെറിക്കും. അതുകൊണ്ട് വീടിന് പുറത്തെ പോസ്റ്റിൽ ഇതേ വിദ്യ തിരിച്ചു വെച്ചു; അകത്തേക്ക് നിറയെ ചുറ്റുകൾ, പുറത്തേക്ക് കുറച്ചു ചുറ്റുകൾ. ഇതാണ് സ്റ്റെപ്പ്-ഡൗൺ ട്രാൻസ്‌ഫോർമർ."),
    ("M08", 67.60, "പക്ഷേ ഇപ്പോൾ ലൈറ്റ് എപ്പോഴും ഓൺ ആയിരിക്കും. അപ്പോൾ ചുവരിലെ വയറിൽ ചെറിയൊരു ഗ്യാപ്പ് ഇട്ട് ഒരു ബട്ടൺ വെച്ചു. ഇതാണ് സ്വിച്ച്."),
    ("M09", 73.60, "പക്ഷേ അടുക്കളയിൽ കെറ്റിലും മിക്സിയും ഹീറ്ററും അയൺ ബോക്സും എല്ലാം ഒരേ പ്ലഗ്ഗിൽ കുത്തിയാൽ, ചുവരിലെ വയർ ചൂടായി തീപിടിക്കും. അതുകൊണ്ട് തനിയെ ഓഫ് ആകുന്ന ഒരു സ്വിച്ച് വെച്ചു. ഇതാണ് എം.സി.ബി."),
    ("M10a", 83.20, "പക്ഷേ വൈകുന്നേരം നാട്ടുകാരെല്ലാം ലൈറ്റ് ഇടുമ്പോൾ, ഓരോ ബൾബും ആ ചക്രത്തെ പിടിച്ചു വലിക്കും, ചക്രം പതുക്കെയാകും. അപ്പോൾ ഡാമിന്റെ ഷട്ടർ കൂടുതൽ തുറക്കും, വെള്ളം ഇരച്ചുകയറി ചക്രം വേഗം നിലനിർത്തും. ഇതാണ് ഡാം ഷട്ടർ."),
    ("M10b", 94.60, "അഭിനന്ദനങ്ങൾ! നിങ്ങളുടെ മുറിയിൽ വെളിച്ചമായി. ഈ ബൾബിലെ വെളിച്ചം ഉണ്ടായത് കണ്ണിമയ്ക്കുന്നതിനും മുൻപ് കിലോമീറ്ററുകൾ അകലെ കറങ്ങുന്ന ഒരു ചക്രത്തിൽ നിന്നാണ്. അതെല്ലാം തുടങ്ങുന്നത്..."),
]


def synth_part(client, text: str, out_wav: Path, voice="Puck"):
    def _alarm(signum, frame):
        raise TimeoutError("TTS call timed out")

    old = signal.signal(signal.SIGALRM, _alarm)
    signal.alarm(95)
    try:
        interaction = client.interactions.create(
            model="gemini-3.8-flash-tts",
            input=[{
                "type": "user_input",
                "content": [{
                    "type": "text",
                    "text": text,
                    "annotations": [{
                        "type": "speech_metadata",
                        "style": "brisk, clear, energetic Malayalam explainer YouTube Shorts narrator, friendly storytelling pace, distinct short pause at each ellipses separator",
                    }],
                }],
            }],
            response_format={"type": "audio"},
            generation_config={"speech_config": [{"voice": voice}]},
        )
        out_wav.write_bytes(base64.b64decode(interaction.output_audio.data))
    finally:
        signal.alarm(0)
        signal.signal(signal.SIGALRM, old)


def inspect_segments(wav_path: Path, expected_count: int):
    y, sr = sf.read(str(wav_path))
    if y.ndim > 1:
        y = y.mean(axis=1)
    y48 = resample_poly(y, 48000, sr).astype(np.float32) if sr != 48000 else y.astype(np.float32)
    intervals = librosa.effects.split(y48, top_db=34, frame_length=2048, hop_length=512)
    # Merge gaps shorter than 0.35s (inter-sentence pauses are tiny, ellipses gaps are larger)
    merged = []
    for s, e in intervals:
        if merged and (s - merged[-1][1]) < int(0.32 * 48000):
            merged[-1][1] = e
        else:
            merged.append([int(s), int(e)])
    out = [(round(s / 48000, 3), round(e / 48000, 3)) for s, e in merged]
    print(f"{wav_path.name}: total={len(y48)/48000:.2f}s, detected {len(out)} segments (expected {expected_count}):")
    for idx, (s, e) in enumerate(out):
        print(f"  seg {idx}: [{s:.2f}s .. {e:.2f}s] ({e-s:.2f}s)")
    return out


def main():
    api_key = load_env_key()
    if not api_key:
        raise RuntimeError("Missing GEMINI_API_KEY in .env")

    from google import genai
    from google.genai import types

    client = genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(api_version="v1beta", timeout=90_000),
    )

    out_dir = PROJECT / "out"
    part1 = BEATS[:5]
    part2 = BEATS[5:]

    t1 = " ... ... ".join(b[2] for b in part1)
    t2 = " ... ... ".join(b[2] for b in part2)

    p1_wav = out_dir / "vo_part1_v2.wav"
    p2_wav = out_dir / "vo_part2_v2.wav"

    print("Synthesizing Part 1 (M01..M05)...")
    synth_part(client, t1, p1_wav)
    s1 = inspect_segments(p1_wav, len(part1))

    print("Synthesizing Part 2 (M06..M10b)...")
    synth_part(client, t2, p2_wav)
    s2 = inspect_segments(p2_wav, len(part2))

    report = {"part1_bounds": s1, "part2_bounds": s2}
    (out_dir / "tts_v2_bounds.json").write_text(json.dumps(report, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
