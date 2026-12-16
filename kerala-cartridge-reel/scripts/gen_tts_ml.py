#!/usr/bin/env python3
"""Generate expressive Kerala Malayalam narration for 9x19mm Cartridge & Pistol Cycle (Dgsj4fqgtll remake) via gemini-3.8-flash-tts."""

from __future__ import annotations

import base64
import os
import signal
from pathlib import Path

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
    ("M01", "ഇത് വെറുമൊരു ബുള്ളറ്റ് അല്ല! ബുള്ളറ്റ് എന്ന് പറയുന്നത് ഇതിന്റെ മുന്നിലെ ആ ചെറിയ അറ്റം മാത്രമാണ്; ഈ സാധനം മുഴുവൻ അറിയപ്പെടുന്നത് കാർട്രിഡ്ജ് എന്നാണ്."),
    ("M02", "ഒമ്പത് മില്ലിമീറ്റർ വീതിയും, പത്തൊമ്പത് മില്ലിമീറ്റർ നീളവുമുള്ള ഒരു ബ്രാസ് കേസിങ്ങിന് മുകളിലാണ് ബുള്ളറ്റ് ഇരിക്കുന്നത്. അങ്ങനെയാണ് '9 by 19' എന്ന പേര് വരുന്നത്."),
    ("M03", "പക്ഷേ ഇപ്പോൾ ഇതൊരു കാലി ട്യൂബ് മാത്രമാണ്! ഇതിനെ മുന്നോട്ട് തള്ളാൻ ഉള്ളിൽ ഗൺപൗഡർ നിറയ്ക്കണം. ഗൺപൗഡർ ശരിക്കും പൊട്ടിത്തെറിക്കുകയല്ല; വളരെ വേഗത്തിൽ കത്തി, ചൂടുള്ള വാതകമായി മാറുകയാണ് ചെയ്യുന്നത്."),
    ("M04", "പക്ഷേ, പുറത്തുനിന്ന് തീകൊളുത്താൻ ഒരു വഴിയുമില്ല! അതുകൊണ്ട് അടിഭാഗത്ത് പ്രൈമർ എന്നൊരു ചെറിയ ക്യാപ്പ് വെച്ചിട്ടുണ്ട്. പിൻ വന്ന് പ്രൈമറിൽ ഇടിക്കുമ്പോൾ ഉണ്ടാകുന്ന സ്പാർക്ക്, ഉള്ളിലെ ഗൺപൗഡറിനെ കത്തിക്കുന്നു."),
    ("M05", "നിമിഷങ്ങൾക്കുള്ളിൽ ഉള്ളിലെ പ്രഷർ കുതിച്ചുയരും! ഏകദേശം മുപ്പത്തിനാലായിരം പി.എസ്.ഐ മർദ്ദം; അത് ബുള്ളറ്റിനെ ബാരലിലൂടെ മുന്നോട്ട് ശക്തിയായി തള്ളിവിടും."),
    ("M06", "ഒരു ഫുട്ബോൾ കറക്കി എറിയുന്നത് പോലെ കറങ്ങിയാലേ ലക്ഷ്യം തെറ്റാതിരിക്കൂ! ബാരലിനുള്ളിലെ 'റൈഫ്ലിങ്' എന്ന ചുഴി വരകൾ ബുള്ളറ്റിന് തൊണ്ണൂറായിരം ആർ.പി.എം കറക്കം കൊടുക്കുന്നു."),
    ("M07", "ഏറ്റവും അത്ഭുതം എന്താണെന്നോ? ഒരു മില്ലിസെക്കൻഡിൽ താഴെ സമയത്തിനുള്ളിൽ ബുള്ളറ്റ് ബാരൽ കടന്നു പുറത്തെത്തിയിരിക്കും!"),
    ("M08", "അതേസമയം, വാതകം പുറകോട്ടും തള്ളുന്നുണ്ട്! പിന്നെ എന്തുകൊണ്ട് ഈ കേസിങ് പിന്നിലേക്ക് തെറിച്ചു പോകുന്നില്ല? ആ വൻ പ്രഷറിൽ നേർത്ത ബ്രാസ് ചുവർ ഒരല്പം വികസിച്ച് ബാരലിനോട് ഒട്ടിച്ചേർന്ന് അടയും!"),
    ("M09", "ഒരു കുപ്പി അടയ്ക്കുന്ന കോർക്ക് പോലെ! ബുള്ളറ്റ് പുറത്തുപോയി പ്രഷർ കുറയുന്നതോടെ, ബ്രാസ് വീണ്ടും ചുരുങ്ങി അനായാസം പുറത്തേക്ക് ഊർന്നു വരും."),
    ("M10", "ശരി, തോക്കിനുള്ളിൽ വെച്ചാൽ ആരാണ് ഇതിനെ പുറത്തെടുക്കുന്നത്? വെടി പൊട്ടുമ്പോൾ ഉണ്ടാകുന്ന അതേ തള്ളലിൽ, തോക്കിന്റെ സ്ലൈഡും ബാരലും ഒരുമിച്ച് പിന്നോട്ട് നീങ്ങും."),
    ("M11", "അല്പം പിന്നോട്ട് എത്തുമ്പോൾ ബാരലിന്റെ പിൻഭാഗം താഴേക്ക് ഇറങ്ങി ലോക്ക് അഴിയും! പക്ഷേ സ്ലൈഡ് വീണ്ടും പിന്നിലേക്ക് തന്നെ പോകും."),
    ("M12", "സ്ലൈഡിന്റെ കൊളുത്തായ എക്സ്ട്രാക്ടർ കാലി കേസിങ്ങിനെ വലിച്ചെടുക്കും; താഴെയുള്ള ഇജക്ടർ അതിനെ പുറത്തേക്ക് തെറിപ്പിക്കുകയും ചെയ്യും!"),
    ("M13", "ഒടുവിൽ അടിയിലുള്ള റീകോയിൽ സ്പ്രിങ് സ്ലൈഡിനെ മുന്നോട്ട് തള്ളുമ്പോൾ, മാഗസിനിൽ നിന്ന് അടുത്ത കാർട്രിഡ്ജ് നേരെ ചേംബറിലേക്ക് കയറും; വീണ്ടും ആദ്യം മുതൽ!"),
]


def synth_part(client, text: str, out_wav: Path, style: str, voice: str = "Puck"):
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
                        "style": style,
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

    parts = [
        (
            "vo_part1.wav",
            BEATS[:4],
            "crisp, curious, punchy Malayalam mechanical engineering YouTube Shorts narrator, friendly confident pacing, clean studio articulation, distinct short pause at each ellipses separator",
        ),
        (
            "vo_part2.wav",
            BEATS[4:9],
            "energetic, gripping Malayalam science explainer narrator, rising intensity on big numbers like 34,000 PSI and 90,000 RPM, expressive surprise on one millisecond beat, distinct short pause at each ellipses separator",
        ),
        (
            "vo_part3.wav",
            BEATS[9:],
            "fast-paced, sharp mechanical action Malayalam explainer narrator, crisp cadence stepping cleanly through slide, extractor, ejector, and recoil spring, ending smoothly to loop back to the start, distinct short pause at each ellipses separator",
        ),
    ]

    for fname, grp, style in parts:
        ids = f"{grp[0][0]}..{grp[-1][0]}"
        print(f"Synthesizing {fname} ({ids}) via gemini-3.8-flash-tts...")
        out_wav = out_dir / fname
        synth_part(client, " ... ... ".join(b[1] for b in grp), out_wav, style=style)
        print(f"  saved {out_wav} ({out_wav.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
