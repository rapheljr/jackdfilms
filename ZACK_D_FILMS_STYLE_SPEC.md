# Zack D. Films — 1-of-1 Three.js Style & Direction Specification

Reverse-engineered directly from 4 public `@zackdfilms` Instagram Reels in `references/`:

| ID | Source URL | Duration | Resolution & FPS | Audio Loudness | Topic / Sub-genre |
|---|---|---|---|---|---|
| `DgbHKTRhVBB` | https://www.instagram.com/zackdfilms/reel/DgbHKTRhVBB/ | `28.40s` | `1080×1920`, `29.97 fps` | `-14.1 LUFS`, `LRA 2.7 LU` | Medical / Anatomical Explainer |
| `Dga5UNhBp7w` | https://www.instagram.com/zackdfilms/reel/Dga5UNhBp7w/ | `27.49s` | `1080×1920`, `29.97 fps` | `-14.2 LUFS`, `LRA 1.8 LU` | True-Event / Science Story |
| `DgarmOMh5uO` | https://www.instagram.com/zackdfilms/reel/DgarmOMh5uO/ | `24.76s` | `1080×1920`, `29.97 fps` | `-14.2 LUFS`, `LRA 2.4 LU` | Mechanical / Physics Explainer |
| `DgaXJG8lzVM` | https://www.instagram.com/zackdfilms/reel/DgaXJG8lzVM/ | `78.81s` | `1080×1920`, `29.97 fps` | `-14.2 LUFS`, `LRA 3.0 LU` | Suspense / Narrative Horror |

---

## 1. Script & Narrative Architecture

### Cold Hook (0.0s – 2.5s)
- **Zero preamble:** Never open with greetings, questions, or setup fluff. Start *in media res* on the core action or anomaly on frame 1:
  - *"She poured the mercury onto the chess table..."* (`Dga5UNhBp7w`)
  - *"A piece of your skull is removed before the doctor cuts open your abdomen..."* (`DgbHKTRhVBB`)
  - *"As the chainsaw slips, hits your leg, and tears through the outer fabric..."* (`DgarmOMh5uO`)
  - *"Her reflection blinked, but she hadn't."* (`DgaXJG8lzVM`)
- **POV Voice:**
  - **2nd-person (`"your skull"`, `"hits your leg"`)** for medical/mechanical explainers to maximize visceral immediacy.
  - **3rd-person (`"she"`, `"her"`)** for character-driven stories or suspense shorts.

### Causal Chain Structure
- **Explainer arc (24–30s):**
  1. **0–3s Hook Action:** Immediate visual event + premise.
  2. **3–12s Escalation / Mechanism:** Step-by-step physical cause and effect (e.g., mercury evaporates → inhaled → nausea; brain swells → pushes skull → bone removed).
  3. **12–22s Micro-Detail / Climax:** Macro cutaway or physical proof (e.g., blood vessels feeding the skull flap under skin; Kevlar threads jamming the chainsaw sprocket).
  4. **22–28s Payoff / Resolution:** Final consequence or closure (banned from tournament; skull flap placed back; user avoids serious injury).
- **Narrative arc (60–80s, e.g. `DgaXJG8lzVM`):** Escalating daily beats marked by 3D flip-calendars (`WED` → `THU` → `FRI` → `SAT` → `SUN`), shifting from subtle uncanny anomaly to physical proof and role-reversal twist.

---

## 2. Visual Aesthetic & Three.js Rendering Pipeline

### Renderer & Color Management
- **Canvas & Aspect:** `1080×1920` (9:16 portrait), `devicePixelRatio` capped cleanly for crisp export, `29.97` or `30 fps` deterministic frame stepping for video capture.
- **Tone Mapping:** `THREE.ACESFilmicToneMapping` with balanced exposure (`1.0–1.15`) and `SRGBColorSpace` output so skin, surgical whites, and saturated walls never clip or wash out.
- **Post-Processing:** Keep the base render razor-sharp and clinical. Reserve subtle **selective bloom** (`luminanceThreshold > 0.9`, low intensity) *strictly* for diegetic VFX overlays (glowing arrows, toxic vapor, X-ray organs, timer digits)—never blur the whole scene.

