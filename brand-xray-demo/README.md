# Acrylic X-Ray Machine — Brand Demo (*How an ATM Spots Fake Cash in 0.2s*)

First production episode in the signature **Acrylic X-Ray Machine** brand style ([BRAND_XRAY_STYLE_SPEC.md](../BRAND_XRAY_STYLE_SPEC.md)), rendered via the Dual-Language Factory (`1` clean 840-frame WebGL pass → both `atm_xray_en.mp4` and `atm_xray_ml.mp4`).

## Build & Preview

```bash
npm install
npm run dev      # interactive player with EN/ML switcher + scrubber (http://localhost:5175)
npm run build
```

## Dual-Language Audio + Render Pipeline

```bash
# 1. Synthesize 124 BPM score, librosa beat grid (src/cue_map.json), Foley, & EN/ML TTS masters
../.venv/bin/python scripts/build_audio.py

# 2. Verify WebGL keyframes cleanly (0 console/page/network errors)
npm run build && npm run preview -- --port 4175 &
../.venv/bin/python scripts/verify_scene.py /tmp/brand_xray_verify

# 3. Render ONE 840-frame clean 3D pass (Metal GPU + 4 workers) + EN & ML captions → dual -14 LUFS MP4s
../.venv/bin/python scripts/render_dual.py /tmp/brand_xray_render --workers 4 --angle auto
```

Outputs:
- `output/atm_xray_en.mp4` (`1080×1920`, `30 fps`, `28.00s`, English `Charon` TTS)
- `output/atm_xray_ml.mp4` (`1080×1920`, `30 fps`, `28.00s`, Malayalam `Puck` TTS)
