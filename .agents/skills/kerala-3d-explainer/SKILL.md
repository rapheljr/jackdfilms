---
name: kerala-3d-explainer
description: >-
  Recreate an exact reference Reel/Short from a video URL shot-for-shot in 9:16 3D Three.js, localized into an authentic Kerala setting and natural Kerala Malayalam narration (`gemini-3.8-flash-tts`), matching the original's lookdev, camera framing, beat timing, HUD/stamps, and SFX. Trigger whenever given a video URL to recreate or remake in a Kerala 3D style.
---

# Kerala 3D Reel Remake — Exact Reference URL Pipeline

Recreate **the exact reference video at the provided URL** shot-for-shot in Three.js (`1080×1920`), matching its lighting, shading richness, camera choreography, pacing, HUD/title stamps, SFX, and loop continuity while adapting every setting, background prop, character, and conversational voiceover into an authentic Kerala Malayalam context.

Read both supporting guides alongside this workflow:
- [malayalam-localization.md](./references/malayalam-localization.md) — Cultural prop substitution (no Western holdovers), conversational Kerala Malayalam vocabulary, `gemini-3.8-flash-tts`, fonts, `.compact` stamps, top badges, counters, and HUD gauges.
- [threejs-npr-lookdev.md](./references/threejs-npr-lookdev.md) — Three.js NPR lookdev (`MeshStandardMaterial`, `RoomEnvironment` IBL, vertex-normal outlines, 9:16 horizontal FOV framing math, high-craft hardware/PCBs/cutaways, Kerala architecture/props, and periodic loop invariants).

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

1. **Batch Voice Synthesis:** Join beats with `" ... ... "` separators and synthesize via `gemini-3.8-flash-tts` (`v1beta`, `timeout=90_000` ms, `voice="Puck"`) in 1–2 API calls.
2. **Inspect Exact Phrase Bounds:** Run [detect_vo_bounds.py](./scripts/detect_vo_bounds.py) (`top_db=28..30`) to obtain exact `[start, end]` slice points for every beat.
3. **Mix, Match Original Beats & Export `src/cue_map.json`:**
   - Match the original video's energy, tempo (`librosa-beatsync`), and duration (`ffmpeg atempo` kept gently around `1.08–1.18` for crisp speech).
   - Mirror every original SFX hit, music duck under speech, beat-snapped concept stamp (`stamps`), `1–2` word pop subtitle (`subtitles`), and key animation trigger (`events`) into **`src/cue_map.json`**, then listen to `out/mix.wav` with `read_file`.

## Stage 3 — Modular Three.js Scene Matching the Reference Lookdev

Implement `src/` to match the exact visual craft observed in `scratch/ref_sheet.jpg` using [threejs-npr-lookdev.md](./references/threejs-npr-lookdev.md):
- **Match the Reference's Lighting & Material Feel:** Calibrate `MeshStandardMaterial` + `RoomEnvironment` IBL, soft shadows, rich procedural `CanvasTexture`s (`512×512` for signage/tiles/labels/walls), `RoundedBoxGeometry` & `ExtrudeGeometry` silhouettes, uniform normal-extruded ink outlines, slim clustered grass tufts, and layered 3D micro-detail (valves, gears, dials, electronic chips, fasteners, open-window cutaways).
- **Calculate 9:16 Horizontal Framing (`fov` Guard):** Three.js `PerspectiveCamera` sets *vertical* FOV, so `9:16` horizontal FOV is narrow (`~26°–30°`). Set medium/wide camera distance `D >= 2.33 × subjectWidth` (`~3.2..4.4` units for tabletop/room rigs) so outer moving parts, reaching hands, and overhead visuals never clip off the left/right/top edges.
- **Timeline Driven 100% by `cue_map.json`:** Drive macro cuts, camera sweeps, hero expressions/eyelids, stamp pop-ins (`.compact` for wide terms), top speed/slow-mo badges, live counters, HUD bars, and exact harmonic loop closure (`t = DURATION` identical to `t = 0.00` — including restored foreground props and integer-cycle ambient sway) from `cueMap`.

## Stage 4 — Mandatory Side-by-Side Reference Parity QA (`verify_scene.mjs`)

**Never launch a full render without comparing your renders side-by-side against `scratch/ref_sheet.jpg`.**
1. Run `npm run build`, serve `dist/` with `webapp-testing/scripts/with_server.py`, and capture ~`30` matching beat frames (`1080×1920`, quoting `"http://localhost:<port>/?capture=1"` in `zsh` and asserting `0` console/page/request errors).
2. Tile into `out/verify_sheet.jpg` (`ffmpeg -y -pattern_type glob -i "out/verify_frames/kf_*.png" -vf "scale=360:640,tile=6x5" -frames:v 1 -q:v 3 out/verify_sheet.jpg`).
3. Also inspect `kf_00` vs the final loop frame (`DURATION - 1/fps`) and open `scratch/ref_sheet.jpg` + `out/verify_sheet.jpg` side-by-side with `read_file`:
   - Fix any cropped outer corners, off-screen sky props, Western prop holdovers, brightness/contrast shortfall, z-fighting between pre-cut shells and inner frames, opaque cut masks, awkward stamp wrapping, or drifted subtitle sync before final render.
   - When iterating visually (`v1` → `v2` → `v3`), preserve earlier rendered MP4s and audit sheets with `_v1`/`_v2` suffixes when the user asks to compare versions.

## Stage 5 — Multi-Worker Metal Render & Final MP4 Audit

1. Read `dur` and `fps` dynamically from `src/cue_map.json` in `render_video.mjs` and capture all frames across `--workers=4` headless Chrome instances (`--use-gl=angle --use-angle=metal`).
2. Mux with `libx264 -crf 17 -pix_fmt yuv420p`, `aac -b:a 192k -ar 48000 -shortest -movflags +faststart`.
3. Run [audit_mp4.sh](./scripts/audit_mp4.sh) on the finished MP4 (`./scripts/audit_mp4.sh output/<slug>.mp4 out/final_audit_sheet.jpg`), confirm `0` `black_start` hits, integrated loudness around `-14` to `-17 LUFS` (`<= -0.5 dBFS` peak), inspect frame `0000` vs final frame for loop parity, and inspect `out/final_audit_sheet.jpg` side-by-side with `scratch/ref_sheet.jpg`.
