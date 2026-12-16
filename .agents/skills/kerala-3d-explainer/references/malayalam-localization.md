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

## 3. Content-Driven Voice Synthesis (`gemini-3.8-flash-tts`)

- **Model & Voice Choice (Never Blindly Hardcode One Default Preset):** Always use **`gemini-3.8-flash-tts`** for Malayalam explainers, but do **not** default blindly to `Puck` on every Reel. Read the saved channel brand voice in `../channel_voice.json` (`JackdFilms Kerala Host v1`) by default for flagship brand explainers, choose another preset (`Puck`, `Kore`, etc.) when contrast fits the topic, or run `../scripts/design_channel_voice.py` (`client.voices.create()`) to design new personas.
- **API Settings:** `http_options=types.HttpOptions(api_version="v1beta", timeout=90_000)` with a `signal.alarm(95)` safety timeout; pass tone and delivery direction in `annotations` (`{"type": "speech_metadata", "style": ...}`), keeping `text` strictly as the verbatim transcript.
- **Tailor Style Prompt to Topic & Beat (Never Copy One Fixed String):** Choose the narrative voice and per-turn `style` prompt from the content's genre and emotional arc:
  - *Hardware / How-It-Works:* `"crisp, curious, upbeat Malayalam tech explainer, clear articulation of English loanwords"`
  - *Narrative / Moral Skit:* Multi-turn `content` items in `input` pairing distinct `style` annotations across beats (e.g., `suspenseful hook` → `furious boss voice acting` → `calm satisfying reveal` → `dramatic climax`) and, when characters converse, distinct `speaker` voices defined in `generation_config.speech_config`.
  - *History / Mystery / Law:* `"cinematic, intriguing Malayalam storyteller, measured tension on the setup, emphatic clarity on the punchline"`
- **Inline Vocal Tags & Custom Voices:** Use `<short pause>`, `<laugh>`, `<sigh>`, or `<breath>` sparingly in `text` for point-in-time expression (never sound-effect tags), and prefer Voice Design (`client.voices.create()`) over multi-paragraph prose briefs for recurring channel personas.
- **Batching, Music (`lyria-4` / `sfx.py`) & Speed:** Group matching-tone beats joined by `" ... ... "` with `"distinct short pause at each ellipses separator"` in `style` (1–2 API calls total), and keep `VO_TEMPO` gentle (`1.08–1.18` via `ffmpeg atempo`) so diction stays crisp. Mix narration with `~/lemo-opuscar/core/audio/sfx.py` (`48000` Hz ducking/SFX) and generate bespoke instrumental beds with **`lyria-4` / `lyria-3.5`** (`v1beta`, matched to BPM/mood) rather than hand-coding bare synth beeps when studio music fits the reference.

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
- **Reel & Shorts Cover Thumbnail (`#thumb-overlay`, `render_thumb.mjs`):**
  - Keep thumbnail headlines crisp (`2–4` words max, e.g. kicker `"9×19MM"` + title `"ഇതല്ല ബുള്ളറ്റ്!"` or crisp English/Malayalam contrast + short 2–3 word Malayalam kicker).
  - Always place cover typography and the hero cutaway **inside the center `1:1` profile-grid safe zone (`y = 420..1500px` of `1080×1920`)** so headlines never slice off when Instagram crops the Reel cover to `1:1` or `3:4` on the profile grid (`render_thumb.mjs` outputs `thumb_check.jpg` showing `9:16` + `1:1` side-by-side).
  - Hide running subtitles (`#subtitle-wrap`), video badges, and secondary counters on the cover image so it reads cleanly even as a tiny feed thumbnail (optionally pair with **`gemini-nano-banana-3`** when an editorial illustrated cover poster is requested).
