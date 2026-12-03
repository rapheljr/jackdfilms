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
      command -v uv >/dev/null || command -v python3 >/dev/null || { echo "Missing uv or python3"; exit 1; }
      echo "System tools OK: $(node -v), $(ffmpeg -version | head -n 1)"
      exit 0
      ;;
  esac
done

echo "==> Checking system prerequisites"
command -v node >/dev/null || { echo "Error: Node.js 20+ required"; exit 1; }
command -v ffmpeg >/dev/null || { echo "Error: ffmpeg 7+ required"; exit 1; }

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

if [ ! -f "$ROOT/.env" ]; then
  cp "$ROOT/.env.example" "$ROOT/.env"
  echo "==> Created .env from .env.example — add your GEMINI_API_KEY before running TTS scripts"
fi

if [ "$INSTALL_SKILLS" -eq 1 ]; then
  echo "==> Installing agent skills into $SKILLS_DIR"
  mkdir -p "$SKILLS_DIR"

  # 1. librosa-beatsync (workspace-bundled -> global)
  rm -rf "$SKILLS_DIR/librosa-beatsync"
  cp -R "$ROOT/.agents/skills/librosa-beatsync" "$SKILLS_DIR/librosa-beatsync"

  # 2. pixelfx
  if [ ! -d "$HOME/pixelfx/.git" ]; then
    git clone --depth 1 https://github.com/patch-gg/pixelfx.git "$HOME/pixelfx"
  fi
  mkdir -p "$SKILLS_DIR/pixelfx"
  ln -sf "$HOME/pixelfx/skills/pixelfx/SKILL.md" "$SKILLS_DIR/pixelfx/SKILL.md"
  for item in src tools docs gallery package.json; do
    ln -sfn "$HOME/pixelfx/$item" "$SKILLS_DIR/pixelfx/$item"
  done

  # 3. video-shotcraft
  if [ ! -d "$SKILLS_DIR/video-shotcraft/.git" ]; then
    git clone --depth 1 https://github.com/Vincentwei1021/video-shotcraft.git "$SKILLS_DIR/video-shotcraft"
  fi

  # 4. lemo-opuscar
  mkdir -p "$SKILLS_DIR/lemo-opuscar/scripts"
  curl -fsSL https://raw.githubusercontent.com/lemomo-ai/lemo-opuscar/main/plugin/skills/lemo-opuscar/SKILL.md -o "$SKILLS_DIR/lemo-opuscar/SKILL.md"
  curl -fsSL https://raw.githubusercontent.com/lemomo-ai/lemo-opuscar/main/plugin/skills/lemo-opuscar/scripts/setup.sh -o "$SKILLS_DIR/lemo-opuscar/scripts/setup.sh"
  chmod +x "$SKILLS_DIR/lemo-opuscar/scripts/setup.sh"
  sh "$SKILLS_DIR/lemo-opuscar/scripts/setup.sh" deps
fi

echo "==> Setup complete!"
