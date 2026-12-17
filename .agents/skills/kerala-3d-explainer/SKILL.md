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
1. **Verify Every Claim Across `2+` Primary Sources (`SOURCES.md`):** Before writing narration (`audio.py`) or rendering numbers (`STAMPS`), verify all technical figures, dates, tolerances, and physics via `search_web` (manuals, standards like SAAMI/IEEE/IS, Wikipedia citations, or Indian agency data like KSEB/Railways) and log them in `episodes/<slug>/SOURCES.md`. Drop or qualify any claim that lacks independent confirmation.
2. **"Original +1" Value-Add Rule:** Every episode must contribute original researched depth beyond any inspiration clip: at least **one deeper "why/how" mechanism** (failure mode, trade-off, edge tolerance) **plus one verified Indian/Kerala context** grounded in facts — with a **fresh shot list** and `JackdFilms` branding (`brand.json`).

### Track A — Reference URL Study (Lookdev & Pacing Benchmark Only)
1. **Inspect Lookdev & Pacing:** Run `watch` (or `yt-dlp`) and [extract_ref.py](./scripts/extract_ref.py) (`python .agents/skills/kerala-3d-explainer/scripts/extract_ref.py <ref.mp4> scratch/ref_frames`, plus `--burst <start> <dur> --burst-fps 6`) to study lighting contrast, outline stroke weight, camera cut cadence, and SFX pacing — **do not translate the reference script or clone its exact jokes/shot sequence verbatim** unless the user explicitly instructs a private technical parity study.
2. **Write Fresh Blueprint & Micro-Detail Inventory:** Design your original researched shots in `visual-modes.md` style, listing fasteners/pins, slots/serrations, coil springs, surface hatches, particle/bubble clusters, comic ticks, and curved/chamfered contours before writing audio or code.

### Track B — Original Topic / Talking-Head Canvas Blueprint (Default)
1. **Pick Visual Mode from [visual-modes.md](./references/visual-modes.md):** Match format to subject (`pbr` for flagship hardware, `documentary` for history/mysteries, `outdoor` for true stories/towns, `studio` for inside-machine cutaways, `canvas` + optional `shared/prep_pip.py` `makeTalkingHeadPiP` when pairing a real speaker clip with floating 3D cards/diagrams).
2. **Structure Viral Retention Beats (`30–65s`):** Map **Hook** (surprising verified claim in `0–3s`) -> **Setup** -> **2–3 Escalation Beats** (camera shifts every `~2.0–2.5s`) -> **Original +1 Payoff** -> **Loop Callback** back into `0.00s`.
3. **Write Shot-by-Shot Micro-Detail Inventory:** Before running Stage 2 audio or Stage 3 code, write the explicit secondary-prop & VFX checklist for every planned shot (fasteners, scatter, dual-layer instanced bubbles, `water`/`fire` shaders, lip-sync triggers via `vo_amp`).

## Stage 1 — Original Kerala Malayalam Adaptation & Cultural Prop Audit

1. **Brand Signature (`brand.json`) & Original Framing:** Load consistent `JackdFilms` visual identity from `brand.json` (`badgeBg`, `badgeBorder`, recurring `makeCharacterCard` host or style accents) alongside your custom `channel_voice.json` voices.
2. **Cultural Prop Audit (Zero Western Holdovers):** Preserve functional roles while localizing environments cleanly — **laterite/plastered walls (`മതിൽ`)**, **Tulasi Thara (`തുളസിത്തറ`)**, **Nilambur teak veranda chairs (`ചാരുക്കസേര`)**, **Athangudi mosaic floor tiles / cotton *dhurries***, and **framed Kathakali art**. See [malayalam-localization.md](./references/malayalam-localization.md).
3. **Write Natural Spoken Kerala Malayalam (`BEATS`):** Phrase points in natural spoken Kerala Malayalam (`SOURCES.md` verified), keeping everyday loanwords (`സ്റ്റെപ്പ്-അപ്പ് ട്രാൻസ്‌ഫോർമർ`, `എം.സി.ബി`, `ഡാം ഷട്ടർ`, `സെൻസർ`, `ജി.പി.എസ്`, `ഇമ്മ്യൂൺ സെൽ`, `സർവർ`) over stiff literal translations.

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

