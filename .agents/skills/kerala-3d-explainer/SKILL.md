---
name: kerala-3d-explainer
description: >-
  Recreate an exact reference Reel/Short from a video URL shot-for-shot in 9:16 3D Three.js, localized into an authentic Kerala setting and natural Kerala Malayalam narration (`gemini-3.8-flash-tts`), matching the original's lookdev, camera framing, beat timing, HUD/stamps, and SFX. Trigger whenever given a video URL to recreate or remake in a Kerala 3D style.
---

# Kerala 3D Reel Remake — Exact Reference URL Pipeline

Recreate **the exact reference video at the provided URL** shot-for-shot in Three.js (`1080×1920`), matching its lighting, shading richness, camera choreography, pacing, HUD/title stamps, SFX, and loop continuity while adapting every setting, background prop, character, and conversational voiceover into an authentic Kerala Malayalam context.

Read the supporting guides alongside this workflow:
- [malayalam-localization.md](./references/malayalam-localization.md) — Cultural prop substitution (no Western holdovers), conversational Kerala Malayalam vocabulary, `gemini-3.8-flash-tts`, `lyria-4` / `lemo-opuscar` SFX audio mix, fonts, `.compact` stamps, top badges, counters, and HUD gauges.
- [threejs-npr-lookdev.md](./references/threejs-npr-lookdev.md) — Three.js NPR lookdev (`MeshStandardMaterial`, `RoomEnvironment` IBL, vertex-normal outlines, **`threejs-shaders`** heat/water/rim passes, **`gemini-nano-banana-3`** transparent cutouts/textures, **`pixelfx`** sprites, 9:16 horizontal FOV framing math, high-craft hardware/PCBs/cutaways, and Kerala architecture/props).
- [visual-modes.md](./references/visual-modes.md) — Modular scene presets in `shared/modes.js` (`studio`, `outdoor`, `documentary` evidence wall, `One-Take Kerala Room`, `pbr` physical glass/metal cutaway, and `canvas` UI cards).

---

## Stage 0 — Reference Video Deconstruction (Required First Step)

**Never start modeling or scripting before inspecting the URL's video and audio frame-by-frame.**

1. **Fetch & Inspect Video + Transcript:** Run `watch` (with Gemini continuous video mode when available) or `yt-dlp` to capture the reference MP4 and verbatim transcript (`gemini-transcribe-1`).
2. **Generate Cut-Aware Contact Sheets (`extract_ref.py`):** Run [extract_ref.py](./scripts/extract_ref.py) (`python .agents/skills/kerala-3d-explainer/scripts/extract_ref.py <ref.mp4> scratch/ref_frames`) to extract every FFmpeg `scdet` camera cut, shot midpoint, and `1 fps` floor without flooding context (plus `--burst <start> <dur> --burst-fps 6` for ultra-fast micro-beats), then view `scratch/ref_frames/ref_sheet*.jpg` with `read_file`.
3. **Extract the Exact Visual, Beat & Micro-Detail Blueprint from `ref_sheet.jpg`:**
   - **Lookdev Profile:** Key-to-fill brightness ratio, warm vs. cool daylight/night palette, shading softness (soft wrapped clay/PBR vs. stepped cel), outline stroke thickness, bloom accents, ground foliage/prop density, and sky/background depth.
   - **Shot-by-Shot Cue Sheet (`0.00s` -> end):** List every camera angle/cut, hero pose/expression, cutaway/reveal mechanic, stacked title stamp, top badge/counter (`>>`, `⏱ SLOW MOTION`, numeric rate counters), HUD bar, SFX hit, and whether the ending loops seamlessly back into frame `0`.
   - **Mandatory Stage 0 Micro-Detail & Secondary-Prop Inventory (Required Gate Before Audio or Code):** For **every** shot, enumerate visible secondary geometry and VFX before writing any script or scene file: fasteners/rivets/pins, slots/grooves/serrations, helical/zigzag springs, surface hatching/decals, particle/bubble clusters (e.g., dust, combustion bubbles, fizz, sparks), comic impact/speed ticks, and curved vs. chamfered silhouettes. Do **not** start Stage 2 audio or Stage 3 scene code until every shot's micro-detail checklist is written out.

## Stage 1 — Shot-for-Shot Kerala Localization & Cultural Prop Audit

1. **Preserve 1:1 Narrative & Visual Beats:** Mirror the exact causal progression, camera moves, prop interactions, cutaways, and visual humor of the URL video — do not drop shots or simplify complex reveals into flat placeholders.
2. **Cultural Prop Audit (Zero Western Holdovers):** Preserve each prop's **functional role** in the shot, while replacing non-Kerala suburban/interior items cleanly — e.g., swap wood picket fences for **laterite/plastered compound walls (`മതിൽ`)**, swap BBQ kettle grills for a **stepped Tulasi Thara (`തുളസിത്തറ`) or brass *uruli* (`ഉരുളി`)**, swap US Adirondack lawn chairs for **Nilambur teak & woven cane veranda chairs (`ചാരുക്കസേര`)**, swap retro Western rugs for **Athangudi mandala floor tiles / cotton *dhurries* (`ജമുക്കാളം`)**, and dress indoor walls with **framed Kathakali art**. See [malayalam-localization.md](./references/malayalam-localization.md).
3. **Write Conversational Kerala Malayalam (`BEATS`):** Adapt meaning phrase-for-phrase in natural spoken Kerala Malayalam, keeping widely used English/Malayalam everyday loanwords (`സ്റ്റെപ്പ്-അപ്പ് ട്രാൻസ്‌ഫോർമർ`, `എം.സി.ബി`, `ഡാം ഷട്ടർ`, `സെൻസർ`, `ജി.പി.എസ്`, `ഇമ്മ്യൂൺ സെൽ`, `സർവർ`) over awkward literal translations.

