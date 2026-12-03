# Rick's Clips — 1-of-1 Three.js Style & Direction Specification

Reverse-engineered directly from 4 `@RicksClips3000` YouTube Shorts in `references/ricksclips/`:

| ID | Title / URL | Duration | Resolution & FPS | Audio Loudness | Genre / Setting |
|---|---|---|---|---|---|
| `NpRAk-5VKlo` | *Why Astronauts Can't Flush in Space* (https://www.youtube.com/shorts/NpRAk-5VKlo) | `61.20s` | `1080×1920`, `30 fps` | `-14.1 LUFS`, `LRA 1.9 LU` | Sci-Fi Physics Comedy |
| `7dGWuCeZ8Ic` | *The Prisoner Who Tunneled Into a Bank* (https://www.youtube.com/shorts/7dGWuCeZ8Ic) | `55.30s` | `1080×1920`, `30 fps` | `-14.1 LUFS`, `LRA 1.6 LU` | Heist / Absurdist Twist |
| `R-mWVMM-LAs` | *Why Samurai Feared The Flying Thunder* (https://www.youtube.com/shorts/R-mWVMM-LAs) | `59.07s` | `1080×1920`, `30 fps` | `-14.1 LUFS`, `LRA 2.4 LU` | Historical Comedy |
| `aD73kaL_PtY` | *The Instinct That Makes You Crash* (https://www.youtube.com/shorts/aD73kaL_PtY) | `59.43s` | `1080×1920`, `30 fps` | `-14.0 LUFS`, `LRA 2.5 LU` | Physics / Driving Psychology |

---

## 1. Core Hybrid Visual Formula ("2D Stickmen in Painterly Textured 3D")

Rick's Clips' unmistakable look combines **flat 2D comic-ink characters** with **full 3D textured, lit diorama environments**:

### Character Design (2D Cutout / Billboard Stickmen)
- **Proportions:** Oversized circular white head (`#FFFFFF` / warm off-white) stacked atop a compact rounded-pill / capsule torso (`~1:1.3` width-to-height), flanked by thin black ink-stroke arms and legs (`tube`/`line` width ~3–5% of head radius).
- **Thick Ink Outline:** Crisp black `3–6px` outline around head, torso, hair, hats, and held props so characters pop cleanly against any 3D backdrop.
- **2D Expressive Face Swaps:**
  - Bold black eyebrows (tilted for smug, angry, panicked, or deadpan expressions)
  - High-contrast eyes (dot pupils, wide startled white ovals, half-lids, squinting slits, or sunglasses)
  - Snappy mouth-flap shapes (`O`, smirk, open shout, grit teeth) + comic sweat drops, cheek lines, or anger veins.
- **Role Costumes:** Drawn directly onto the torso & headwear (color-coded flight suits with name tags like `"NEW GUY"`, orange prison jumpsuits, guard caps & badges, samurai armor plates).
- **3D Shadow Integration:** Characters sit on 3D floor planes and **cast real directional shadows** (`castShadow = true` via cutout `alphaTest` depth material or thin `ExtrudeGeometry` cards) so they feel physically grounded in the 3D world.

### 3D Environments & Surface Texturing
- **Painterly / Stylized-Textured 3D Sets:** Full 3D geometry with distinct color-blocked architectural surfaces and crisp procedural/painted textures:
  - *Spacecraft (`NpRAk-5VKlo`):* High-contrast black-and-white checkered floor tiles, dark gunmetal riveted hull plates with safety-orange trim, transparent curved glass cockpit canopy with starfield reflections, and glowing LED control-room consoles.
  - *Prison & Bank (`7dGWuCeZ8Ic`):* Painted cinderblock walls, barred cell doors, bunk beds, brass circular bank vault door, and a **full 2.5D underground cutaway** (street, brick shaft, layered clay/sand/gravel strata).
  - *Outdoors / Night (`R-mWVMM-LAs`, `aD73kaL_PtY`):* Rolling stylized terrain, wooden carts, flickering campfires, highway asphalt with yellow centerlines, rain streaks, and bright emissive signage (`"NO FLUSHING TONIGHT"`, `"DON'T HIT THIS TREE"`, `"OFF COURSE"`).

---

## 2. Lighting & Post-Processing (Three.js Blueprint)

- **Renderer:** `1080×1920` (`9:16`), `30 fps`, `ACESFilmicToneMapping`, `SRGBColorSpace`.
- **Dramatic Motivated Key Light + Crisp Cast Shadows:**
  - High-contrast `DirectionalLight` throwing clean **window/bar shafts (god-rays)** across prison floors (`7dGWuCeZ8Ic`), stark **orbital sunlight** with lens flare (`NpRAk-5VKlo`), or **warm orange campfire `PointLight`** against a cool navy night sky `#162136` (`R-mWVMM-LAs`).
  - Cool sky/ambient fill (`HemisphereLight`) keeping dark walls legible (`#182234`–`#28364A`) without washing out shadows.
- **Selective Bloom:** Reserved for emissive UI screens (`GO` / `NO GO` / `OFF COURSE`), space thrusters, campfire embers, lightning, explosions, and headlights (`UnrealBloomPass` with high luminance threshold).

---

## 3. Script Structure & Narrative Pacing

- **Runtime:** `55s – 61s` (`1650 – 1840` frames at `30 fps`), ~155–175 words at brisk storytelling cadence (~165–185 WPM).
- **4-Act Beat Formula:**
  1. **`0.0s–3.5s` Paradox / Consequence Hook:** Open *immediately* on an absurd rule or shocking outcome (*"If you flush the toilet on a spaceship, you'll never make it back to Earth."*; *"He dug a tunnel under his prison cell... right inside the vault of the bank across the street."*).
  2. **`3.5s–25s` Setup & Bad Decision:** Establish the rule/authority (Mission Control, prison card game/guards), then show the protagonist smugly ignoring it or sneaking around at night.
  3. **`25s–45s` Causal Mechanism ("How / Why"):** Explicit visual breakdown using 3D cutaways, cross-sections, or close-ups (*"Well, a spaceship toilet doesn't have pipes..."* → camera flies through the waste hose into frozen pee ice crystals acting as fake stars).
  4. **`45s–60s` Ironic Twist / Full-Circle Payoff:** End on a punchy twist or visual callback (stranded staring at fake stars with `"No GPS Signal"`, or guards slipping the prisoner a shovel to farm the bank cash in lunchboxes).

---

## 4. Camera Direction & Stickman Animation Rules

- **Scale Jumps (Interior ↔ Macro ↔ Aerial/Cross-Section):**
  - Rapidly pull out from a cramped bathroom to orbital Earth (`NpRAk-5VKlo`), or pull out from a cell floor into an entire underground town strata cross-section (`7dGWuCeZ8Ic`).
- **Fly-Through Transitions:** Glide the camera *through* open doorways, cell bars, cockpit glass, or down waste pipes (`00:37–00:40` in `NpRAk-5VKlo`) instead of relying solely on hard cuts.
- **Cut / Beat Density:** New visual beat or camera angle every **`1.2s – 3.0s`**.
- **Snappy Cartoon Character Motion:**
  - Use `easeOutBack` pops for character entrances, head turns, and prop reveals.
  - Keep stickmen billboarded (or Y-axis constrained toward camera) with subtle **2D-style pose snapping**, squash-and-stretch jumps, floating zero-G drift, and discrete mouth/brow swaps synced to narration syllables.

---

## 5. Subtitles & Audio Mastering

- **Subtitles:** Centered lower-third (`~74–76%` down the `1920px` frame), **1–3 words per chunk** (frequent single-word punches on comedic beats), heavy bold white `#FFFFFF` sans-serif with thick black outline + drop shadow.
- **Voiceover & Foley:**
  - Brisk, slightly wry conversational male narrator (no dead pauses).
  - Layered with upbeat/tense background underscore + punchy cartoon-cinematic Foley (toilet flush, radio crackle, whooshes, pops, shovel digs, alarm buzzers, explosions).
- **Loudness Target:** Master final mix to **`-14.0` to `-14.1 LUFS`** (`LRA 1.6–2.5 LU`, true peak `-1.8` to `-2.1 dBFS`).