### Set Design & Color Blocking ("Clinical Diorama")
- **Uncluttered Diorama Staging:** Build only the immediate room corner, table, or terrain patch needed for the camera frustum. Avoid noisy background props.
- **High-Separation Backdrop Palette:**
  - Explainer rooms use clean, saturated matte/semi-gloss walls that pop subjects forward on mobile screens:
    - Clinical medical blue (`#6AB2E8`–`#8EC5F0` sky/backdrop in `DgbHKTRhVBB`)
    - Saturated teal-blue (`#176B94`) paired with deep burgundy/crimson accent wall (`Dga5UNhBp7w`)
    - Bright cyan outdoor sky (`#18C4F0`) over high-contrast grass and wood (`DgarmOMh5uO`)
    - Cobalt-blue ceramic bathroom tiles with dark grout + warm wood trim (`DgaXJG8lzVM`)
- **In-World Branding Easter Egg:** Place subtle `"ZACK D FILMS"` text decals on one diegetic prop or garment texture per short (e.g., chest of t-shirt, chainsaw guide bar, upper wall corner).

### PBR Material Signatures
Use `MeshStandardMaterial` / `MeshPhysicalMaterial` with clear roughness contrast between materials:
- **Skin & Flesh:** Soft matte-to-satin (`roughness: 0.45–0.65`, subtle `sheen` or subsurface warmth); anatomical cutaways contrast glossy wet viscera/brain sulci (`roughness: 0.15–0.28`, `clearcoat: 0.6–0.9`) against matte cream skull bone (`roughness: 0.75`).
- **Hero Metals & Liquids:**
  - Liquid mercury / surgical steel: `metalness: 0.95–1.0`, `roughness: 0.05–0.15`, strong environment map reflections (`PMREMGenerator` studio HDRI).
- **Fabrics & Fibrous Layers:**
  - Coarse woven orange chaps (`DgarmOMh5uO`): pronounced procedural normal/bump weave + high roughness (`0.85`), revealing bright white synthetic Kevlar strands (`TubeGeometry` / instanced curves) underneath.
- **Architectural Surfaces:** Glossy ceramic tiles (`roughness: 0.12–0.25`) vs. matte painted drywall (`roughness: 0.85–0.92`) and varnished wood (`roughness: 0.35–0.5`).

---

## 3. Lighting Design

### Standard Explainer Lighting (High-Key Clinical Studio)
Used in `DgbHKTRhVBB`, `Dga5UNhBp7w`, and `DgarmOMh5uO`:
1. **Broad Overhead Key:** Soft `DirectionalLight` or rectangular `RectAreaLight` overhead/45° front-top (mimicking surgical panels or ceiling LED troffers), `castShadow = true` with soft PCF shadow maps (`2048×2048`, tight shadow camera frustum around the hero subject).
2. **Bright Ambient / Hemisphere Fill:** `HemisphereLight` (cool sky tint, neutral warm ground bounce) at `0.55–0.85` intensity so shadow sides remain 100% legible on small phone screens.
3. **Specular Environment Map:** Studio light-box `PMREMGenerator` environment so wet organs, metallic instruments, and liquid droplets catch crisp white highlights.

### Suspense / Horror Lighting (`DgaXJG8lzVM`)
- **Motivated Practical Fixture:** Emissive bathroom vanity tube light above the mirror (`RectAreaLight` / `SpotLight` downward) paired with cool blue exterior moonlight (`#2A6FB8`) casting window-pane gobo shadows across the tiled wall.
- **High-Contrast Rim:** Cool/warm rim light separating hair and shoulders from dark corners.

---

## 4. Signature Diegetic 3D VFX & Cutaway Language

Zack D. Films **never** cuts away to flat 2D slides; explanations are rendered directly inside the 3D world:

