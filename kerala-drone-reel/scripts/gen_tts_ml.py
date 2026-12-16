#!/usr/bin/env python3
"""Generate expressive Kerala Malayalam narration for Drone Explainer (Dg5AtVxAak9 remake) via gemini-3.8-flash-tts."""

from __future__ import annotations

import base64
import json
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
    ("M01", "ഒരു പലകയിൽ നാല് പ്രൊപ്പല്ലറുകൾ വെച്ചാൽ ഒരു ഡ്രോൺ ആകും. പക്ഷേ പലകയ്ക്ക് ഭാരം കൂടുതലാണ്, കാറ്റ് താഴേക്ക് പോകാനും തടസ്സമാകും. അതുകൊണ്ട് ആവശ്യമില്ലാത്ത ഭാഗമെല്ലാം മുറിച്ചുമാറ്റി, നാല് അറ്റത്തും പ്രൊപ്പല്ലറുള്ള ഒരു എക്സ് രൂപം ഉണ്ടാക്കി. ഇതാണ് ഫ്രെയിം."),
    ("M02", "പക്ഷേ ഇവയെങ്ങനെ കറക്കും? ഓരോന്നിന്റെയും അടിയിൽ ഒരു മോട്ടോർ വെച്ചു. ഉള്ളിലെ കോയിലുകൾ അനങ്ങാതെ നിൽക്കും, പുറത്തുള്ള കാന്തങ്ങൾ ചുറ്റും കറങ്ങും; തേഞ്ഞുതീരുന്ന ബ്രഷുകളൊന്നുമില്ല."),
    ("M03", "പക്ഷേ ബാറ്ററിയിൽ നേരിട്ട് കണക്ട് ചെയ്താൽ ഇത് കറങ്ങില്ല. കോയിലുകളെ ഓരോന്നായി ഓൺ ആക്കി കാന്തങ്ങളെ കറക്കാൻ ഒരു സർക്യൂട്ട് വേണം. ഇതാണ് സ്പീഡ് കൺട്രോളർ, അഥവാ ഇ.എസ്.സി."),
    ("M04", "പക്ഷേ പറന്നുയരുമ്പോൾ, സർപ്രൈസ്! ഇതൊരു ഫിഡ്ജറ്റ് സ്പിന്നർ പോലെ കറങ്ങാൻ തുടങ്ങും. എല്ലാ പ്രൊപ്പല്ലറുകളും ഒരേ ദിശയിൽ കറങ്ങുമ്പോൾ, ഡ്രോൺ എതിർദിശയിൽ കറങ്ങും. ഇതിന് പരിഹാരം? എതിർകോണുകളിലെ രണ്ടെണ്ണം ഒരു ദിശയിലും, മറ്റേ രണ്ടെണ്ണം എതിർദിശയിലും കറക്കും."),
    ("M05", "പക്ഷേ ഇപ്പോൾ രണ്ടെണ്ണം കാറ്റ് മുകളിലേക്കാണ് തള്ളുന്നത്, നിലത്തുനിന്ന് പൊങ്ങില്ല! അപ്പോൾ ആ രണ്ടെണ്ണത്തിനെ മിറർ ഡിസൈനുള്ള പ്രൊപ്പല്ലറുകളാക്കി മാറ്റും; നാലും താഴേക്ക് കാറ്റ് തള്ളും. തെറ്റി വെച്ചാൽ ഡ്രോൺ മറിഞ്ഞുവീഴും."),
    ("M06", "ഇപ്പോൾ ഡ്രോൺ ഉയരും, പക്ഷേ തിരിക്കാൻ പറ്റില്ല. കയ്യിലുള്ള റിമോട്ട് എടുത്ത് സ്റ്റിക്ക് തള്ളിയാലും ഒന്നും നടക്കില്ല. അപ്പോൾ ഓരോ മോട്ടോറും എത്ര വേഗത്തിൽ കറങ്ങണമെന്ന് തീരുമാനിക്കാൻ ഒരു കമ്പ്യൂട്ടർ വെച്ചു. ഇതാണ് ബ്രെയിൻ."),
    ("M07", "മുന്നോട്ട് പോകണോ? പിന്നിലെ മോട്ടോറുകൾ വേഗത്തിൽ കറങ്ങി ഡ്രോൺ മുന്നോട്ട് ചരിയും. തിരിയണോ? ഒരു ഡയഗണൽ ജോഡി വേഗം കൂട്ടും, മറ്റേത് കുറയ്ക്കും. നേരത്തെ കണ്ട ആ ഫിഡ്ജറ്റ് സ്പിന്നർ തന്നെ സ്റ്റിയറിങ് വീലാകും! പക്ഷേ ഒരു ചെറിയ കാറ്റ് വീശിയാൽ മറിഞ്ഞുപോകും."),
    ("M08", "അപ്പോൾ ഒരു ജൈറോസ്കോപ്പ് വെച്ചു; ഉള്ളിലെ സൂക്ഷ്മമായ ഭാഗങ്ങൾ വിറച്ച് ഏത് ചെറിയ ചെരിവും തിരിച്ചറിയുന്ന ഒരു ചിപ്പ്. ചില ഡ്രോണുകളിൽ സെക്കൻഡിൽ എണ്ണായിരം തവണ ഇത് ചെക്ക് ചെയ്യും, ബ്രെയിൻ ഉടനെ എല്ലാ മോട്ടോറുകളും അഡ്ജസ്റ്റ് ചെയ്യും."),
    ("M09", "ഇനി മറിഞ്ഞുവീഴില്ല, പക്ഷേ കാറ്റടിച്ചാൽ ദൂരേക്ക് ഒഴുകിപ്പോകും. വീടിന് പുറത്ത് ജി.പി.എസ് ഡ്രോണിന്റെ സ്ഥാനം ട്രാക്ക് ചെയ്യും."),
    ("M10", "പക്ഷേ വീടിനുള്ളിൽ ജി.പി.എസ് സിഗ്നൽ തീരെ കിട്ടില്ല. അപ്പോൾ താഴെ തറ നോക്കിയിരിക്കാൻ ഒരു ക്യാമറ വെച്ചു. തറയിലെ ഡിസൈനുകൾ മാറുന്നത് കണ്ടാൽ ഡ്രോൺ തെന്നിമാറുകയാണെന്ന് മനസ്സിലാക്കി തിരിച്ചു പറക്കും. പുറത്ത് കവർ കൂടി ഇട്ടാൽ ഒരിടത്ത് കൃത്യമായി പറന്നുനിൽക്കും. അങ്ങനെയാണ്..."),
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

    p1 = BEATS[:5]
    p2 = BEATS[5:]

    print("Synthesizing Part 1 (M01..M05) via gemini-3.8-flash-tts...")
    p1_wav = out_dir / "vo_part1.wav"
    synth_part(client, " ... ... ".join(b[1] for b in p1), p1_wav)

    print("Synthesizing Part 2 (M06..M10) via gemini-3.8-flash-tts...")
    p2_wav = out_dir / "vo_part2.wav"
    synth_part(client, " ... ... ".join(b[1] for b in p2), p2_wav)

    for w in (p1_wav, p2_wav):
        y, sr = sf.read(str(w))
        if y.ndim > 1:
            y = y.mean(axis=1)
        y48 = resample_poly(y, 48000, sr).astype(np.float32) if sr != 48000 else y.astype(np.float32)
        ints = librosa.effects.split(y48, top_db=30, frame_length=1024, hop_length=256)
        print(f"\n{w.name}: total={len(y48)/48000:.2f}s, gaps >= 0.25s:")
        for i in range(1, len(ints)):
            a, b = ints[i - 1][1] / 48000, ints[i][0] / 48000
            if (b - a) >= 0.25:
                print(f"  gap {a:6.3f} -> {b:6.3f} (dur={b-a:.3f}s)")


if __name__ == "__main__":
    main()
