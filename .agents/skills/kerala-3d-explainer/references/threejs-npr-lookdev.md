# Three.js NPR Lookdev Toolkit (Matching Reference Video Quality)

Apply these techniques to match bright, sculpted, Blender-grade stylized 3D reference Reels (instead of flat low-poly placeholders) while keeping every detail true to `scratch/ref_sheet.jpg`:

## 1. Material & Lighting Pipeline (Bright Sunlit Clay Lookdev)

- **Avoid dark crushed `MeshToonMaterial` + uniform hull scaling:** Hard discrete ramp textures flatten backfaces to near-black, and `scale.setScalar(1 + t)` distorts thin boxes and cylinders unevenly.
- **Standard Calibration (`main.js` & `toon.js`):**
  - Use `MeshStandardMaterial` (`roughness: 0.72–0.90`, low metalness `0.04` on clay/plaster/wood; `metalness: 0.35–0.75`, `roughness: 0.22–0.42` on metallic copper/steel/brass/gold) paired with a generated **`RoomEnvironment`** via `PMREMGenerator` (`scene.environmentIntensity ~0.34–0.36`).
  - Configure `renderer.toneMapping = THREE.ACESFilmicToneMapping`, `toneMappingExposure ~1.06–1.08`, `PCFSoftShadowMap` (`4096×4096` shadow map on sun key light with negative `shadow.bias` / `normalBias`). Use `sceneConfig.preset = 'outdoor'` for sunlit exteriors (strong golden key `2.15`, cool sky fill `0.42`, richer distance fog) vs `'studio'` for matte workbench cutaways.
  - Post-processing chain: `HalfFloatType` MSAA `WebGLRenderTarget` (`samples: 4`) -> `RenderPass` -> `UnrealBloomPass` (`threshold >= 1.15` so only glowing cores/signals/LEDs/coils bloom cleanly) -> `OutputPass`.

## 2. 9:16 Portrait Framing Math (`PerspectiveCamera` FOV Guard)

- Three.js `PerspectiveCamera(fov, aspect)` sets **vertical FOV**, so portrait `9:16` (`aspect = 0.5625`) horizontal FOV is narrow (`~26°–30°`):
  - For `fov = 50°`, horizontal half-width at distance `D` is `D * tan(25°) * 0.5625 ≈ 0.262 * D`.
  - To frame an interactive rig of total span `W` inside `82%` of portrait width with breathing room on left/right edges, pull medium/wide cameras back to **`D >= 2.33 * W`** (`~3.2..4.4` units for desktop/tabletop rigs), reserving tight distances (`D ~ 0.9..1.4`) strictly for intentional macro cutaways.
  - Place overhead sky props (`satellites`, `clouds`, `sun/grid nodes`) inside `y = 1.6..1.9` or tilt `lookAt.y` up so they stay below stacked title stamps (`top: 10%`) and inside frame.

## 3. Clean Silhouettes, Airfoils & High-Craft Hardware Detail

- **No `1px` `EdgesGeometry`-Only Outlines or Flat Slab Stand-Ins:** WebGL `LineBasicMaterial` hard-clamps stroke width to `1px` under Metal/ANGLE, making extruded blocks look thin and flat, and bare box slabs strip mechanical readability.
- **Expanded-Bevel Comic Stroke Helper (`makeBoldExtrude`) + Revolved Outlines:**
  - For all extruded 2D/cutaway profiles (frames, levers, brackets, rulers, tools, signage plates, custom holes), generate a twin `ExtrudeGeometry` using `bevelSize: bevel + 0.04` rendered with `MeshBasicMaterial({ color: 0x181c22, side: THREE.BackSide })` (+ optional crease `EdgesGeometry`), giving uniform `3–4px` ink contours cleanly around outer perimeters **and** inner cutouts with zero z-fighting.
  - For smooth revolved `LatheGeometry` / `SphereGeometry` meshes, apply `ShaderMaterial({ side: THREE.BackSide })` pushing along `position + normalize(normal) * uWidth` (or uniform BackSide shell when strictly spherical/axis-symmetric).
