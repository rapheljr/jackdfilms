# Zack D. Films (Photoreal 3D Shorts) — REAS Workflow

Use this workspace to reverse-engineer and build **Zack D. Films**-style 3D Shorts in Three.js using the installed Antigravity skills (`watch`, `rea-video`, `shot-director`, `threejs-*`, and `webapp-testing`).

## 1. Installed Skills

All five skill sets are installed globally under `~/.gemini/config/skills/`:

- **Three.js Skills** (`threejs-fundamentals`, `threejs-geometry`, `threejs-materials`, `threejs-lighting`, `threejs-animation`, `threejs-shaders`, `threejs-textures`, `threejs-postprocessing`, `threejs-loaders`, `threejs-asset-pipeline`, `threejs-interaction`, `threejs-performance`, `threejs-react-three-fiber`)
- **Watch** (`watch`)
- **REA Video** (`rea-video`)
- **Shot Director** (`shot-director`)
- **Webapp Testing** (`webapp-testing`)

## 2. Reference Gathering

Place 2–4 reference Zack D. Films Shorts (URLs or downloaded `.mp4` files) in `references/` (or paste the YouTube Shorts URLs directly in chat).

## 3. Zack D. Films REAS Prompt Template

Adapted from `REAS_PROMPT.md` for your target style (**Zack D. Films — Photoreal 3D Shorts**):

```markdown
I want to be able to recreate this style in pure Three.js 3D code. Study all frames of the reference videos carefully, how they script and pace their Shorts, the scene transitions, camera direction, lighting, materials, anatomical/object realism, and character/object motion. Create a comprehensive style specification in an MD file (`ZACK_D_FILMS_STYLE_SPEC.md`) to ensure a 1-of-1 replica of the reference style.

Focus areas to capture in detail:
- Visual style: photorealistic/semi-photoreal 3D lighting, PBR materials, subsurface/skin/metallic shading, environment backdrops, and post-processing.
- Script & beat structure: hook timing, narration pacing, visual reveal beats, and 9:16 vertical composition.
- Camera & direction: shot sizes, focal lengths, camera moves (dolly, orbit, macro push-in, cross-section reveal), and holds.
- Animation & physics: object/character movement, cutaway/X-ray transitions, and timing curves.

Reference videos:
- <PASTE ZACK D. FILMS REFERENCE URL OR LOCAL FILE 1>
- <PASTE ZACK D. FILMS REFERENCE URL OR LOCAL FILE 2>
- <PASTE ZACK D. FILMS REFERENCE URL OR LOCAL FILE 3>
```

## 4. Next Steps

1. Paste 2–4 Zack D. Films Shorts links (or drop `.mp4` files into `references/`).
2. Run `watch` / `rea-video` on them to generate `ZACK_D_FILMS_STYLE_SPEC.md`.
3. Build an 8–20s 9:16 Three.js demo first, iterate on lighting/camera/motion via `shot-director` + `webapp-testing`, then scale up.
