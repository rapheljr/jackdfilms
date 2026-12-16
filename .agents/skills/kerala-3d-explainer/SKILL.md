---
name: kerala-3d-explainer
description: >-
  Recreate an exact reference Reel/Short from a video URL shot-for-shot in 9:16 3D Three.js, localized into an authentic Kerala setting and natural Kerala Malayalam narration (`gemini-3.8-flash-tts`), matching the original's lookdev, camera framing, beat timing, HUD/stamps, and SFX. Trigger whenever given a video URL to recreate or remake in a Kerala 3D style.
---

# Kerala 3D Reel Remake — Exact Reference URL Pipeline

Recreate **the exact reference video at the provided URL** shot-for-shot in Three.js (`1080×1920`), matching its lighting, shading richness, camera choreography, pacing, HUD/title stamps, SFX, and loop continuity while adapting every setting, background prop, character, and conversational voiceover into an authentic Kerala Malayalam context.

Read both supporting guides alongside this workflow:
- [malayalam-localization.md](./references/malayalam-localization.md) — Cultural prop substitution (no Western holdovers), conversational Kerala Malayalam vocabulary, `gemini-3.8-flash-tts`, `lyria-4` / `lemo-opuscar` SFX audio mix, fonts, `.compact` stamps, top badges, counters, and HUD gauges.
- [threejs-npr-lookdev.md](./references/threejs-npr-lookdev.md) — Three.js NPR lookdev (`MeshStandardMaterial`, `RoomEnvironment` IBL, vertex-normal outlines, **`threejs-shaders`** heat/water/rim passes, **`gemini-nano-banana-3`** transparent cutouts/textures, **`pixelfx`** sprites, 9:16 horizontal FOV framing math, high-craft hardware/PCBs/cutaways, and Kerala architecture/props).

---

## Stage 0 — Reference Video Deconstruction (Required First Step)

**Never start modeling or scripting before inspecting the URL's video and audio frame-by-frame.**

1. **Fetch & Inspect Video + Transcript:** Run `watch` (or download via `yt-dlp`) to capture the reference MP4 and transcript/timestamps, and inspect pacing/style with `rea-video` if needed.
2. **Generate Reference Contact Sheet (`ref_sheet.jpg`):** Run [audit_mp4.sh](./scripts/audit_mp4.sh) on the downloaded reference clip (`./scripts/audit_mp4.sh <ref.mp4> scratch/ref_sheet.jpg`) and view `scratch/ref_sheet.jpg` with `read_file`.
3. **Extract the Exact Visual & Beat Blueprint from `ref_sheet.jpg`:**
   - **Lookdev Profile:** Key-to-fill brightness ratio, warm vs. cool daylight/night palette, shading softness (soft wrapped clay/PBR vs. stepped cel), outline thickness, bloom accents, ground foliage/prop density, and sky/background depth.
   - **Shot-by-Shot Cue Sheet (`0.00s` -> end):** List every camera angle/cut, hero pose/expression, cutaway/reveal mechanic, stacked title stamp, top badge/counter (`>>`, `⏱ SLOW MOTION`, numeric rate counters), HUD bar, SFX hit, and whether the ending loops seamlessly back into frame `0`.

## Stage 1 — Shot-for-Shot Kerala Localization & Cultural Prop Audit

