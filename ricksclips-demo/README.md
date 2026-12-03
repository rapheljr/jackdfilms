# Rick's Clips Style Demo — Why You Can't Burp in Space

A `9:16` (`1080×1920`, `30 fps`, `15.00s`) Three.js WebGL Short in the style of `@RicksClips3000`, combining 2D comic-ink stickmen (`NEW GUY` and `CAPT.`) with real directional shadows inside a textured 3D spacecraft galley, a cutaway stomach chamber comparing `EARTH 1G: BURP` vs. `ZERO-G: MIXED!`, and a rocket-burp payoff.

## Scripts

```bash
# Install dependencies
npm install

# Run dev server (http://localhost:5174)
npm run dev

# Build production bundle
npm run build
```

## Audio Generation

Generates single-shot Gemini `gemini-3.8-flash-lite-tts` (`Puck`) voiceover (`en` or shot-aligned `ml` Malayalam) mixed with procedural Foley and `-14 LUFS` loudnorm mastering:

```bash
# English
../.venv/bin/python scripts/generate_audio.py /tmp/ricks_audio --voice Puck --lang en

# Malayalam (slot-aligned to the 5 visual beats)
../.venv/bin/python scripts/generate_audio.py /tmp/ricks_audio_ml --voice Puck --lang ml
```

## Playwright Verification & MP4 Render

```bash
# Start preview server in terminal 1 (or use with_server.py from webapp-testing)
npm run build && npm run preview -- --port 4174

# Verify keyframes and console/page/network cleanliness
../.venv/bin/python scripts/verify_scene.py /tmp/ricks_verify_frames

# Render 450 frames (15.00s @ 30fps) and mux mastered audio into MP4
../.venv/bin/python scripts/render_video.py \
  /tmp/ricks_frames \
  /tmp/ricks_audio/audio_master.wav \
  output/ricksclips_burp_demo.mp4
```
