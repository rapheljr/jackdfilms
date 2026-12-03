# Treatment — *Why 24?* (Swiss Motion Graphics × Librosa Beat-Sync)

- **Format:** `1080×1920` (`9:16` vertical Short), `60 fps` capture (`24 fps` film cadence simulated authentically inside the grid for direct comparison!), `~24.0s`
- **Style:** Lemo Opuscar — **Swiss Motion Graphics** (`swiss-motion`), strictly governed by modular grid snaps, `cubic-bezier(0.7, 0, 0.2, 1)` ease (plus linear *Exception* curve), zero gradients, zero shadows, zero particle blur, single signal colour `#E30613` on `#F2F0EA` paper and `#111111` ink.
- **Audio Engine:** Procedural percussion + dry print-press Foley + Gemini TTS (`Charon` / crisp baritone), analyzed via `librosa` (`beats.json`) so every snap, wipe, knife cut, and rotation lands directly on a real detected beat transient.

---

## 1. Three Candidate Structures

1. **Chronological History (1895 → 1927 → 2012):** Year-by-year timeline scrolling down the screen. *Rejected:* too textbook and passive; fails to use the Swiss grid as an active physical mechanism.
2. **Countdown From 60 to 16:** Rapidly eliminating frame rates down to 24. *Rejected:* front-loads the gimmick before the audience understands *why* 24 survived.
3. **Rule → Break → Proof (CHOSEN):** Open on an impossible `12`-cell jittering grid (`12 FPS`), tighten into a `24`-cell temporal grid built *for sound*, rotate 90° so the image grid literally becomes an optical soundtrack waveform, then introduce one **signal-red linear Exception** (`60 FPS` hyper-smooth bar) that breaks the film cadence and gets **knife-cut** out—leaving `24` locked on the final downbeat. *Why chosen:* Every formal Swiss move (grid-as-meaning, knife cut, 90° rotation, scale contrast, off-grid exception) is the story itself.

## 2. Logline & Arc

- **Logline:** Cinema didn't pick 24 frames per second for beauty—it picked it to stop tearing perforated film and give sound enough inches per second to speak.
- **Setup (0.0–6.5s):** At 16 frames a second, motion stutters like a cranked toy; silent cinema survives, sound fails.
- **Turn (6.5–17.0s):** Engineers stretch the strip 90° into 24 cells per second—the exact minimum speed where an optical soundtrack stops muddying speech.
- **Resolution / Ending (17.0–24.0s):** Modern 60 FPS arrives as the sleek, unsnapped signal-red Exception; one guillotine knife cut slices it away, locking back onto 24 on the paper spread.

## 3. Benchmark

- **Learn from (grammar only):** 1960s Zurich typographic programmes (Karl Gerstner / Josef Müller-Brockmann) for stark black-on-cream asymmetric tension, oversized numerals anchored optically flush-left, and strict rule weights; modern rhythmic print reels (Experimental Jetset) for beat-locked frame jumps.
- **Do not take:** Any existing poster geometry, concentric circles, Helvetica/Akzidenz font files, or institutional titles. Self-hosted **Archivo** / **Inter** weights only.

## 4. Shot List (9:16 Vertical Grid: 6 Columns × 12 Rows)