1. **Preserve 1:1 Narrative & Visual Beats:** Mirror the exact causal progression, camera moves, prop interactions, cutaways, and visual humor of the URL video — do not drop shots or simplify complex reveals into flat placeholders.
2. **Cultural Prop Audit (Zero Western Holdovers):** Preserve each prop's **functional role** in the shot, while replacing non-Kerala suburban/interior items cleanly — e.g., swap wood picket fences for **laterite/plastered compound walls (`മതിൽ`)**, swap BBQ kettle grills for a **stepped Tulasi Thara (`തുളസിത്തറ`) or brass *uruli* (`ഉരുളി`)**, swap US Adirondack lawn chairs for **Nilambur teak & woven cane veranda chairs (`ചാരുക്കസേര`)**, swap retro Western rugs for **Athangudi mandala floor tiles / cotton *dhurries* (`ജമുക്കാളം`)**, and dress indoor walls with **framed Kathakali art**. See [malayalam-localization.md](./references/malayalam-localization.md).
3. **Write Conversational Kerala Malayalam (`BEATS`):** Adapt meaning phrase-for-phrase in natural spoken Kerala Malayalam, keeping widely used English/Malayalam everyday loanwords (`സ്റ്റെപ്പ്-അപ്പ് ട്രാൻസ്‌ഫോർമർ`, `എം.സി.ബി`, `ഡാം ഷട്ടർ`, `സെൻസർ`, `ജി.പി.എസ്`, `ഇമ്മ്യൂൺ സെൽ`, `സർവർ`) over awkward literal translations.

## Stage 2 — Audio-First Pipeline (`gemini-3.8-flash-tts` + `cue_map.json`)

1. **Content-Matched Voice Synthesis:** Tailor `speech_metadata.style` (and multi-turn `style` / `speaker` assignments when the story has distinct emotional shifts or dialogue quotes) directly to the topic and beat tone rather than reusing one generic prompt; join matching beats with `" ... ... "` and synthesize via `gemini-3.8-flash-tts` (`v1beta`, `timeout=90_000` ms) in 1–2 API calls.
2. **Inspect Exact Phrase Bounds:** Run [detect_vo_bounds.py](./scripts/detect_vo_bounds.py) (`top_db=28..30`) to obtain exact `[start, end]` slice points for every beat.
3. **Mix, Match Original Beats & Export `src/cue_map.json`:**
   - Reuse **`~/lemo-opuscar/core/audio/sfx.py`** (`LEMO_OPUSCAR_HOME`) for 48 kHz SFX synthesis, ducking, and stem normalization, and match the original tempo (`librosa-beatsync`) and duration (`ffmpeg atempo` ~`1.08–1.18`).
   - Prefer studio instrumental tracks via **`lyria-4` / `lyria-3.5`** (`gemini-api-dev`, `v1beta`, instrumental-only matching reference BPM/mood) whenever bespoke music elevates the reel over numpy synth loops.
   - Mirror every original SFX hit, music duck under speech, beat-snapped concept stamp (`stamps`), `1–2` word pop subtitle (`subtitles`), and key animation trigger (`events`) into **`src/cue_map.json`**, then listen to `out/mix.wav` with `read_file`.

## Stage 3 — Modular Three.js Scene Matching the Reference Lookdev

**Always re-open `scratch/ref_sheet.jpg` via `read_file` right before writing `src/` geometry** so concrete silhouette, texture, and midground architectural details never get simplified into text-summary placeholders.

Implement `src/` to match the exact visual craft observed in `scratch/ref_sheet.jpg` using [threejs-npr-lookdev.md](./references/threejs-npr-lookdev.md):
- **Zero Flat-Box Shortcut Gate:** Never represent hero mechanical profiles, tracks, bridges, station halls, tools, or interiors with bare untextured `BoxGeometry` bricks. Every shot must ship with:
  1. **True Extruded Silhouettes:** `ExtrudeGeometry` / `LatheGeometry` / cross-braced lattice trusses for profiled metalwork, beams, frames, rails, and tools.
  2. **Procedural & Generated Surface Realism:** `512×512` `CanvasTexture` grain/strata/masonry/boardwalk/signage **or** local textures/transparent cutouts generated via **`gemini-nano-banana-3`** (`public/textures/`), plus `InstancedMesh` foreground scatter (gravel stones, slender grass tufts, bolts) and **`pixelfx`** billboard sprites for stylized sparks/splashes where helpful.
  3. **Shaders, Environmental Depth & Framing Architecture:** Gradient sky dome with 3D cloud clusters, eroded terrain cliffs/hills, atmospheric depth fog, **`threejs-shaders`** (heat shimmer, animated water ripples, subtle cel/rim accents when beneficial), enclosed interior frames/lamps/furnishings, and exact pose staging matching `ref_sheet.jpg`.