## Stage 3 — Modular Three.js Scene Matching the Reference Lookdev

**Always re-open `scratch/ref_sheet.jpg` via `read_file` right before writing `src/` geometry** so concrete silhouette, texture, and midground architectural details never get simplified into text-summary placeholders.

Implement `src/` to match the exact visual craft observed in `scratch/ref_sheet.jpg` using [threejs-npr-lookdev.md](./references/threejs-npr-lookdev.md):
- **Zero Flat-Box Shortcut & Bold Comic Outline Gate:** Strictly **ban** bare `1px` `EdgesGeometry`-only outlines (`LineBasicMaterial` is clamped to `1px` on Metal/ANGLE) and strictly **ban** flat untextured slab stand-ins on hero assemblies. Every shot must ship with:
  1. **True Sculpted Silhouettes & Bold Expanded-Bevel Ink Strokes:** Build ergonomic/curved/bevelled profiles with `ExtrudeGeometry` / `LatheGeometry` / cross-braced trusses paired with an **expanded-bevel `BackSide` comic stroke helper** (`makeBoldExtrude` expanding `bevelSize` so every outer border and cutout hole has a uniform `3–4px` ink contour), plus every micro-part from the Stage 0 inventory (fasteners, pins, serrations, springs, comic impact ticks).
  2. **Dual-Layer Instanced VFX & Procedural/Generated Surface Realism:** Pair `512×512` `CanvasTexture` grain/hatching/masonry/signage (or **`gemini-nano-banana-3`** transparent cutouts in `public/textures/`) with **dual-layer `InstancedMesh` VFX bubbles/clouds** (unlit colored core `InstancedMesh` + slightly larger `BackSide` ink hull `InstancedMesh` for cel-outlined combustion, gas expansion, foam, fizz, or smoke), foreground scatter, and **`pixelfx`** sprites when 2D effects elevate a beat.
  3. **Shaders, Environmental Depth & Framing Architecture:** Gradient sky dome with 3D cloud clusters, eroded terrain cliffs/hills, atmospheric depth fog, **`threejs-shaders`** (heat shimmer, animated water ripples, subtle cel/rim accents when beneficial), enclosed interior frames/lamps/furnishings, and exact pose staging matching `ref_sheet.jpg`.
- **Match the Reference's Lighting & Material Feel:** Calibrate `MeshStandardMaterial` + `RoomEnvironment` IBL, soft shadows, crisp `CanvasTexture` signage/decals, uniform normal-extruded ink outlines, and layered 3D micro-detail.
- **Calculate 9:16 Horizontal Framing (`fov` Guard):** Three.js `PerspectiveCamera` sets *vertical* FOV, so `9:16` horizontal FOV is narrow (`~26°–30°`). Set medium/wide camera distance `D >= 2.33 × subjectWidth` (`~3.2..4.4` units for tabletop/room rigs) so outer moving parts, reaching hands, and overhead visuals never clip off the left/right/top edges.
- **Camera-Never-Parks & Sight-Line Discipline:** Never park the camera motionless on a static hold longer than **`2.5s`** — pair primary shot cuts (`~2.0–3.5s`) with continuous gentle dolly-in/parallax drift or subtle orbit so `>= 90%` of frames exhibit live camera/subject motion. Land key visual reactions **0–3 frames (`~0.04–0.12s`) before** their matching audio word/SFX (`KICKS` subtle shake on heavy impacts), and cull/hide temporary props blocking the line of sight (e.g., hide tall gauges before overhead `?`/stamp overlays).
- **Timeline Driven 100% by `cue_map.json`:** Drive macro cuts, camera sweeps, hero expressions/eyelids, stamp pop-ins (`.compact` for wide terms), top speed/slow-mo badges, live counters, HUD bars, and exact harmonic loop closure (`t = DURATION` identical to `t = 0.00` — including restored foreground props and integer-cycle ambient sway) from `cueMap`.

## Stage 4 — Mandatory Side-by-Side Reference Parity QA (`verify_scene.mjs`)

