# Signature Brand Style Spec — **Acrylic X-Ray Machine**

An untouched, high-RPM code-rendered short-form visual identity designed for `"How did they make this?"` comment velocity and clean dual-language monetization (**English Global RPM + Malayalam Regional Monopoly**).

---

## 1. Visual Signature ("Luxury Hardware Lab Diorama")

Every video places the subject inside a **precision frosted-acrylic test enclosure on a brushed anodized turntable**, suspended inside a dark obsidian studio void — then explodes/scans the housing to reveal live optical, magnetic, and mechanical internals.

- **Canvas & Output:** `1080×1920` (`9:16`), `30 fps`, standard length **`28.00s`** (cross-platform sweet spot for IG Reels & YT Shorts).
- **Zero "AI Slop" Markers:** Never use flat gradients on backgrounds, generic white voids, comic stickmen, or uncanny human characters. Everything is sharp, beveled hardware geometry with physical light transmission.

---

## 2. Locked Studio Palette & Materials

| Role | Material & Hex / Optics |
|---|---|
| **Studio Backdrop** | Deep obsidian charcoal radial cyclorama `#080A0F` → `#121622` |
| **Turntable Plinth** | Matte bead-blasted carbon `#151923` (`metalness: 0.55`, `roughness: 0.42`) + brushed aluminum chamfer ring `#9AA4B2` |
| **Acrylic Enclosure** | `THREE.MeshPhysicalMaterial` (`transmission: 0.88`, `roughness: 0.14`, `ior: 1.49`, `thickness: 0.12`, crisp specular rim highlights) |
| **Internal Chassis** | Anodized gunmetal `#222733`, machined brass rollers `#D4A14B`, copper magnetic coils `#C86D3B` |
| **Primary Signal (Scan / Active)** | Precision Laser Cyan `#00E5FF` |
| **Secondary Signal (Thermal / Verify)** | Warm Tungsten Amber `#FF8A00` |
| **Fault / Reject Signal** | Crimson Alert `#FF2A3C` |

---

## 3. Lighting & Post-Processing (`EffectComposer`)

- **3-Point Hardware Rig:**
  - Cool overhead softbox (`#DCE8FF`) for crisp acrylic top edge glints
  - Warm tungsten rim (`#FFB46B`) kissing metallic chamfers on the rear edge
  - Dynamic interior scanner light (`#00E5FF` / `#FF2A3C`) driven by timeline state
- **Post Pipeline:** `HalfFloatType` 4× MSAA render target → `UnrealBloomPass` (tight threshold `0.85`, subtle strength `0.26` so ONLY lasers/LEDs glow) → `OutputPass`.

---

## 4. Camera Grammar & Timing (`shot-director` + `librosa`)

- **Turntable Anchor:** Subject stays centered on the rotating plinth while camera orbits cleanly (`easeOutExpo` snaps on `librosa` beats, zero sloppy drift).
- **4 Signature Moves per 28s Short:**
  1. **Turntable Reveal (`0–3.2s`):** Tight low-angle macro hero shot as object feeds into acrylic housing + top lid explodes upward on beat drop.
  2. **45° Orbit + Laser Sweep (`3.2–9.8s`):** Acrylic opacity/clip reveals optical internals while scanner plane sweeps left→right.
  3. **Exploded Mechanical Stack (`9.8–16.5s`):** Upper carriage lifts vertically (`exploded view`), revealing internal rollers/coils + numeric micro-callouts (`0.11 MM`, `UV 365NM`).
  4. **Counterfeit / Fault Test → Re-lock (`16.5–28.0s`):** Fault input triggers `#FF2A3C` crimson solenoid snap + physical trapdoor ejection, then housing locks shut on final downbeat (`0.20s // VERIFIED`).

---

## 5. Audio & Dual-Language Pipeline (`-14.0 LUFS`)

- **Score:** `124–128 BPM` minimalist percussive hardware pulse (dry sub kick, brushed metallic hi-hats, soft glass marimba).
- **`librosa` Lock:** Run `.agents/skills/librosa-beatsync/scripts/analyze_beats.py` on the music stem so housing explodes, lasers trigger, and solenoids snap on exact detected beat timestamps.
- **Tactile Hardware Foley:** Acrylic lid slide, crisp relay clicks, subtle servo whirr, laser hum, heavy pneumatic solenoid clack, glass trapdoor drop.
- **Dual-Language Output (`en` + `ml`):**
  - Single-shot `gemini-3.8-flash-lite-tts` split onto exact visual shot windows (`--lang en` crisp documentary baritone; `--lang ml` natural conversational Malayalam).
  - Universal numeric HUD callouts (`UV 365NM`, `0.11 MM`, `MAG COIL`, `0.20s`) stay baked inside the 3D scene so the base visual grammar reads globally; subtitles render natively in Chromium per `--lang`!
