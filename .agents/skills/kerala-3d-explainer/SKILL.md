---
name: kerala-3d-explainer
description: >-
  Create 9:16 3D Three.js Shorts in authentic Kerala Malayalam (`gemini-3.8-flash-tts`) — either shot-for-shot from a reference video URL OR from scratch for any topic/talking-head clip, choosing among Cutaway NPR, Outdoor Toon Story, Documentary Evidence Wall, One-Take Kerala Room, Realistic PBR Cutaway, and Talking-Head Canvas Motion modes. Trigger whenever given a video URL to recreate or asked to build an original Kerala Malayalam 3D/motion explainer Short.
---

# Kerala 3D Explainer — Reference URL & Original Topic Pipeline

Create **shot-for-shot reference remakes OR original topic Shorts** in Three.js (`1080×1920`), matching pro lighting, shading richness, dynamic camera choreography (`max_static_hold <= 2.5s`), HUD/title stamps, SFX, and loop continuity with authentic Kerala Malayalam narration (`channel_voice.json`) and props.

Read the supporting guides alongside this workflow:
- [malayalam-localization.md](./references/malayalam-localization.md) — Cultural prop substitution (no Western holdovers), conversational Kerala Malayalam vocabulary, `gemini-3.8-flash-tts` (`channel_voice.json`), `lyria-4` / `lemo-opuscar` SFX audio mix, fonts, `.compact` stamps, top badges, counters, and HUD gauges.
- [threejs-npr-lookdev.md](./references/threejs-npr-lookdev.md) — Three.js NPR lookdev (`MeshStandardMaterial`, `RoomEnvironment` IBL, vertex-normal outlines, **`threejs-shaders`** / `shared/shaders.js` water & fire passes, **`gemini-nano-banana-3`** transparent cutouts/textures, **`pixelfx`** sprites, 9:16 horizontal FOV framing math, high-craft hardware/PCBs/cutaways, and Kerala architecture/props).
- [visual-modes.md](./references/visual-modes.md) — Modular scene presets in `shared/modes.js` (`studio`, `outdoor`, `documentary` evidence wall, `One-Take Kerala Room`, `pbr` physical glass/metal cutaway, `canvas` UI cards + `makeTalkingHeadPiP`).

---

## Stage 0 — Research, Fact-Verification & Original Blueprint (Required First Step)

**Track B (Original Researched Topic) is the default for publishing; any reference URL (Track A) is studied strictly for visual lookdev and pacing — never 1:1 script or gag cloning.**

### Mandatory Fact-Verification & "Original +1" Gate (Zero Single-Video Reliance)
1. **Verify Factual Claims Across `2+` Primary Sources (`SOURCES.md`):** Before writing narration (`audio.py`) or rendering numbers (`STAMPS`) on any factual, historical, scientific, financial, or news topic, verify dates, stats, and causal claims via `search_web` (manuals, standards, historical archives, peer-reviewed papers, official government/agency reports) and log them in `episodes/<slug>/SOURCES.md`. Drop or qualify any claim lacking independent confirmation. *(For pure fiction, comedy skits, folklore retellings, or opinion/commentary with no empirical claims, mark `N/A — Creative / Opinion` in `SOURCES.md`.)*
2. **"Original +1" Value-Add Rule:** Every episode must contribute original depth beyond any inspiration clip: at least **one deeper "why/how" layer** (underlying cause, trade-off, historical nuance, human angle, or practical insight) **plus one authentic Indian/Kerala resonance** — with a **fresh shot list** and `JackdFilms` branding (`brand.json`).

### Track A — Reference URL Study (Lookdev & Pacing Benchmark Only)
1. **Inspect Lookdev & Pacing:** Run `watch` (or `yt-dlp`) and [extract_ref.py](./scripts/extract_ref.py) (`python .agents/skills/kerala-3d-explainer/scripts/extract_ref.py <ref.mp4> scratch/ref_frames`, plus `--burst <start> <dur> --burst-fps 6`) to study lighting contrast, silhouette craft, camera cut cadence, and SFX pacing — **do not translate the reference script or clone its exact jokes/shot sequence verbatim** unless the user explicitly instructs a private technical parity study.
2. **Write Fresh Blueprint & Mode-Matched Detail Inventory:** Design your original shots in `visual-modes.md` style, listing the concrete secondary details suited to that mode before writing audio or code (`studio`: cutaway pins/springs/bubbles; `pbr`: surface grain/glass/contact shadows; `outdoor`: signage/foliage/vehicles; `documentary`: evidence cards/dates/red yarn; `canvas`: typography/charts/PiP cards).