**Never launch a full render without inspecting `scratch/ref_sheet.jpg` AND `out/verify_sheet.jpg` side-by-side in the same audit step.**
1. Run `EPISODE=<slug> npm run build`, serve `dist/` (`npm run preview`), and run `node shared/verify_scene.mjs --episode=<slug> --safezone` (`1080×1920`, asserting `0` console/page/request errors across `EVENTS`, `STAMPS`, `VO` midpoints, and the `0.00s` vs loop-end seam, generating `episodes/<slug>/out/verify_sheet.jpg` with the Reels/Shorts safe-zone HUD overlay + `episodes/<slug>/out/loop_seam.jpg`). Confirm no 3D label or HUD stamp collides with the right-hand social action strip or bottom platform caption bar.
3. Inspect `scratch/ref_sheet.jpg` + `out/verify_sheet.jpg` together via `read_file` and verify **both technical correctness AND visual detail parity**:
   - **Technical checks:** `kf_00` vs loop end parity (for loop clips), zero cropped edges, zero z-fighting/buried props, legible stamps & subtitles, bright clean character faces.
   - **Hard Reference-Parity Reject Rule (Must Pass Before `render_video.mjs`):** **Do NOT start full MP4 rendering until `out/verify_sheet.jpg` matches `scratch/ref_sheet.jpg` across all three parity axes:**
     1. *Silhouette Curves & Profiles:* Bezier curves, chamfers, grip contours, roof pitches, and tool/mechanism cutouts match reference geometry (zero simplified boxy blocks).
     2. *Secondary Mechanical & Environmental Detail:* Every Stage 0 micro-prop is visibly rendered (fasteners, serrations, springs, pins, surface hatches, dual-layer instanced VFX bubbles/sparks/fizz, sky clouds, foreground scatter, room/courtyard fixtures).
     3. *Stroke Boldness & Readability:* Uniform `3–4px` bold comic outlines cleanly wrap extruded parts, props, and stamps (no weak `1px` hairlines or blown-out bloom washing out contrast). Reject any shortfall, patch `src/`, rebuild, and re-verify before launching `render_video.mjs`.
   - When iterating visually (`v1` → `v2` → `v3`), preserve earlier rendered MP4s and audit sheets with `_v1`/`_v2` suffixes when the user asks to compare versions.

## Stage 5 — Multi-Worker Metal/D3D11 Render & Final MP4 Audit

1. Read `dur` and `fps` dynamically from `src/cue_map.json` in `shared/render_video.mjs` (`node shared/render_video.mjs --episode=<slug> --workers=4`) across `metal` (macOS) or `d3d11` (Windows).
2. Mux with `libx264 -crf 17 -pix_fmt yuv420p`, `aac -b:a 192k -ar 48000 -shortest -movflags +faststart`.
3. Run [audit_mp4.sh](./scripts/audit_mp4.sh) (`./scripts/audit_mp4.sh output/<slug>.mp4 out/final_audit_sheet.jpg`) **and** `12 fps` [check_parity.py](./scripts/check_parity.py) (`python ./scripts/check_parity.py output/<slug>.mp4 --ref scratch/<ref.mp4>`): confirm `0` `black_start` hits, integrated loudness around `-14` to `-17 LUFS` (`<= -0.5 dBFS` peak), `max_static_hold_s <= 2.5`, `blown_white_pct <= 8%`, inspect `loop_seam.jpg` (`0.00s` vs final frame), and inspect `out/final_audit_sheet.jpg` side-by-side with `scratch/ref_frames/ref_sheet*.jpg`.
4. **Generate & Audit Reel Cover Thumbnail + Upload Package:** Define `"THUMB": {"t": <peak_hero_sec>, "kicker": "<1-2 word badge>", "title": "<2-4 word punchy headline>", "sub": "<short Malayalam sub-hook>"}` in `src/cue_map.json`, run `node shared/render_thumb.mjs --episode=<slug>`, and inspect `episodes/<slug>/out/thumb_check.jpg` via `read_file` to confirm both the `9:16` Reel cover and the `1:1` Instagram profile grid center crop (`y = 420..1500px`) keep all text and the 3D hero cleanly inside frame with zero edge clipping. Polish `output/<slug>_post.md` using **`ig-caption`** + **`ig-human`** before uploading alongside `output/<slug>.srt`.
