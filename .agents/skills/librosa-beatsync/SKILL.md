---
name: librosa-beatsync
description: Extract exact tempo, beat timestamps, downbeats, and RMS energy peaks from music or audio tracks using librosa so video cuts, camera punches, kinetic typography, and Foley land on the beat. Use whenever creating beat-synced videos, music-driven Shorts, or aligning animations to an audio file.
---

# Librosa Beat-Sync

Analyze any `.wav`, `.mp3`, or `.m4a` track and emit exact beat timestamps, half-beats, onsets, and RMS drops as JSON so HTML/WebGL timelines, Remotion compositions, or FFmpeg cuts lock directly onto musical transients.

## Usage

```bash
.venv/bin/python \
  .agents/skills/librosa-beatsync/scripts/analyze_beats.py \
  path/to/audio.wav \
  --out beats.json
```

## Output Schema (`beats.json`)

- `duration`: total duration in seconds
- `tempo_bpm`: estimated global BPM
- `beats`: list of beat timestamps in seconds (`[0.95, 1.42, ...]`)
- `half_beats`: interpolated off-beat subdivisions (`beats[i]` midpoints)
- `onsets`: sharp transient onset timestamps (`librosa.onset.onset_detect`)
- `peaks`: top RMS energy peaks separated by at least `--min-peak-gap` seconds
- `energy_curve`: normalized 20 Hz RMS envelope sampled for driving visual reactivity

## Timeline Integration Pattern

1. Generate music or audio stem first (or load reference track).
2. Run `analyze_beats.py` to produce `beats.json`.
3. Import `beats.json` into `timeline.js` / Remotion props and snap shot cuts, scale punches, shader pulses, and Foley hits to `beats` / `onsets`.