## Shared Monorepo Layout (No Boilerplate Duplication)

Create every new episode inside **`episodes/<slug>/`** containing ONLY the episode's unique files (`audio.py`, `src/world.js`, `src/timeline.js`, plus optional episode shaders/textures). **Never copy `package.json`, `node_modules`, fonts, `index.html`, `render_video.mjs`, or `verify_scene.mjs` per episode** — reuse the cross-platform root toolkit:
- `shared/tts.py` & `shared/audio_mix.py` — Gemini 3.8 TTS (`channel_voice.json`, Windows/Mac safe, zero `SIGALRM`) + 48 kHz ducked/loudnorm audio mixer
- `shared/engine.js` & `shared/lookdev.js` — `RoomEnvironment`, MSAA Bloom, HUD/thumb bindings (`await createWorld` async-safe), `makeBoldExtrude`, `makeDualBubbleInstanced`, `makeCharacterCard`, `makeGroundScatter`, and cached `loadStyledGLB`
- `shared/fetch_kenney.py` — on-demand Kenney CC0 `.glb` pack downloader (`python shared/fetch_kenney.py <pack-slug> --filter <name>`, extracted into gitignored `public/assets/kenney/`)
- `shared/verify_scene.mjs` & `shared/render_video.mjs` — parameterized (`EPISODE=<slug>` / `--episode=<slug>`), auto-selecting `metal` (Mac) or `d3d11` (Windows) ANGLE WebGL

---

## Stage 2 — Audio-First Pipeline (`gemini-3.8-flash-tts` + `cue_map.json`)

1. **Content-Matched Voice Synthesis:** Tailor `speech_metadata.style` (and multi-turn `style` / `speaker` assignments when the story has distinct emotional shifts or dialogue quotes) directly to the topic and beat tone rather than reusing one generic prompt; join matching beats with `" ... ... "` and synthesize via `shared/tts.py` (`gemini-3.8-flash-tts`, `v1beta`, `timeout=90_000` ms) in 1–2 API calls.
2. **Inspect Exact Phrase Bounds:** Run [detect_vo_bounds.py](./scripts/detect_vo_bounds.py) (`top_db=28..30`) to obtain exact `[start, end]` slice points for every beat.
3. **Mix, Match Original Beats & Export `src/cue_map.json`:**
   - Reuse **`~/lemo-opuscar/core/audio/sfx.py`** (`LEMO_OPUSCAR_HOME`) for 48 kHz SFX synthesis, ducking, and stem normalization, and match the original tempo (`librosa-beatsync`) and duration (`ffmpeg atempo` ~`1.08–1.18`).
   - Prefer studio instrumental tracks via **`lyria-4` / `lyria-3.5`** (`gemini-api-dev`, `v1beta`, instrumental-only matching reference BPM/mood) whenever bespoke music elevates the reel over numpy synth loops.
   - Mirror every original SFX hit, music duck under speech, beat-snapped concept stamp (`stamps`), `1–2` word pop subtitle (`subtitles`), and key animation trigger (`events`) into **`src/cue_map.json`**, then listen to `out/mix.wav` with `read_file`.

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
1. Run `EPISODE=<slug> npm run build`, serve `dist/` (`npm run preview`), and run `node shared/verify_scene.mjs --episode=<slug>` (`1080×1920`, asserting `0` console/page/request errors across `EVENTS`, `STAMPS`, `VO` midpoints, and the `0.00s` vs loop-end seam, generating `episodes/<slug>/out/verify_sheet.jpg` and `episodes/<slug>/out/loop_seam.jpg`).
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
4. **Generate & Audit Reel Cover Thumbnail (`render_thumb.mjs`):** Define `"THUMB": {"t": <peak_hero_sec>, "kicker": "<1-2 word badge>", "title": "<2-4 word punchy headline>", "sub": "<short Malayalam sub-hook>"}` in `src/cue_map.json`, run `node shared/render_thumb.mjs --episode=<slug>`, and inspect `episodes/<slug>/out/thumb_check.jpg` via `read_file` to confirm both the `9:16` Reel cover and the `1:1` Instagram profile grid center crop (`y = 420..1500px`) keep all text and the 3D hero cleanly inside frame with zero edge clipping. *(If preparing the post for Instagram, follow up with **`ig-caption`** + **`ig-human`** for the caption/hashtags.)*
