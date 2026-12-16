#!/usr/bin/env python3
"""Generate expressive Kerala Malayalam narration for Railway Thermal Expansion Explainer (7xS87iActkU remake) via gemini-3.8-flash-tts."""

from __future__ import annotations

import base64
import os
import signal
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


BEATS = [
    ("M01", "ഇവൻ റെയിൽവേ പാളത്തിൽ ഓരോ മുപ്പത്തൊമ്പത് അടി കൂടുമ്പോഴും ഒരു വിടവിട്ട് മുറിച്ചു വെച്ചു."),
    ("M02", "രണ്ട് കമ്പനികൾ ഒരു ആഴമേറിയ മലയിടുക്കിലൂടെ ട്രെയിൻ പാളം പണിയാൻ മത്സരിക്കുകയാണ്. ആദ്യം തീർക്കുന്നവർക്ക് രാജ്യത്തെ മുഴുവൻ ബിസിനസ്സും കിട്ടും."),
    ("M03", "ടീമിലെ ഏറ്റവും പ്രായം കുറഞ്ഞ എൻജിനീയറായിരുന്നു ഇവൻ. ഓരോ റെയിലിനും ഇടയിൽ ഒരു വിരൽ കയറുന്ന വിടവ് കണ്ടതും, മുതലാളിയുടെ മുഖം ദേഷ്യം കൊണ്ട് പർപ്പിൾ നിറമായി! 'നീ എന്റെ പാളം നശിപ്പിക്കുകയാണോ?' പക്ഷേ ഒരൊറ്റ വിടവ് പോലും അടയ്ക്കാൻ അവൻ തയ്യാറായില്ല."),
    ("M04", "എതിർ കമ്പനി പാളങ്ങൾ തൊട്ടുരുമ്മി കൃത്യമായി വെച്ച്, ആദ്യം പണി തീർത്തു. അവരുടെ ട്രെയിൻ ഒരു ശബ്ദവുമില്ലാതെ ഒഴുകിപ്പോയി! പക്ഷേ ഇവന്റെ ട്രെയിൻ ഓരോ വിടവിലും 'കടക്-മടക്' എന്ന് കുലുങ്ങി! പത്രങ്ങളെല്ലാം അതിനെ 'കടക്-മടക് ലൈൻ' എന്ന് കളിയാക്കി; യാത്രക്കാരെല്ലാം ശബ്ദമില്ലാത്ത ട്രെയിനിലേക്ക് മാറി."),
    ("M05", "പിന്നെ വേനൽക്കാലം വന്നു! അവിടെയൊരു വിചിത്ര കാര്യം സംഭവിച്ചു: ചൂടേറും തോറും ഇവന്റെ പാളത്തിലെ വിടവുകൾ ചുരുങ്ങാൻ തുടങ്ങി. മെയ് മാസത്തിൽ ഒരു കോയിൻ മാത്രം കയറുന്ന അത്രയും ആയി; ജൂലൈ ആയപ്പോൾ വെറും ഒരു കടലാസ് കഷ്ണം മാത്രം! ഇത് കണ്ട് മുതലാളിക്ക് സന്തോഷമായി: 'കണ്ടോ, നിന്റെ വിടവുകൾക്ക് പോലും തെറ്റ് മനസ്സിലായി!'"),
    ("M06", "അതേസമയം, പെർഫെക്റ്റ് എന്ന് പറഞ്ഞ എതിർ പാളങ്ങൾ ഉച്ചവെയിലിൽ ഞെരങ്ങാൻ തുടങ്ങി. വികസിക്കാൻ സ്ഥലമില്ലാതെ ഇരുമ്പ് തമ്മിൽ തള്ളാൻ തുടങ്ങി."),
    ("M07", "ഏറ്റവും ചൂടേറിയ ആ ദിവസം, ഇവന്റെ പാളങ്ങളിലെ വിടവ് പൂർണ്ണമായി അടഞ്ഞ് പാളം നേരെ നിന്നു! എന്നാൽ താഴ്‌വരയുടെ നടുവിൽ വെച്ച്, എതിർ കമ്പനിയുടെ പാളം ഒരു പാമ്പ് പോലെ വശത്തേക്ക് വളഞ്ഞു; നേരെ ഒരു ട്രെയിൻ കയറിവരുന്ന അതേ നിമിഷം!"),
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
                        "style": "brisk, clear, energetic Malayalam explainer YouTube Shorts narrator, friendly storytelling pace, expressive voice acting for dialogue quotes, distinct short pause at each ellipses separator",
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
    out_dir.mkdir(parents=True, exist_ok=True)

    p1 = BEATS[:4]
    p2 = BEATS[4:]

    print("Synthesizing Part 1 (M01..M04) via gemini-3.8-flash-tts...")
    p1_wav = out_dir / "vo_part1.wav"
    synth_part(client, " ... ... ".join(b[1] for b in p1), p1_wav)

    print("Synthesizing Part 2 (M05..M07) via gemini-3.8-flash-tts...")
    p2_wav = out_dir / "vo_part2.wav"
    synth_part(client, " ... ... ".join(b[1] for b in p2), p2_wav)

    for w in (p1_wav, p2_wav):
        y, sr = sf.read(str(w))
        if y.ndim > 1:
            y = y.mean(axis=1)
        y48 = resample_poly(y, 48000, sr).astype(np.float32) if sr != 48000 else y.astype(np.float32)
        ints = librosa.effects.split(y48, top_db=30, frame_length=1024, hop_length=256)
        print(f"\n{w.name}: total={len(y48)/48000:.2f}s, gaps >= 0.22s:")
        for i in range(1, len(ints)):
            a, b = ints[i - 1][1] / 48000, ints[i][0] / 48000
            if (b - a) >= 0.22:
                print(f"  gap {a:6.3f} -> {b:6.3f} (dur={b-a:.3f}s)")


if __name__ == "__main__":
    main()
