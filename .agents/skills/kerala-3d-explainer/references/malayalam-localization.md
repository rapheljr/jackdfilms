# Kerala Malayalam Localization Guide (Any Topic)

## 1. Core Localization Principles

Viewers spot literal machine translations and Western lifestyle holdovers immediately. Adapt every explainer topic so both the **spoken voiceover** and the **3D background world** feel authentically Malayali:

1. **Use Everyday Kerala Terms Over Literal / Textbook Coinages:**
   - Technical, mechanical, medical, financial, civic, or hardware nouns widely spoken in English across Kerala should stay in familiar transliterated Malayalam rather than awkward literal phrases:
     - *Electrical/Grid:* **`സ്റ്റെപ്പ്-അപ്പ് / സ്റ്റെപ്പ്-ഡൗൺ ട്രാൻസ്‌ഫോർമർ`** (not *booster* / *grey box*), **`എം.സി.ബി`** (not *breaker*), **`ഗ്ലാസ് ഇൻസുലേറ്ററുകൾ`**, **`സ്റ്റീൽ ടവറുകൾ`**, **`ഡാം ഷട്ടർ`**, **`അയൺ ബോക്സ്`**, **`വയർ`**, **`പ്ലഗ് / സോക്കറ്റ്`**.
     - *Electronics/Robotics/Everyday Tech:* **`ഫ്രെയിം`**, **`പ്രൊപ്പല്ലർ`**, **`മോട്ടോർ`**, **`കോയിൽ`**, **`കാന്തം`**, **`ബാറ്ററി`**, **`സ്പീഡ് കൺട്രോളർ / ഇ.എസ്.സി`**, **`ഫ്ലൈറ്റ് കൺട്രോളർ / ബ്രെയിൻ`**, **`ജൈറോസ്കോപ്പ്`**, **`ചിപ്പ്`**, **`ജി.പി.എസ്`**, **`സിഗ്നൽ`**, **`ക്യാമറ`**, **`സെൻസർ`**, **`സർവർ`**, **`ലോൺ / പലിശ`**, **`ഇമ്മ്യൂൺ സെൽ`**.
2. **Match Local Idiom & Action Phrasing:**
   - Replace literal word-order phrasing with how things are actually said in a Kerala home or yard (`"ഒരേ പ്ലഗ്ഗിൽ കുത്തിയാൽ"` instead of `"ഒരേ കമ്പിയിൽ കുത്തിയാൽ"`, `"തേഞ്ഞുതീരുന്ന ബ്രഷുകളൊന്നുമില്ല"` instead of textbook motor jargon, `"നിറയെ ഡിസൈനുകൾ"`).
3. **Preserve Simple Causal Storytelling & Metaphor:**
   - Keep physical intuition accessible before naming jargon (e.g., *push/pressure* before *voltage*, *fidget spinner* spin reaction before *counter-torque*, *board too heavy* before *X-frame*), then reveal **`"ഇതാണ് <Concept>."`** cleanly at a beat-snapped stamp.
   - Keep tense consistent across sequential invention/explanation beats (`വെച്ചു`, `കെട്ടി`, `മാറ്റി`).

## 2. Mandatory Cultural Prop Audit (Replace Western Holdovers)

Always verify every background prop and surface in `verify_sheet.jpg` against a real Kerala home before final render:

| Reference Western Holdover | Replace with Kerala Equivalent | Functional Parity Preserved |
|---|---|---|
| Wood picket backyard fence | Plastered & exposed laterite **compound wall (`മതിൽ`)** with pillared bays & clay-tile coping | Clear backyard perimeter horizon |
| Weber round kettle BBQ grill | Stepped **Tulasi Thara (`തുളസിത്തറ`)**, terracotta planters, or brass ***uruli* (`ഉരുളി`)** | Courtyard corner silhouette anchor |
| US red Adirondack lawn chairs | Nilambur **teak & woven cane veranda chairs (`ചാരുക്കസേര`)** with terracotta cushions | Warm outdoor furniture color pop |
| US clapboard siding house | Cream plastered Kerala home with **Mangalore terracotta gable roof**, mullioned windows & exterior AC unit | Sunlit domestic backdrop |
| Retro hexagon Western rug | **Athangudi mandala patterned floor tiles** or woven **cotton *dhurrie* (`ജമുക്കാളം`)** + framed Kathakali wall art | High-contrast floor tracking features (e.g., optical flow) |
| Suburban concrete sidewalk | Interlocking terracotta paver ***muttam*** + lush clustered grass tufts + coconut palms | Warm foreground patio contrast |

---

## 3. Voice Synthesis (`gemini-3.8-flash-tts`)

- **Model:** Always default to **`gemini-3.8-flash-tts`** for Malayalam explainers; it handles both Malayalam cadence and embedded English technical terms far more naturally than lite variants.
- **API Settings:** `http_options=types.HttpOptions(api_version="v1beta", timeout=90_000)` with a `signal.alarm(95)` safety timeout; voice `"Puck"` works cleanly for lively male storytelling narration.
- **Batching:** Group beats into 1–2 API calls joined by `" ... ... "` with speech metadata:
  `"brisk, clear, energetic Malayalam explainer YouTube Shorts narrator, friendly storytelling pace, distinct short pause at each ellipses separator"`.
- **Speed Adjustment:** Keep `VO_TEMPO` gentle (`1.08–1.18` via `ffmpeg atempo`) so clarity never degrades while fitting tight reel pacing.

---

## 4. Fonts, Stacked Overlays, Badges, Counters & Subtitles

- **Local Fonts (`index.html`):**
  - Display headings, badges & numeric gauges: `Fredoka` (`font-weight: 700`).
  - Malayalam captions & subtitle pills: `AnekMalayalam` with `NotoSansMalayalam` fallback (`font-weight: 800`, `-webkit-text-stroke: 11px #111420`, `paint-order: stroke fill`, `text-shadow: 0 5px 0 #111420`).
- **Vertical UI Safe Zones (`1080×1920`, zero overlap):**
  - **`#badge-top` (`top: 6.5%`):** Compact rounded pill for speed/mode states (`>> FAST TRIM`, `⏱ SLOW MOTION`).
  - **`#stamp-wrap` (`top: 10%`):** Top `"the"` qualifier, large `#ffb830` English concept word (`white-space: pre-line`, `.stamp-main.compact` at `82px` / `-webkit-text-stroke: 14px` for labels ≥ 9 characters), and bottom Malayalam pill (`#ffd166` border). Keep centered hero props slightly lower than `top: 10%` or pull camera slightly wider when sky props sit overhead.
  - **`#counter-float` (`top: 15.5%`):** High-impact animated numeric readout (`8,000 TIMES/SEC`) counting cleanly alongside action beats.
  - **`#power-hud` (`top: 29.5%`):** Concise 2-row 10-cell meter HUD (`voltage` / `current`, `GYRO Hz` / `MOTOR ADJ`), keeping labels ≤ 10 chars inside `~160–170px` `.hud-label`.
- **Word-Group Pop Subtitles (`#subtitle-wrap`, `bottom: 18%`):** Group adjacent words up to `~18` characters and distribute durations linearly by character weight across each placed slice (`src/cue_map.json`).