- **Kenney CC0 Background/Set Props (`fetch_kenney.py` + `loadStyledGLB`):** Assets are downloaded on demand (gitignored under `public/assets/kenney/<slug>/`) — run `python shared/fetch_kenney.py <pack-slug> --filter <name>` (e.g. `nature-kit`, `furniture-kit`, `city-kit-suburban`) to extract only the `.glb` models needed for the shot, then load via `await loadStyledGLB('/assets/kenney/<slug>/<model>.glb', opts)` from `shared/lookdev.js` (`createWorld` is async-safe in `shared/engine.js`). Always keep Kenney kits for background sets/furniture/vehicles/foliage and pass `colorMap` + `outlineWidth` so materials recolor to the Kerala studio palette with uniform ink outlines; never use raw stock props for hero mechanisms or cutaways.
- **Rounded & Sculpted Primitives (`roundedBox` / `ExtrudeGeometry`):**
  - Build enclosures, walls, table planks, chairs, and housings using `RoundedBoxGeometry`.
  - Sculpt organic or aerodynamic profiles (fan/propeller blades, leaves, petals, bird/plane wings, valves, levers, handles) with `ExtrudeGeometry` bezier shapes. **Euler `'XYZ'` Pitch Invariant:** When duplicating a symmetrical opposite part with `rotation.y = Math.PI`, keep its local `rotation.x` twist angle the **same sign** as part 1 so mirrored blades/wings/vanes angle identically!
- **Cross-Sections, Micro-Detail & Open-Window Cutaways:**
  - Paint crisp `512×512` `CanvasTexture` detail decals (`maps, floor tiles, circuit silkscreen, warning plates, biological membranes, clocks, meters, LCD displays`).
  - Layer small physical 3D accents on hero props (fasteners, valves, dials, SMD electronics, gears, veins/organelles, rivets, masonry courses) rather than leaving bare box silhouettes.
  - **Open-Window Cutaways:** Instead of keeping outer shells closed over internal animations, cleanly drop/hide the front casing or lid during macro beats (`outerCover.visible = false`) and move obscuring parts clear so internal mechanisms — e.g., heart valves, engine pistons, water turbines, coils + magnets, MEMS resonators, or gears — read unmistakably.
  - **Pre-Cut Workpiece Rule:** Never stack pre-separated cut fragments on top of an already carved inner core (causes visible seams/z-fighting). Show one seamless intact object before a split/cutaway beat, then swap in the carved interior + outward-moving slices cleanly alongside thin dashed guide strips (never opaque solid slabs).

## 4. Universal Character & Hand Rig Patterns (`character.js`)

- **Expressive Face:** Sculpt layered eyes (almond sclera, colored iris, pupil, bright white specular catchlight dot) with articulated upper-eyelid hemispheres for blinks/squint/fatigue and capsule eyebrows cleanly offset from the skull surface.
- **No Hair Clipping / Grey Rim Artifacts:** Place hair dome radius strictly outside cranium radius (e.g. `0.352` over `0.32`), omit BackSide outlines on clipped hair sections, and use high matte roughness (`roughness: 0.94, metalness: 0.0`).
- **Articulated Reaching Hands, Wardrobe Variants & 2D-in-3D Inked Billboard Cast (`makeCharacterCard`):** When a shot calls for close hand interaction (pressing a switch, turning a valve/tap, flipping a breaker, pushing a controller stick, holding coins/tools), build a wrist sleeve + cuff, palm, thumb, and curled fingers gripping the prop; dress characters in everyday shirts, *kasavu mundu*, casual trousers, or local uniforms matching the setting. For rapid background/storytelling crowds or side commentators (`PEOPLE` layer), spawn thick-outlined 2D-in-3D character cards via `makeCharacterCard()` in `shared/lookdev.js` (`setExpression('neutral'|'shocked'|'happy'|'angry'|'blink')`) + `makeGroundScatter()` for dense courtyard grass/foliage scatter.

