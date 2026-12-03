# SawStop 5ms Brake — 9:16 Three.js Zack D. Films Demo

Complete `1080×1920` (`30 fps`, `14.00s`) 3D explainer built to match `../ZACK_D_FILMS_STYLE_SPEC.md`.

## Commands

```bash
# 1. Install & preview interactively (with scrub bar)
npm install
npm run dev

# 2. Build production bundle & verify 1080x1920 shots via webapp-testing (Playwright)
npm run build
python3 ~/.gemini/config/skills/webapp-testing/scripts/with_server.py \
  --server "npm run preview -- --port 4173" --port 4173 -- \
  python3 scripts/verify_scene.py /tmp/verify_frames

# 3. Synthesize voiceover + Foley SFX & master to -14.2 LUFS
python3 scripts/generate_audio.py /tmp/build_audio

# 4. Capture 420 deterministic frames & encode final MP4 with ffmpeg
python3 ~/.gemini/config/skills/webapp-testing/scripts/with_server.py \
  --server "npm run preview -- --port 4173" --port 4173 -- \
  python3 scripts/render_video.py /tmp/render_frames /tmp/build_audio/audio_master.wav output/sawstop_5ms_demo.mp4
```
