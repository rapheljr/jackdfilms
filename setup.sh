#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
SKILLS_DIR="${AGENT_SKILLS_DIR:-$HOME/.gemini/config/skills}"
INSTALL_SKILLS=1

for arg in "$@"; do
  case "$arg" in
    --no-skills) INSTALL_SKILLS=0 ;;
    --check)
      command -v node >/dev/null || { echo "Missing node (20+)"; exit 1; }
      command -v ffmpeg >/dev/null || { echo "Missing ffmpeg (7+)"; exit 1; }
      command -v git >/dev/null || { echo "Missing git"; exit 1; }
      command -v uv >/dev/null || command -v python3 >/dev/null || { echo "Missing uv or python3"; exit 1; }
      echo "System tools OK: $(node -v), $(ffmpeg -version | head -n 1)"
      exit 0
      ;;
  esac
done

echo "==> Checking system prerequisites"
command -v node >/dev/null || { echo "Error: Node.js 20+ required"; exit 1; }
command -v ffmpeg >/dev/null || { echo "Error: ffmpeg 7+ required"; exit 1; }
command -v git >/dev/null || { echo "Error: git required"; exit 1; }

echo "==> Creating Python environment (.venv)"
if command -v uv >/dev/null; then
  uv venv --python 3.12 "$ROOT/.venv"
  uv pip install --python "$ROOT/.venv/bin/python" -r "$ROOT/requirements.txt"
else
  python3 -m venv "$ROOT/.venv"
  "$ROOT/.venv/bin/python" -m pip install -r "$ROOT/requirements.txt"
fi
"$ROOT/.venv/bin/python" -m playwright install chromium

echo "==> Installing JS dependencies for Three.js demos"
(cd "$ROOT/sawstop-demo" && npm install)
(cd "$ROOT/ricksclips-demo" && npm install)
(cd "$ROOT/brand-xray-demo" && npm install)

if [ ! -f "$ROOT/.env" ]; then
  cp "$ROOT/.env.example" "$ROOT/.env"
  echo "==> Created .env from .env.example — add your GEMINI_API_KEY before running TTS scripts"
fi

if [ "$INSTALL_SKILLS" -eq 1 ]; then
  echo "==> Installing full 22-skill video/motion stack into $SKILLS_DIR"
  mkdir -p "$SKILLS_DIR"
  TMP_SKILLS="$(mktemp -d)"
  trap 'rm -rf "$TMP_SKILLS"' EXIT

  # 1. Workspace-bundled skills (librosa-beatsync, shot-director, short-factory, brand-xray-style)
  for local_skill in librosa-beatsync shot-director short-factory brand-xray-style; do
    rm -rf "$SKILLS_DIR/$local_skill"
    cp -R "$ROOT/.agents/skills/$local_skill" "$SKILLS_DIR/$local_skill"
  done

  # 2. 13 Three.js skills (CloudAI-X/threejs-skills)
  git clone --quiet --depth 1 https://github.com/CloudAI-X/threejs-skills.git "$TMP_SKILLS/threejs-skills"
  for d in "$TMP_SKILLS/threejs-skills/skills"/threejs-*; do
    name="$(basename "$d")"
    rm -rf "$SKILLS_DIR/$name"
    cp -R "$d" "$SKILLS_DIR/$name"
  done

  # 3. watch (bradautomates/claude-video)
  git clone --quiet --depth 1 https://github.com/bradautomates/claude-video.git "$TMP_SKILLS/claude-video"
  rm -rf "$SKILLS_DIR/watch"
  cp -R "$TMP_SKILLS/claude-video/skills/watch" "$SKILLS_DIR/watch"

  # 4. rea-video (JuneYaooo/rea-video)
  git clone --quiet --depth 1 https://github.com/JuneYaooo/rea-video.git "$TMP_SKILLS/rea-video"
  rm -rf "$SKILLS_DIR/rea-video"
  cp -R "$TMP_SKILLS/rea-video/skills/rea-video" "$SKILLS_DIR/rea-video"

  # 5. webapp-testing (anthropics/skills sparse checkout)
  git clone --quiet --depth 1 --filter=blob:none --sparse https://github.com/anthropics/skills.git "$TMP_SKILLS/anthropic-skills"
  git -C "$TMP_SKILLS/anthropic-skills" sparse-checkout set skills/webapp-testing
  rm -rf "$SKILLS_DIR/webapp-testing"
  cp -R "$TMP_SKILLS/anthropic-skills/skills/webapp-testing" "$SKILLS_DIR/webapp-testing"

  # 6. pixelfx (patch-gg/pixelfx)
  if [ ! -d "$HOME/pixelfx/.git" ]; then
    git clone --quiet --depth 1 https://github.com/patch-gg/pixelfx.git "$HOME/pixelfx"
  fi
  mkdir -p "$SKILLS_DIR/pixelfx"
  ln -sf "$HOME/pixelfx/skills/pixelfx/SKILL.md" "$SKILLS_DIR/pixelfx/SKILL.md"
  for item in src tools docs gallery package.json; do
    ln -sfn "$HOME/pixelfx/$item" "$SKILLS_DIR/pixelfx/$item"
  done

  # 7. video-shotcraft (Vincentwei1021/video-shotcraft)
  if [ ! -d "$SKILLS_DIR/video-shotcraft/.git" ]; then
    git clone --quiet --depth 1 https://github.com/Vincentwei1021/video-shotcraft.git "$SKILLS_DIR/video-shotcraft"
  fi

  # 8. lemo-opuscar (lemomo-ai/lemo-opuscar sparse library + Playwright/Python deps)
  mkdir -p "$SKILLS_DIR/lemo-opuscar/scripts"
  curl -fsSL https://raw.githubusercontent.com/lemomo-ai/lemo-opuscar/main/plugin/skills/lemo-opuscar/SKILL.md -o "$SKILLS_DIR/lemo-opuscar/SKILL.md"
  curl -fsSL https://raw.githubusercontent.com/lemomo-ai/lemo-opuscar/main/plugin/skills/lemo-opuscar/scripts/setup.sh -o "$SKILLS_DIR/lemo-opuscar/scripts/setup.sh"
  chmod +x "$SKILLS_DIR/lemo-opuscar/scripts/setup.sh"
  sh "$SKILLS_DIR/lemo-opuscar/scripts/setup.sh" deps
fi

echo "==> Setup complete (all 22 skills installed)!"
