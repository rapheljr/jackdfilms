---
name: short-factory
description: End-to-end 6-stage workflow for creating 9:16 (1080x1920) vertical explainer, cartoon, or motion-graphics Shorts from a topic or reference URL using watch, rea-video, shot-director, Three.js, Lemo-Opuscar, pixelfx, video-shotcraft, librosa-beatsync, Gemini TTS, Playwright, and FFmpeg. Trigger whenever asked to clone a video style, make a new Short/Reel/animation from scratch, or run the full production pipeline.
---

# Short Factory — End-to-End 9:16 Production Pipeline

Follow these 6 stages in order when building any new Short in this workspace. Pick the rendering engine that matches the target visual grammar rather than forcing one tool on every style.

## Stage 1 — Style Deconstruction (Skip if reusing an existing `*_STYLE_SPEC.md`)
1. Run `watch` to download/inspect 3–5 reference videos into `/references/<style>/` (gitignored).
2. Run `rea-video` frame-by-frame to capture shot pacing, aspect ratio, palette, lighting, typography, subtitle cadence, and sound design.
3. Save `<STYLE>_STYLE_SPEC.md` at the repo root before writing animation code.

## Stage 2 — Treatment & Shot Planning
Route by engine fit:
- **3D Explainers / Stylized Characters** (`Zack D. Films`, `Rick's Clips`): load `shot-director` + relevant `threejs-*` skills; write `<demo>/SHOT_LIST.md` with exact beat-by-beat timings (`0.00s` -> duration).
- **2D Typography / Craft / Documentary Styles** (`Swiss Motion`, `Paper-cut Lightbox`, `Ink Wash`, etc.): load `lemo-opuscar`; write `<demo>/TREATMENT.md` first (3 candidate structures, shot list, cue map, sound table) **before** inspecting upstream `DEMO.md`.
- **Remotion Product Promos**: load `video-shotcraft` and pick shot recipe cards.
- **Pixel VFX**: load `pixelfx` (`node tools/list.mjs <tag>`) to pick or remix procedural sprites.

## Stage 3 — Audio-First Pipeline (Single Source of Truth)
1. **Music Stem / Bed:** Synthesize or load the background score first (`48 kHz` stereo).
2. **Librosa Beat-Sync (`librosa-beatsync`):** Run `.agents/skills/librosa-beatsync/scripts/analyze_beats.py <music.wav> --out src/beats.json` so shot cuts, camera punches, and Foley snap directly to real detected beat/onset timestamps (`tempo_bpm`, `beats`, `energy_curve`).
3. **Single-Shot Gemini TTS:** Generate narration in **one single API request** (avoids free-tier 429 limits) using `gemini-3.8-flash-lite-tts` via `client.interactions.create` with `http_options={"api_version": "v1beta"}`, then split/place phrases cleanly against beat slots (`librosa.effects.split`). Never print or log `.env` secrets.
4. **Foley + Two-Pass Mastering:** Layer procedural dry Foley locked to `beats`/`EV`, duck music ~9–10 dB under voice, limit peaks, and normalize to **-14 LUFS** (`<= -1.0 dBTP`). Export `subtitles_en.srt` via Lemo `core/render/srt.py` when burned subtitles are used.
5. **Listen:** Always verify the mixed `.wav` directly before rendering video.

## Stage 4 — Deterministic Visual Implementation
- Expose pure deterministic time stepping (`window.render(t)` or `window.__<app>.setTime(t)`), zero `Math.random()` without a seed, zero `Date.now()`.
- Drive cuts, reveals, waveforms, and beat counters directly from `src/beats.json` / `src/cue_map.json`.
- For Three.js WebGL scenes: check GPU shadow acne (`shadow.bias` / `normalBias`), MSAA postprocessing (`HalfFloatType`), and aspect-safe camera framing (`1080×1920`).

## Stage 5 — Visual & Automated Verification
- **Lemo-Opuscar scenes:** run `node core/render/readcheck.mjs <demo> --size 1080x1920` and `node core/render/still.mjs <demo> ...` + `sheet.py`, then inspect `contact_sheet.jpg`.
- **Three.js / Vite scenes:** run `npm run build`, serve with `webapp-testing/scripts/with_server.py`, run `verify_scene.py` (`0` console errors, `0` page errors, `0` failed requests), and inspect keyframe PNGs.
- Fix framing, overlap, or reading-time issues before full video encode.

## Stage 6 — Final Render & Audit
1. Capture every frame deterministically (`30 fps`, `1080×1920`) and mux with mastered audio (`libx264` + `aac` or Lemo `core/render/mux.sh`).
2. Verify final MP4 with:
   - `ffprobe` (exact width, height, fps, frame count, duration, codecs)
   - `ffmpeg -af "ebur128=peak=true"` (confirm `~ -14 LUFS`, `<= -1.0 dBFS` peak)
   - `ffmpeg -vf blackdetect=d=0.1:pix_th=0.10` (`0` blank frames)
   - Watch/listen to the final MP4 end-to-end before delivering.