### Track B — Original Topic / Talking-Head Canvas Blueprint (Default)
1. **Pick Visual Mode from [visual-modes.md](./references/visual-modes.md):** Match format to any topic (`pbr` for flagship hardware/objects, `documentary` for history/mysteries/true crime, `outdoor` for real-world stories/places/folklore, `studio` for inside-machine or anatomy cutaways, `One-Take Kerala Room` for household/culture/everyday explainers, `canvas` + optional `shared/prep_pip.py` `makeTalkingHeadPiP` for finance, data stories, news, comedy, or presenter-led commentary).
2. **Structure Viral Retention Beats (`30–65s`):** Map **Hook** (surprising claim, conflict, or gag in `0–3s`) -> **Setup** -> **2–3 Escalation Beats** (camera shifts every `~2.0–2.5s`) -> **Original +1 Payoff** -> **Loop Callback** back into `0.00s`.
3. **Write Shot-by-Shot Detail Inventory:** Before running Stage 2 audio or Stage 3 code, write the explicit mode-appropriate prop, card, shader, and VFX checklist for every planned shot (hero geometry/textures, scatter/accents, dual-layer instanced particles if needed, `water`/`fire` shaders, lip-sync triggers via `vo_amp`).

## Stage 1 — Original Kerala Malayalam Adaptation & Setting Localization

1. **Brand Signature (`brand.json`) & Original Framing:** Load consistent `JackdFilms` identity from `brand.json` (`badgeText`, `badgeBg`, `badgeBorder`, recurring `makeCharacterCard` host or style accents) alongside `channel_voice.json` voices, overriding `sceneConfig.badgeText` per topic when helpful.
2. **Natural Setting & Cultural Prop Audit (Zero Forced Holdovers):** Avoid Western suburban stereotypes and localize settings authentically to the story — **without forcing traditional courtyard props** (`മതിൽ`, `തുളസിത്തറ`, `ചാരുക്കസേര`) onto scenes where an office, studio desk, street, railway platform, courtroom, or clean `canvas` backdrop fits better. See [malayalam-localization.md](./references/malayalam-localization.md).
3. **Write Natural Spoken Kerala Malayalam (`BEATS`):** Phrase points in natural spoken Kerala Malayalam matching the episode's domain (`SOURCES.md` verified), keeping everyday English/local loanwords natural to that field (tech, finance, history, medicine, cinema, sports, daily life) over stiff literal translations.

## Shared Monorepo Layout (No Boilerplate Duplication)

Create every new episode inside **`episodes/<slug>/`** containing ONLY the episode's unique files (`audio.py`, `src/world.js`, `src/timeline.js`, plus optional episode shaders/textures). **Never copy `package.json`, `node_modules`, fonts, `index.html`, `render_video.mjs`, or `verify_scene.mjs` per episode** — reuse the cross-platform root toolkit:
- `shared/tts.py` & `shared/audio_mix.py` — Gemini 3.8 TTS (`channel_voice.json`, Windows/Mac safe, zero `SIGALRM`) + 48 kHz ducked/loudnorm audio mixer
- `shared/engine.js`, `shared/lookdev.js`, `shared/modes.js` & `shared/shaders.js` — `RoomEnvironment` / HDR Softbox IBL, MSAA Bloom/DoF, HUD/thumb bindings (`await createWorld` & `await applyTimeline` async-safe), `makeBoldExtrude`, `makeDualBubbleInstanced`, `makeCharacterCard` (with `vo_amp` lip-sync via `sampleVOAmp`), `makeTalkingHeadPiP`, `createWaterShaderMaterial`, `createFireShaderMaterial`, `makeGroundScatter`, and cached `loadStyledGLB`
- `shared/fetch_kenney.py` & `shared/prep_pip.py` — on-demand Kenney CC0 `.glb` pack downloader + deterministic `24 fps` real-video PiP frame extractor (`public/assets/pip/`)
- `shared/verify_scene.mjs` & `shared/render_video.mjs` — parameterized (`EPISODE=<slug>` / `--episode=<slug>`), auto-selecting `metal` (Mac) or `d3d11` (Windows) ANGLE WebGL

---

## Stage 2 — Audio-First Pipeline (`gemini-3.8-flash-tts` + `cue_map.json`)

