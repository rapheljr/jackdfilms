#!/usr/bin/env python3
"""Cross-platform Gemini 3.8 Flash TTS helper loading channel_voice.json (single + multi-speaker)."""

from __future__ import annotations

import base64
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VOICE_PROFILE = ROOT / ".agents" / "skills" / "kerala-3d-explainer" / "channel_voice.json"


def load_env_key(episode_dir: Path | None = None) -> str:
    if os.environ.get("GEMINI_API_KEY"):
        return os.environ["GEMINI_API_KEY"]
    candidates = [
        ROOT / ".env",
        Path.home() / ".config" / "watch" / ".env",
        Path.home() / ".env",
    ]
    if episode_dir:
        candidates.insert(0, episode_dir / ".env")
    for p in candidates:
        if p.is_file():
            for line in p.read_text(encoding="utf-8").splitlines():
                line = line.strip()
                if line.startswith("GEMINI_API_KEY="):
                    val = line.split("=", 1)[1].strip().strip('"').strip("'")
                    if val:
                        return val
    raise RuntimeError("Missing GEMINI_API_KEY in environment or .env")


def resolve_voice(role: str = "male", explicit_voice: str | None = None) -> str:
    if explicit_voice:
        return explicit_voice
    if role.startswith("voice_"):
        return role
    if VOICE_PROFILE.is_file():
        data = json.loads(VOICE_PROFILE.read_text(encoding="utf-8"))
        if role in data.get("voices", {}):
            return data["voices"][role]["voice_id"]
        if data.get("voice_id"):
            return data["voice_id"]
    return "Puck"


def synthesize_tts_parts(
    parts: list[tuple[str, list[tuple[str, str]], str]],
    out_dir: Path,
    role: str = "male",
    voice: str | None = None,
    episode_dir: Path | None = None,
) -> list[Path]:
    """Synthesize single-speaker narration parts using gemini-3.8-flash-tts."""
    from google import genai
    from google.genai import types

    api_key = load_env_key(episode_dir)
    chosen_voice = resolve_voice(role=role, explicit_voice=voice)
    client = genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(api_version="v1beta", timeout=90_000),
    )

    out_dir.mkdir(parents=True, exist_ok=True)
    saved: list[Path] = []
    for fname, beats, style in parts:
        out_wav = out_dir / fname
        text = " ... ... ".join(b[1] for b in beats)
        ids = f"{beats[0][0]}..{beats[-1][0]}"
        print(f"Synthesizing {fname} ({ids}) via gemini-3.8-flash-tts [voice={chosen_voice}]...")
        interaction = client.interactions.create(
            model="gemini-3.8-flash-tts",
            input=[{
                "type": "user_input",
                "content": [{
                    "type": "text",
                    "text": text,
                    "annotations": [{"type": "speech_metadata", "style": style}],
                }],
            }],
            response_format={"type": "audio"},
            generation_config={"speech_config": [{"voice": chosen_voice}]},
        )
        out_wav.write_bytes(base64.b64decode(interaction.output_audio.data))
        print(f"  saved {out_wav} ({out_wav.stat().st_size} bytes)")
        saved.append(out_wav)
    return saved


def synthesize_dialogue(
    fname: str,
    turns: list[tuple[str, str, str]],
    speakers: dict[str, str],
    out_dir: Path,
    episode_dir: Path | None = None,
) -> Path:
    """
    Synthesize multi-speaker Malayalam conversation via gemini-3.8-flash-tts.
    turns: list of (speaker_name, text, style)
    speakers: mapping of speaker_name -> 'male' | 'female' | preset_name | custom voice_id
    """
    from google import genai
    from google.genai import types

    api_key = load_env_key(episode_dir)
    client = genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(api_version="v1beta", timeout=90_000),
    )
    out_dir.mkdir(parents=True, exist_ok=True)
    out_wav = out_dir / fname

    speech_cfg = [
        {"speaker": spk, "voice": resolve_voice(role_or_id)}
        for spk, role_or_id in speakers.items()
    ]
    content_turns = [
        {
            "type": "text",
            "text": text,
            "annotations": [{"type": "speech_metadata", "speaker": spk, "style": style}],
        }
        for spk, text, style in turns
    ]

    print(f"Synthesizing dialogue {fname} ({len(turns)} turns, {list(speakers.keys())})...")
    interaction = client.interactions.create(
        model="gemini-3.8-flash-tts",
        input=[{"type": "user_input", "content": content_turns}],
        response_format={"type": "audio"},
        generation_config={"speech_config": speech_cfg},
    )
    out_wav.write_bytes(base64.b64decode(interaction.output_audio.data))
    print(f"  saved {out_wav} ({out_wav.stat().st_size} bytes)")
    return out_wav