1. **Multi-Layer Cutaways:**
   - Animate peel-backs, cross-sections, or depth-masked layers directly on the hero mesh (e.g., skin → skull bone → translucent dura → pulsing brain; outer orange fabric → white mesh → long fiber bundle → base layer).
2. **Color-Coded Emissive Indicators:**
   - **Danger / Impact:** Concentric pulsing red/magenta rings on contact (`DgarmOMh5uO`), red gear highlight before jam.
   - **Motion / Pressure Vectors:** 3D extruded glowing arrows (`pink` for outward brain pressure, `mint green` for pressure relief or chain travel direction `<<<`).
   - **Success / Lock / Safe State:** Bright green outline + 3D metallic padlock icon + floating digital timer (`00:06`) (`DgarmOMh5uO`).
   - **Physiological / Ghost Highlights:** Translucent glowing blue heart beating over chest; glowing yellow/pink silhouette flashes to emphasize visual clues (*"same clothes"*, *"same hair"*, *"scratching neck"* in `DgaXJG8lzVM`); soft volumetric toxic-green vapor trails entering nostrils (`Dga5UNhBp7w`).
3. **Physicalized 3D Time & UI Props:**
   - **3D Flip-Calendar:** Floating spiral-bound desk calendar whose pages peel/fly off in 3D space (`February` → `March` → `May`; `WED` → `THU` → `FRI` → `SAT` → `SUN`) to signify time jumps.
   - **Diegetic Floating Text:** 3D/billboard text pops directly in scene space (`Tap`, `Let me out!`) synchronized with sound cues.

---

## 5. Camera Direction & Editing Rhythm

Apply these rules alongside the `shot-director` skill:

- **Never Lock a Static Camera:** Every shot carries intentional kinetic energy—slow macro push-ins, orbital sweeps around a table/mirror, or vertical crane rises.
- **Shot-to-Beat Density:** Cut or whip-move every **1.0s – 2.5s** in explainers, timed strictly to each spoken clause.
- **Macro ↔ Wide Contrast:** Alternate between:
  - **Extreme Close-Up / Macro (20–35° narrow FOV or close dolly):** Millimeter mercury beads, scalpel incision edge, individual chainsaw teeth snagging Kevlar fibers, capillaries growing into a bone flap.
  - **Medium / High-Angle Establishing (45–55° FOV):** Two players at a chess table, surgical OR table, bathroom mirror two-shot.
- **Whip-Pan / Motion-Blur Transitions:** Use fast eased camera whips (`0.15s–0.25s` cubic/expo ease + directional blur or fast FOV/position sweep) to snap from one room/subject to the next without jarring jump cuts.
- **Easing Curves:** Use `easeInOutCubic` for clinical camera dollies/orbits; `easeOutExpo` for snappy impact zooms and whip arrivals.

---

## 6. Subtitles & Audio Mastering Spec

### Burnt-In Subtitles
- **Placement:** Horizontally centered, positioned at **~74%–78% down the frame** (above Instagram Reels / YouTube Shorts bottom caption UI).
- **Typography:** Heavy/Bold geometric sans-serif (e.g., Inter Bold / Montserrat Bold / Arial Rounded Bold), **white `#FFFFFF` fill**, crisp **black outline/stroke (`3–5px`) + soft drop shadow**, no background pill/box.
- **Pacing:** **1–4 words per chunk** (1–2 short lines max), popping cleanly on each spoken beat with zero fade lag.

### Voiceover, SFX & Mastering
- **Narration:** Dry, articulate, mid-low male narrator, steady brisk cadence (~150–170 WPM), tight breath removal (no dead pauses).
- **SFX Layering:** Every visual event gets an immediate micro-Foley hit (vial snap, chess clack, scalpel slice, suture zip, calendar page flip, chainsaw teeth/jam click, padlock clink, mirror tap, whip whoosh).
- **Loudness Target:** Master final mix to **`-14.1` to `-14.2 LUFS`** integrated loudness with tight dynamics (**`1.8–3.0 LU` LRA**, true peak `≤ 0.0 dBFS`).