1. **Content-Matched Single or Multi-Speaker Synthesis (`shared/tts.py`):** Tailor `speech_metadata.style` directly to the topic and beat tone (`synthesize_tts_parts` for solo narration using `channel_voice.json` Male/Female voices, or `synthesize_dialogue` when two speakers converse using both `voice_pqei1g66ct95` and `voice_l9knh1ndvya6`). Join matching-tone beats with `" ... ... "`.
2. **Inspect Exact Phrase Bounds & Word-Exact ASR Alignment:** Run [detect_vo_bounds.py](./scripts/detect_vo_bounds.py) (`top_db=28..30`) for beat slices; `shared/audio_mix.py` then runs `gemini-transcribe-1` (`word_align=True`) on `vo_stem.wav` to align every subtitle pop cue directly to spoken word timestamps (`vo_amp` lip-sync envelope included).
3. **Mix, Match Original Beats & Export Upload Assets:**
   - Reuse **`~/lemo-opuscar/core/audio/sfx.py`** (`LEMO_OPUSCAR_HOME`) for 48 kHz SFX synthesis, ducking, and stem normalization, or generate studio instrumentals via **`lyria-4` / `lyria-3.5`** (`v1beta`).
   - `finalize_audio_and_cues()` exports `out/mix.wav`, `subtitles.json`, `src/cue_map.json`, **`output/<slug>.srt`**, and **`output/<slug>_post.md`**, then listen to `out/mix.wav` with `read_file`.

## Stage 3 — Modular Three.js Scene Matching the Chosen Mode (or Reference Lookdev)

**Track A only:** Re-open `scratch/ref_sheet.jpg` via `read_file` right before writing `src/` geometry so lookdev lighting, outline weight, and depth layering stay true to the benchmark. **Track B:** Build directly from your Stage 0 Blueprint & [visual-modes.md](./references/visual-modes.md).

Implement `src/` cleanly using [threejs-npr-lookdev.md](./references/threejs-npr-lookdev.md) and match shading rules to your active `sceneConfig.preset`:
- **Zero Flat-Box Shortcut (Mode-Appropriate Shading):** Strictly **ban** bare `1px` `EdgesGeometry`-only outlines (`LineBasicMaterial` is clamped to `1px` on Metal/ANGLE) and strictly **ban** flat untextured slab stand-ins on hero assemblies. Every shot must ship with:
  1. **True Sculpted Silhouettes & Mode-Matched Materials:** For **cartoon/NPR (`studio` / `outdoor`)**, build curved/bevelled profiles with `ExtrudeGeometry` / `LatheGeometry` paired with expanded-bevel `BackSide` ink outlines (`makeBoldExtrude`, `3–4px` outer contour) plus planned Stage 0 secondary details. For **`pbr` (`createPBRCutawayKit`)**, skip comic ink outlines and use physical HDR IBL, brushed/knurled/grain roughness + bump maps, transmissive glass, and grounded contact shadows. For **`documentary` / `canvas`**, render high-contrast archival cards, red yarn curves, readable charts, or `makeTalkingHeadPiP`.
  2. **Procedural / Generated Surface Realism & Instanced VFX:** Pair `512×512` `CanvasTexture` grain/hatching/masonry/signage (or **`gemini-nano-banana-3`** editorial illustrations/cutouts in `public/textures/`) with **dual-layer `InstancedMesh` VFX** when needed, foreground scatter, and **`pixelfx`** sprites when 2D effects elevate a beat.
  3. **Shaders, Environmental Depth & Framing Architecture:** Gradient sky/backdrop, terrain or architectural depth, atmospheric fog, **`threejs-shaders`** (animated water ripples, fire/heat effects when relevant), and clean pose/card staging.
- **Match the Reference's Lighting & Material Feel:** Calibrate `MeshStandardMaterial` + `RoomEnvironment` IBL, soft shadows, crisp `CanvasTexture` signage/decals, uniform normal-extruded ink outlines, and layered 3D micro-detail.
- **Calculate 9:16 Horizontal Framing (`fov` Guard):** Three.js `PerspectiveCamera` sets *vertical* FOV, so `9:16` horizontal FOV is narrow (`~26°–30°`). Set medium/wide camera distance `D >= 2.33 × subjectWidth` (`~3.2..4.4` units for tabletop/room rigs) so outer moving parts, reaching hands, and overhead visuals never clip off the left/right/top edges.
- **Camera-Never-Parks & Sight-Line Discipline:** Never park the camera motionless on a static hold longer than **`2.5s`** — pair primary shot cuts (`~2.0–3.5s`) with continuous gentle dolly-in/parallax drift or subtle orbit so `>= 90%` of frames exhibit live camera/subject motion. Land key visual reactions **0–3 frames (`~0.04–0.12s`) before** their matching audio word/SFX (`KICKS` subtle shake on heavy impacts), and cull/hide temporary props blocking the line of sight (e.g., hide tall gauges before overhead `?`/stamp overlays).
- **Timeline Driven 100% by `cue_map.json`:** Drive macro cuts, camera sweeps, hero expressions/eyelids, stamp pop-ins (`.compact` for wide terms), top speed/slow-mo badges, live counters, HUD bars, and exact harmonic loop closure (`t = DURATION` identical to `t = 0.00` — including restored foreground props and integer-cycle ambient sway) from `cueMap`.

