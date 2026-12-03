# End-to-End Video Production Workflow

This repository produces `9:16` (`1080×1920`, `30 fps`) vertical Shorts purely in code using an **audio-first, deterministic frame-capture** pipeline.

The same workflow is encoded as an auto-discovered workspace skill at [.agents/skills/short-factory/SKILL.md](.agents/skills/short-factory/SKILL.md).

---

## Which Engine to Pick

| Visual Target | Primary Skills | Reference Demo |
|---|---|---|
| **3D Science / Mechanical Explainers** | `shot-director` + `threejs-*` + `webapp-testing` | [sawstop-demo/](sawstop-demo/README.md) |
| **2D Stickman / Cartoon on 3D Stage** | `shot-director` + `threejs-*` + `webapp-testing` | [ricksclips-demo/](ricksclips-demo/README.md) |
| **Typography / Paper-Cut / Ink / Documentary (99 Styles)** | `lemo-opuscar` + `librosa-beatsync` | [swiss-24fps-demo/](swiss-24fps-demo/TREATMENT.md) |
| **Pixel-Art VFX / Game Sprites** | `pixelfx` (`~/pixelfx/tools/render.mjs`) + `librosa-beatsync` | — |
| **Product / SaaS Motion-Graphics Promos** | `video-shotcraft` (Remotion shot cards) + `librosa-beatsync` | — |

---

## The 6-Stage Pipeline

### 1. Study a Reference Style *(optional for new styles)*
- Use `watch` to pull reference clips into `/references/` (gitignored).
- Use `rea-video` + [ZACK_D_FILMS_REAS_TEMPLATE.md](ZACK_D_FILMS_REAS_TEMPLATE.md) to extract camera grammar, colour palette, typography, subtitle cadence, and sound cues into `<STYLE>_STYLE_SPEC.md`.

### 2. Plan Before Writing Code
- Write [SHOT_LIST.md](ricksclips-demo/SHOT_LIST.md) (for Three.js) or [TREATMENT.md](swiss-24fps-demo/TREATMENT.md) (for Lemo-Opuscar) with second-by-second timings and camera moves before authoring scene code.

### 3. Generate Audio & Lock Beats (`librosa`)
1. Synthesize or load the music stem (`48 kHz`).
2. Extract real beat & onset timestamps via [.agents/skills/librosa-beatsync/scripts/analyze_beats.py](.agents/skills/librosa-beatsync/scripts/analyze_beats.py) into JSON (`cue_map.json` / `beats.json`).
3. Generate **single-shot** narration using `gemini-3.8-flash-lite-tts` (`v1beta` `interactions.create`) and place phrases onto beat slots via `librosa.effects.split`.
4. Mix procedural dry Foley + ducked music (`~ -9.5 dB` under speech) and master to **-14 LUFS**.

### 4. Build Deterministic Visuals
- Every visual function is pure in time `t` (`window.render(t)` or `window.__app.setTime(t)`), snapping cuts, reveals, and shader/canvas pulses directly to `cue_map.json` / `beats.json`.

### 5. Pre-Render Keyframe QA
- **Three.js demos:** `npm run build` → `verify_scene.py` (`0` console/page/network errors) → inspect beat screenshots.
- **Lemo-Opuscar demos:** `node core/render/readcheck.mjs ... --size 1080x1920` + `still.mjs` + `sheet.py` → inspect `contact_sheet.jpg`.

### 6. Full Encode & Media Verification
- Capture all frames headless (`30 fps`, `1080×1920`) and mux with FFmpeg / `core/render/mux.sh`.
- Verify final MP4 with `ffprobe`, `ffmpeg -af ebur128=peak=true`, `blackdetect`, and end-to-end playback review.
