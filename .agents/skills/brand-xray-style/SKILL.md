---
name: brand-xray-style
description: Build a 28s 9:16 "Acrylic X-Ray Machine" hardware-diorama Short with Three.js physical glass transmission, exploded cutaway mechanics, librosa beat-sync, and dual English + Malayalam TTS audio. Use whenever creating a new episode in the user's signature Acrylic X-Ray brand style.
---

# Brand Signature Style — Acrylic X-Ray Machine

Read `BRAND_XRAY_STYLE_SPEC.md` at the repo root before planning or coding any new episode.

## Episode Checklist

1. **Pick a "Hidden Everyday Mechanic" topic** (Finance tech, consumer hardware, security, transport, everyday physics — e.g. ATM counterfeit detector, noise-canceling headphones, NFC tap-to-pay, airplane cabin doors, mechanical watch escapement).
2. **Design the 3-Layer Acrylic Diorama:**
   - Outer frosted/clear beveled `MeshPhysicalMaterial` enclosure on an anodized obsidian turntable (`#151923` plinth + `#9AA4B2` chamfer ring).
   - Exploded upper assembly (lifts along `+Y` on `librosa` beat drops).
   - Active micro-mechanism core (optical laser `#00E5FF`, thermal/magnetic `#FF8A00`, fault reject `#FF2A3C`, plus 2–4 crisp numeric engineering HUD badges).
3. **Audio First (`en` + `ml`):**
   - Synthesize hardware-groove `48 kHz` music stem → extract `src/beats.json` via `.agents/skills/librosa-beatsync/scripts/analyze_beats.py`.
   - Generate single-shot `gemini-3.8-flash-lite-tts` (`--lang en` and `--lang ml`) aligned cleanly to beat slots + tactile relay/servo/solenoid Foley → master to `-14.0 LUFS`.
4. **Dual Render & Verify:**
   - Verify with `webapp-testing` (`0` console/page errors, visual keyframe inspection across all 5 beats).
   - Render both `output/<slug>_en.mp4` (`?capture=1&lang=en`) and `output/<slug>_ml.mp4` (`?capture=1&lang=ml`) or shared textless render + localized Chromium caption pass, verified via `ffprobe` + `ebur128` + `read_file`.