## Stage 4 — Mandatory Visual & Safe-Zone QA (`verify_scene.mjs`)

**Never launch a full render without inspecting `out/verify_sheet.jpg` (plus `scratch/ref_sheet.jpg` when running Track A) via `read_file`.**
1. Run `EPISODE=<slug> npm run build`, serve `dist/` (`npm run preview`), and run `node shared/verify_scene.mjs --episode=<slug> --safezone` (`1080×1920`, asserting `0` console/page/request errors across `EVENTS`, `STAMPS`, `VO` midpoints, and the `0.00s` vs loop-end seam, generating `episodes/<slug>/out/verify_sheet.jpg` with the Reels/Shorts safe-zone HUD overlay + `episodes/<slug>/out/loop_seam.jpg`). Confirm no 3D label or HUD stamp collides with the right-hand social action strip or bottom platform caption bar.
2. Inspect `out/verify_sheet.jpg` (and `scratch/ref_sheet.jpg` if Track A) via `read_file` and verify **technical correctness AND visual craft**:
   - **Technical checks:** `kf_00` vs loop end parity (for loop clips), zero cropped edges, zero z-fighting/buried props, legible stamps & subtitles outside safe-zone bands, clean character faces / readable UI cards.
   - **Visual Craft Reject Rule (Must Pass Before `render_video.mjs`):** **Do NOT start full MP4 rendering until `out/verify_sheet.jpg` passes all three axes:**
     1. *Sculpted Profiles & Legibility:* Real curves, chamfers, cards, or architectural forms suited to the mode (zero simplified boxy placeholders).
     2. *Mode-Matched Secondary Detail:* Stage 0 props, environment context, textures, lighting contrast, or FX layers are visibly rendered cleanly.
     3. *Clean Stroke / Contrast Discipline:* Uniform `3–4px` ink contours for NPR (`studio`/`outdoor`), calibrated HDR specular/roughness + soft shadows for `pbr`, or crisp card borders/typography for `documentary`/`canvas` (no blown-out bloom washing out contrast). Reject any shortfall, patch `src/`, rebuild, and re-verify before launching `render_video.mjs`.
   - When iterating visually (`v1` → `v2` → `v3`), preserve earlier rendered MP4s and audit sheets with `_v1`/`_v2` suffixes when the user asks to compare versions.

## Stage 5 — Multi-Worker Metal/D3D11 Render & Final MP4 Audit

1. Read `dur` and `fps` dynamically from `src/cue_map.json` in `shared/render_video.mjs` (`node shared/render_video.mjs --episode=<slug> --workers=4`) across `metal` (macOS) or `d3d11` (Windows).
2. Mux with `libx264 -crf 17 -pix_fmt yuv420p`, `aac -b:a 192k -ar 48000 -shortest -movflags +faststart`.
3. Run [audit_mp4.sh](./scripts/audit_mp4.sh) (`./scripts/audit_mp4.sh output/<slug>.mp4 out/final_audit_sheet.jpg`) **and** `12 fps` [check_parity.py](./scripts/check_parity.py) (`python ./scripts/check_parity.py output/<slug>.mp4`, adding `--ref scratch/<ref.mp4>` for Track A benchmarks): confirm `0` `black_start` hits, integrated loudness around `-14` to `-17 LUFS` (`<= -0.5 dBFS` peak), `max_static_hold_s <= 2.5`, `blown_white_pct <= 8%`, inspect `loop_seam.jpg` (`0.00s` vs final frame), and inspect `out/final_audit_sheet.jpg` (`read_file`).
4. **Generate & Audit Reel Cover Thumbnail + Upload Package:** Define `"THUMB": {"t": <peak_hero_sec>, "kicker": "<1-2 word badge>", "title": "<2-4 word punchy headline>", "sub": "<short Malayalam sub-hook>"}` in `src/cue_map.json`, run `node shared/render_thumb.mjs --episode=<slug>`, and inspect `episodes/<slug>/out/thumb_check.jpg` via `read_file` to confirm both the `9:16` Reel cover and the `1:1` Instagram profile grid center crop (`y = 420..1500px`) keep all text and the 3D hero cleanly inside frame with zero edge clipping. Polish `output/<slug>_post.md` using **`ig-caption`** + **`ig-human`** before uploading alongside `output/<slug>.srt`.
