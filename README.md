# AI-Native Short-Form Video Production Lab

Code-first `9:16` (`1080×1920`) vertical video & explainer prototypes combining Three.js WebGL, 2D Canvas/Typography (`lemo-opuscar`), procedural Foley, single-shot Gemini TTS, `librosa` beat-syncing, and deterministic Playwright/FFmpeg rendering.

---

## Included Style Specs & Demos

| Project / Spec | Style | Stack | Duration |
|---|---|---|---|
| [sawstop-demo/](sawstop-demo/README.md) | 3D Explainer (`Zack D. Films` grammar) | Three.js + Postprocessing + Gemini `Charon` TTS + procedural Foley + Playwright | `14.00s` (`1080×1920 @ 30fps`) |
| [ricksclips-demo/](ricksclips-demo/README.md) | Comic Stickman × 3D Stage (`Rick's Clips` grammar) | Three.js 3D Galley + Canvas Stickman Expressions + Gemini `Puck` TTS + Playwright | `15.00s` (`1080×1920 @ 30fps`) |
| [swiss-24fps-demo/](swiss-24fps-demo/TREATMENT.md) | Swiss Motion Graphics (`Lemo-Opuscar` + Beat-Sync) | HTML5 Canvas + `librosa` beat extraction + Gemini `Kore` TTS + Lemo `mux.sh` | `24.00s` (`1080×1920 @ 30fps`) |

Style analyses & templates:
- [ZACK_D_FILMS_STYLE_SPEC.md](ZACK_D_FILMS_STYLE_SPEC.md) · [ZACK_D_FILMS_REAS_TEMPLATE.md](ZACK_D_FILMS_REAS_TEMPLATE.md) · [REAS_PROMPT.md](REAS_PROMPT.md)
- [RICKS_CLIPS_STYLE_SPEC.md](RICKS_CLIPS_STYLE_SPEC.md)

Bundled Workspace Skill:
- [.agents/skills/librosa-beatsync/](.agents/skills/librosa-beatsync/SKILL.md) — Tempo, beat, onset, and 20 Hz RMS envelope extraction via `librosa`.

---

## Quick Start

### Prerequisites
- **Node.js 20+**
- **ffmpeg 7+** (required for two-pass `-14 LUFS` `loudnorm`)
- **Python 3.11+** or [`uv`](https://docs.astral.sh/uv/)
- **Gemini API key** (free-tier works for `gemini-3.8-flash-lite-tts` single-shot TTS)

### 1. Bootstrap Environment & Motion Stack
```bash
chmod +x setup.sh
./setup.sh            # creates .venv, installs npm deps, & installs lemo-opuscar / pixelfx / video-shotcraft / librosa skills
# Or skip installing external global agent skills:
./setup.sh --no-skills
```

### 2. Add API Key
Copy `.env.example` to `.env` and add your key:
```bash
cp .env.example .env
```

### 3. Rebuild Any Demo
- **Swiss Motion × Librosa (`swiss-24fps-demo`):**
  ```bash
  ./swiss-24fps-demo/build.sh
  ```
- **Three.js Zack D. Films Demo (`sawstop-demo`):** See [sawstop-demo/README.md](sawstop-demo/README.md).
- **Three.js Rick's Clips Demo (`ricksclips-demo`):** See [ricksclips-demo/README.md](ricksclips-demo/README.md).