- **Match the Reference's Lighting & Material Feel:** Calibrate `MeshStandardMaterial` + `RoomEnvironment` IBL, soft shadows, crisp `CanvasTexture` signage/decals, uniform normal-extruded ink outlines, and layered 3D micro-detail.
- **Calculate 9:16 Horizontal Framing (`fov` Guard):** Three.js `PerspectiveCamera` sets *vertical* FOV, so `9:16` horizontal FOV is narrow (`~26°–30°`). Set medium/wide camera distance `D >= 2.33 × subjectWidth` (`~3.2..4.4` units for tabletop/room rigs) so outer moving parts, reaching hands, and overhead visuals never clip off the left/right/top edges.
- **Timeline Driven 100% by `cue_map.json`:** Drive macro cuts, camera sweeps, hero expressions/eyelids, stamp pop-ins (`.compact` for wide terms), top speed/slow-mo badges, live counters, HUD bars, and exact harmonic loop closure (`t = DURATION` identical to `t = 0.00` — including restored foreground props and integer-cycle ambient sway) from `cueMap`.

## Stage 4 — Mandatory Side-by-Side Reference Parity QA (`verify_scene.mjs`)

**Never launch a full render without inspecting `scratch/ref_sheet.jpg` AND `out/verify_sheet.jpg` side-by-side in the same audit step.**
1. Run `npm run build`, serve `dist/` cleanly, and capture ~`30` matching beat frames (`1080×1920`, quoting `"http://localhost:<port>/?capture=1"` in `zsh` and asserting `0` console/page/request errors).
2. Tile into `out/verify_sheet.jpg` (`ffmpeg -y -pattern_type glob -i "out/verify_frames/kf_*.png" -vf "scale=360:640,tile=6x5" -frames:v 1 -q:v 3 -update 1 out/verify_sheet.jpg`).
3. Inspect `scratch/ref_sheet.jpg` + `out/verify_sheet.jpg` together via `read_file` and verify **both technical correctness AND visual detail parity**:
   - **Technical checks:** `kf_00` vs loop end parity (for loop clips), zero cropped edges, zero z-fighting/buried props, legible stamps & subtitles, bright clean character faces.
   - **Detail-parity checklist (must pass before `render_video.mjs`):** hero silhouette complexity (no plain boxy rails/beams/tools), textured terrain/walls/woodwork, `InstancedMesh` foreground scatter where visible in reference, sky clouds & atmospheric lighting depth, interior fixtures/frames, and exact character staging (crouch vs stand, cutaway coach windows, toolbox lids). Fix any detail shortfall and re-verify before rendering.
   - When iterating visually (`v1` → `v2` → `v3`), preserve earlier rendered MP4s and audit sheets with `_v1`/`_v2` suffixes when the user asks to compare versions.

## Stage 5 — Multi-Worker Metal Render & Final MP4 Audit

1. Read `dur` and `fps` dynamically from `src/cue_map.json` in `render_video.mjs` and capture all frames across `--workers=4` headless Chrome instances (`--use-gl=angle --use-angle=metal`).
2. Mux with `libx264 -crf 17 -pix_fmt yuv420p`, `aac -b:a 192k -ar 48000 -shortest -movflags +faststart`.
3. Run [audit_mp4.sh](./scripts/audit_mp4.sh) on the finished MP4 (`./scripts/audit_mp4.sh output/<slug>.mp4 out/final_audit_sheet.jpg`), confirm `0` `black_start` hits, integrated loudness around `-14` to `-17 LUFS` (`<= -0.5 dBFS` peak), inspect frame `0000` vs final frame for loop parity, and inspect `out/final_audit_sheet.jpg` side-by-side with `scratch/ref_sheet.jpg`. *(If preparing the post for Instagram, follow up with **`ig-caption`** + **`ig-human`** for the caption/hashtags.)*