| Shot | Time | Framing & Angle | Camera Move | Duration | Purpose / Why |
|---|---|---|---|---|---|
| 1 | 0.00–2.40s | Extreme scale close-up on giant `16` + 16-cell strip | Hard locked frame; step-snaps on librosa beats `1..4` | 2.40s | Hook in <2.5s: show silent-era choppy motion visually. |
| 2 | 2.40–6.40s | Full vertical spread: `1895–1926` programme rules on upper 4 rows, stepped `16` runner below | Vertical snap-scroll up one baseline grid module | 4.00s | Establish hand-cranked variability and human persistence of vision threshold. |
| 3 | 6.40–10.80s | Tight push into audio waveform slot inside 1 cell (`SOUND BAR`) | Eased punch-in zoom on librosa peak | 4.40s | Reveal bottleneck: sound waves printed on film smear below 18 in/s. |
| 4 | 10.80–15.20s | **Signature Move:** Full `24`-cell spread **rotates 90°** and locks | 90° rotation on beat, holds still before labels wipe in | 4.40s | Filmstrip grid turns sideways into an optical sound-track ruler (`24 CELLS = 456 MM/S`). |
| 5 | 15.20–20.40s | Split spread: crisp black `24` stepped blocks vs. `#E30613` linear `60 FPS` bar gliding continuously across gutter | Hard pan right by 1 column, then hold for collision | 5.20s | **The Exception:** un-snapped 60 FPS glides linearly while 24 steps percussively; knife cut severs 60 FPS. |
| 6 | 20.40–24.00s | Wide pull-out to clean 6×12 paper programme: single `24` numeral, `16` knife-cut trace, signal dot centered | Pull-out snap on final beat + 0.5s deadpan rest | 3.60s | Bookend ending: everything reduces back to `24` locked cleanly on grid. |

## 5. Beat Sheet & Cue Map (~130 BPM Precision Pulse)

Target tempo: **128 BPM** (`1 beat = 0.46875s`, `1 bar = 1.875s`, `16 bars ≈ 30s` or `12.8 bars = 24.00s`).
Exact cut points will snap dynamically to **detected `beats.json`** timestamps output by `librosa` (`analyze_beats.py`) on the generated score!

- **Bars 1–2 (`~0.0–3.75s`):** Dry woodblock/rimclick + crisp kick on `1` and `3`. Numeral `16` snaps across grid.
- **Bars 3–4 (`~3.75–7.50s`):** Marimba / plucked pulse enters on off-beats (`half_beats`), representing erratic hand-crank tempo.
- **Bar 5 Break (`~7.50–9.38s`):** **Hard silence drop** for 1 beat before Shot 3 sound-track bottleneck reveal -> deep sub thump + guillotine click.
- **Bars 6–8 (`~9.38–15.00s`):** Full minimalist driving grid (kick + marimba + dry paper tick on 16ths) during the **90° rotation** (`Shot 4`).
- **Bars 9–10 (`~15.00–18.75s`):** Drums drop out briefly -> pure **sine glide** tracks the `#E30613` 60 FPS *Exception* moving linearly across the screen; then **guillotine snick + near-silence** (`Shot 5` knife cut).
- **Bars 11–12.8 (`~18.75–24.00s`):** Full tight percussive cadence returns cleanly onto `24`, ending on one dry letterpress stamp thud on the final downbeat.

## 6. Sound Design Table

| Section | Ambience Bed | Main Foley (from `EV`) | Music State |
|---|---|---|---|
| Hook (0–2.4s) | Dry room tone (`-42 dB`) | Typewriter carriage + mechanical film click | Kick + crisp rim click |
| Cranking (2.4–6.4s) | Faint projector tick | Paper slide + numeral thunk on grid snaps | Stepped marimba ostinato enters |
| Bottleneck (6.4–10.8s) | Near-silence drop -> muffled lowpass | Muffled tape smear + ruling pen zip | Drums drop 1 beat -> tight pulse |
| 90° Turn (10.8–15.2s) | Paper hiss | Mechanical lock clack on 90° settle | Full percussive minimal ostinato |
| Exception (15.2–20.4s) | Clean tone | Continuous sine glide + razor guillotine snick | Percussion mutes for sine exception |
| Lock `24` (20.4–24.0s) | Clean silence tail | Stamp thump on final `24` | Tight unison cadence -> clean stop |

## 7. Type & Subtitle Design

- **Font:** Self-hosted `Inter` / `Archivo` (from system or Google Fonts OFL downloaded locally into `fonts/`).
- **Subtitles (Swiss In-Grid Captions):** Flush-left caption strip anchored strictly inside grid columns `1..5` along the lower horizontal rule (`1 px` `#111111` rule above, clean cream pill backing `#F2F0EA` so type never collides with black bars), **clip-revealed upwards from baseline** on word/phrase timings, held `>= 1.8s` per cue. Export `subtitles_en.srt` alongside burned-in captions.
