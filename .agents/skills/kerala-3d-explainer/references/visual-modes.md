# Visual Formats & Production Modes (`shared/engine.js` + `shared/modes.js`)

Choose the visual mode in Stage 0 based on the reference URL — or, for original topics, based on what communicates the story fastest with crisp visual craft:

| Mode | `sceneConfig.preset` | Primary Builder (`shared/modes.js` / `lookdev.js`) | Best For |
|---|---|---|---|
| **Cartoon / Cutaway NPR** *(default)* | `'studio'` | `makeBoldExtrude` + `makeDualBubbleInstanced` + `CanvasTexture` hatches | Hardware mechanics, physics rigs, cross-section cutaways |
| **Outdoor Toon Story** | `'outdoor'` | `fetch_kenney.py` + `loadStyledGLB` + `makeCharacterCard` + `makeGroundScatter` | True stories, outdoor railways, towns, farms, Kerala yards |
| **Documentary Evidence Wall** | `'documentary'` | `buildEvidenceWallSet` + `makeEvidenceCardTexture` + red yarn curves | History, mystery, scandals, archival timeline stories |
| **One-Take Kerala Room** | `'studio'` | `buildOneTakeRoomSet` (teak desk, mullioned window, framed art, ceiling) | Everyday household objects, continuous single-take explainers |
| **Realistic PBR Cutaway** | `'pbr'` | `createPBRCutawayKit` (HDR softbox IBL, brushed/knurled/grain `roughnessMap`+`bumpMap`, `clearcoat`, transmissive glass, `makeContactShadow`, optional `dof`) | Sleek engineering hardware (turbines, GPUs, optics, actuators) without comic ink |
| **Canvas Motion / Card UI** | `'canvas'` | `buildMotionCanvasSet` + `makeUICardTexture` + animated counters/pills | Data stories, economics, app/AI promos, kinetic explainers |

## Usage Guidelines
- **Always pair modes cleanly:** Set `sceneConfig.preset` in `src/world.js` so `shared/engine.js` configures matching shadows (`4096×4096`), hemisphere sky fill, key light intensity, and fog depth automatically.
- **No rigid uniformity:** Mix `gemini-nano-banana-3` archival illustrations onto `makeEvidenceCardTexture` or framed walls in `buildOneTakeRoomSet` whenever rich editorial artwork elevates the beat beyond canvas vector primitives.
