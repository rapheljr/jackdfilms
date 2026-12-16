#!/usr/bin/env python3
"""Design and audition signature custom Kerala Malayalam channel voices (male/female) via Gemini 3.8 TTS Voice Design."""

from __future__ import annotations

import argparse
import base64
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
PROFILE_PATH = Path(__file__).resolve().parent.parent / "channel_voice.json"

PRESETS = {
    "male": {
        "display_name": "JackdFilms Kerala Host v1",
        "prompt": (
            "An expressive, friendly late-20s Kerala male storyteller and science explainer with a warm, "
            "grounded baritone timbre and crisp close-mic podcast studio presence. Speaks natural conversational "
            "Malayalam with authentic Kerala rhythm and smooth pronunciation of everyday English technical words "
            "like bullet, cartridge, transformer, and 34,000 PSI. Curious, engaging, punchy pacing without sounding "
            "robotic or overly theatrical."
        ),
    },
    "female": {
        "display_name": "JackdFilms Kerala Female Host v1",
        "prompt": (
            "An expressive, warm, bright late-20s Kerala female storyteller and science explainer with an engaging, "
            "melodic voice and crisp close-mic podcast studio presence. Speaks natural conversational Malayalam with "
            "authentic Kerala rhythm and smooth, clear pronunciation of everyday English technical terms like "
            "bullet, cartridge, transformer, and 34,000 PSI. Confident, curious, punchy pacing without sounding "
            "robotic or overly dramatic."
        ),
    },
}


def load_env_key() -> str | None:
    if os.environ.get("GEMINI_API_KEY"):
        return os.environ["GEMINI_API_KEY"]
    for p in (ROOT / ".env", Path.home() / ".config/watch/.env", Path.home() / ".env"):
        if p.is_file():
            for line in p.read_text(encoding="utf-8").splitlines():
                line = line.strip()
                if line.startswith("GEMINI_API_KEY="):
                    val = line.split("=", 1)[1].strip().strip('"').strip("'")
                    if val:
                        return val
    return None


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--role", choices=("male", "female"), default="female")
    ap.add_argument("--name", default=None)
    ap.add_argument("--prompt", default=None)
    args = ap.parse_args()

    api_key = load_env_key()
    if not api_key:
        raise RuntimeError("Missing GEMINI_API_KEY")

    from google import genai
    from google.genai import types

    client = genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(api_version="v1beta", timeout=90_000),
    )

    spec = PRESETS[args.role]
    display_name = args.name or spec["display_name"]
    voice_prompt = args.prompt or spec["prompt"]

    created = client.voices.create(
        store=True,
        voice={
            "model": "gemini-3.8-flash-tts",
            "type": "prompted",
            "display_name": display_name,
            "language_code": "ml-IN",
            "prompted": {"input": voice_prompt},
        },
    )

    voice_id = created.id
    print(f"Created custom {args.role} voice ID: {voice_id} ({display_name})")

    out_dir = ROOT / "out" / "voice_design"
    out_dir.mkdir(parents=True, exist_ok=True)

    if getattr(created, "sample_audio", None) and getattr(created.sample_audio, "data", None):
        sample_path = out_dir / f"{args.role}_audition_default.wav"
        sample_path.write_bytes(base64.b64decode(created.sample_audio.data))
        print(f"Saved API sample audio: {sample_path}")

    test_line = (
        "ഇത് വെറുമൊരു ബുള്ളറ്റ് അല്ല! ഇതിന്റെ മുന്നിലെ ചെറിയ അറ്റം മാത്രമാണ് ബുള്ളറ്റ്; "
        "നിമിഷങ്ങൾക്കുള്ളിൽ ഇതിനുള്ളിലെ പ്രഷർ മുപ്പത്തിനാലായിരം PSI ആയി കുതിച്ചുയരും!"
    )
    interaction = client.interactions.create(
        model="gemini-3.8-flash-tts",
        input=[{
            "type": "user_input",
            "content": [{
                "type": "text",
                "text": test_line,
                "annotations": [{
                    "type": "speech_metadata",
                    "style": "crisp, curious, energetic Kerala Malayalam explainer YouTube Shorts host",
                }],
            }],
        }],
        response_format={"type": "audio"},
        generation_config={"speech_config": [{"voice": voice_id}]},
    )

    ml_test_path = out_dir / f"{args.role}_test_malayalam.wav"
    ml_test_path.write_bytes(base64.b64decode(interaction.output_audio.data))
    print(f"Saved Malayalam audition clip: {ml_test_path} ({ml_test_path.stat().st_size} bytes)")

    # Preserve both male & female personas in channel_voice.json
    data: dict = {"default": "male", "voice_id": "voice_pqei1g66ct95", "voices": {}}
    if PROFILE_PATH.is_file():
        old = json.loads(PROFILE_PATH.read_text(encoding="utf-8"))
        if "voices" in old:
            data = old
        elif "voice_id" in old:
            data["voice_id"] = old["voice_id"]
            data["voices"]["male"] = old

    data.setdefault("voices", {})[args.role] = {
        "display_name": display_name,
        "voice_id": voice_id,
        "language_code": "ml-IN",
        "prompt": voice_prompt,
    }
    PROFILE_PATH.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Updated voice profile: {PROFILE_PATH}")


if __name__ == "__main__":
    main()