## 5. Topic-Agnostic Visual Mechanics & Vector VFX Toolkit

- **Continuous Flow & Motion Vectors (`CatmullRomCurve3` + `TubeGeometry`):**
  - Build curved clockwise/counter-clockwise orbital arrows (`cyan` vs `orange`), reaction/torque rings (`red`), straight thrust/pressure/supply arrows, glowing traveling pulse spheres along vessels/pipes/wires/routes (`curve.getPointAt(u)`), expanding signal rings, and translucent `ConeGeometry` sensor/light/radar cones (`depthWrite: false`).
  - Always parent tilted sub-assemblies cleanly into an isolated `Group` (e.g., chair backrests, hinged lids, swing gates) before applying `rotation.x` so bases/legs stay flush with ground level.
- **Dual-Layer Instanced VFX Bubbles & Clouds (`gas / combustion / smoke / foam / fizz`):** Never substitute plain un-outlined spheres or faint additive bloom alone where the reference uses crisp graphic particles. Spawn a paired **color-core `InstancedMesh`** + slightly larger **`BackSide` dark-ink hull `InstancedMesh`** sharing transforms each frame, alongside starburst spike meshes for sparks/impacts and **`pixelfx`** sprites when 2D animation fits.
- **Procedural Canvas Textures, Shaders & Cutouts (`toon.js` / `textures.js`):** Paint crisp procedural `CanvasTexture` surfaces (teak planks, diagonal cutaway metal/polymer/brass hatches, interlocking brick *muttam*, plastered laterite walls, Athangudi mosaic mats/dhurries, woven cane, Mangalore tiles, signage, dials/meters) cleanly offline — or bundle **`gemini-nano-banana-3`** transparent PNG/layered SVG artwork in `public/textures/` for ornate murals, signage, and foliage cutouts. Add **`threejs-shaders`** (`onBeforeCompile` / custom `ShaderMaterial`) for shimmering heat-haze, animated river ripples, plasma cores, or subtle rim accents.

## 6. Authentic Kerala Environment Grammar & Loop Invariant

- **Interior Stages:** Warm cream plastered walls (`CanvasTexture`), teak skirting + **framed Kathakali / Kerala art**, window opening overlooking live exterior greenery + sky, wood/cane furniture with cushions & chai cup props, high-contrast **Athangudi patterned floor tiles / cotton *dhurrie* mat** (great for spatial/optical tracking beats), and **an explicit ceiling plane** so upward camera tilts never show empty void.
- **Exterior Kerala Courtyards & Landscapes:** Vertical gradient shader sky dome, cloud clusters, **3-tier Western Ghats hills**, interlocking terracotta brick patio (*muttam*), lush **slender clustered grass blades** (`700+` slim `ConeGeometry(0.018, 0.16, 3)` instances — avoid chunky fat spikes), **laterite-and-plaster pillared compound walls (`മതിൽ`)** with terracotta coping, stepped **Tulasi Thara (`തുളസിത്തറ`)**, brass ***uruli* (`ഉരുളി`)** bowl, **teak & woven cane veranda chairs (`ചാരുക്കസേര`)**, Mangalore-tiled courtyard homes with mullioned windows + outdoor split-AC unit, plus swaying coconut palms and tropical shade trees.
- **Strict Seamless Loop Invariant (`frame_0000 === frame_last`):** Drive every continuous ambient motion (palms, clouds, fans, waves) with an exact integer multiple of `2π / DURATION` (`loopPhase = (t / DURATION) * Math.PI * 2 * k`), and smoothly restore temporary foreground/background props back to their `0.00s` pose and scale by `t = DURATION`.
