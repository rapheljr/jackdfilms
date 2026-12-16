# AI-Native Short-Form Video Production Lab

Code-first `9:16` (`1080×1920`) vertical video & explainer prototypes combining Three.js WebGL, 2D Canvas/Typography (`lemo-opuscar`), procedural Foley, single-shot Gemini TTS, `librosa` beat-syncing, and deterministic Playwright/FFmpeg rendering.

---

## Included Style Specs & Demos

| Project / Spec | Style | Stack | Duration |
|---|---|---|---|
| [sawstop-demo/](sawstop-demo/README.md) | 3D Explainer (`Zack D. Films` grammar) | Three.js + Postprocessing + Gemini `Charon` TTS + procedural Foley + Playwright | `14.00s` (`1080×1920 @ 30fps`) |
| [ricksclips-demo/](ricksclips-demo/README.md) | Comic Stickman × 3D Stage (`Rick's Clips` grammar) | Three.js 3D Galley + Canvas Stickman Expressions + Gemini `Puck` TTS + Playwright | `15.00s` (`1080×1920 @ 30fps`) |
| [swiss-24fps-demo/](swiss-24fps-demo/TREATMENT.md) | Swiss Motion Graphics (`Lemo-Opuscar` + Beat-Sync) | HTML5 Canvas + `librosa` beat extraction + Gemini `Kore` TTS + Lemo `mux.sh` | `24.00s` (`1080×1920 @ 30fps`) |
| [brand-xray-demo/](brand-xray-demo/README.md) | **Acrylic X-Ray Machine** (Signature Brand Style) | Three.js `MeshPhysicalMaterial` + Exploded Cutaway + `librosa` + Dual EN/ML TTS | `28.00s` (`1080×1920 @ 30fps`) |
| [gerrymandering-pip-demo/](gerrymandering-pip-demo/TREATMENT.md) | **Blob Simulation (`pip-simulation`)** | Three.js `MeshPhysicalMaterial` flocked Pips + printed board decals + `librosa` + `Charon` TTS | `28.00s` (`1080×1920 @ 24fps`) |
| `kerala-grid-reel/` | **Kerala 3D Explainer** (`DgsT7D6AD7t` remake) | Three.js NPR + `RoomEnvironment` IBL + `gemini-3.8-flash-tts` + `librosa` + Metal Playwright | `104.00s` (`1080×1920 @ 24fps`) |
| `kerala-drone-reel/` | **Kerala 3D Explainer** (`Dg5AtVxAak9` remake) | Three.js NPR + `RoomEnvironment` IBL + `gemini-3.8-flash-tts` + `librosa` + Metal Playwright | `104.00s` (`1080×1920 @ 24fps`) |

Style analyses & templates:
- [BRAND_XRAY_STYLE_SPEC.md](BRAND_XRAY_STYLE_SPEC.md) *(Signature Brand Bible)*
- [ZACK_D_FILMS_STYLE_SPEC.md](ZACK_D_FILMS_STYLE_SPEC.md) · [ZACK_D_FILMS_REAS_TEMPLATE.md](ZACK_D_FILMS_REAS_TEMPLATE.md) · [REAS_PROMPT.md](REAS_PROMPT.md)
- [RICKS_CLIPS_STYLE_SPEC.md](RICKS_CLIPS_STYLE_SPEC.md)

Bundled Workspace Skills (auto-discovered in `.agents/skills/`):
- [.agents/skills/kerala-3d-explainer/](.agents/skills/kerala-3d-explainer/SKILL.md) — Shot-for-shot Kerala 3D NPR Three.js Reel remake pipeline (`gemini-3.8-flash-tts` + `RoomEnvironment` lookdev + parity QA).
- [.agents/skills/brand-xray-style/](.agents/skills/brand-xray-style/SKILL.md) — Signature **Acrylic X-Ray Machine** hardware-diorama brand template.
- [.agents/skills/short-factory/](.agents/skills/short-factory/SKILL.md) — Complete 6-stage Idea/Reference → Final `9:16` MP4 production workflow ([WORKFLOW.md](WORKFLOW.md)).
- [.agents/skills/librosa-beatsync/](.agents/skills/librosa-beatsync/SKILL.md) — Tempo, beat, onset, and 20 Hz RMS envelope extraction via `librosa`.
- [.agents/skills/shot-director/](.agents/skills/shot-director/SKILL.md) — Camera moves, shot lists, and Nolan-style directing grammar (MIT).

Full 23-Skill Stack Installed by `./setup.sh` (validated by [CI](.github/workflows/ci.yml)):
- `brand-xray-style`, `short-factory`, `shot-director`, `librosa-beatsync` (workspace-bundled)
- `lemo-opuscar` (`lemomo-ai/lemo-opuscar`) — 99 film & typography styles in code + core render/mux toolchain
- `pixelfx` (`patch-gg/pixelfx`) — 244 procedural pixel-art VFX
- `video-shotcraft` (`Vincentwei1021/video-shotcraft`) — 124 Remotion product-promo shot cards
- `threejs-*` (13 skills from `CloudAI-X/threejs-skills`)
- `watch` (`bradautomates/claude-video`) & `rea-video` (`JuneYaooo/rea-video`) — reference video ingestion & breakdown
- `webapp-testing` (`anthropics/skills`) — Playwright headless verification & server runner

---

## Quick Start

### Prerequisites
- **Node.js 20+**, **git**, **ffmpeg 7+** (required for two-pass `-14 LUFS` `loudnorm`)
- **Python 3.11+** or [`uv`](https://docs.astral.sh/uv/)
- **yt-dlp** *(optional, only needed if downloading YouTube/IG URLs via `watch`)*
- **Gemini API key** (free-tier works for `gemini-3.8-flash-lite-tts` single-shot TTS)

### 1. Bootstrap Environment & All 22 Skills
```bash
chmod +x setup.sh
./setup.sh            # creates .venv, installs npm deps, & installs all 22 skills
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
