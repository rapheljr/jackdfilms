#!/bin/sh
set -eu
ROOT=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-"$HOME/lemo-opuscar"}
PY=${PY:-"$HOME/.gemini/config/venvs/media/bin/python"}
if [ ! -x "$PY" ]; then PY=$(command -v python3); fi
mkdir -p "$ROOT/out" "$ROOT/output"

"$PY" "$ROOT/scripts/build_audio.py"
node "$LIB/core/render/readcheck.mjs" "$ROOT" --size 1080x1920
node "$LIB/core/render/video.mjs" "$ROOT" --size 1080x1920 --fps 24 --workers 3 --out "$ROOT/out/video.mp4"
sh "$LIB/core/render/mux.sh" "$ROOT/out/video.mp4" "$ROOT/out/mix.wav" "$ROOT/output/gerrymandering_pip_demo.mp4" 24 1
ffmpeg -y -ss 26.5 -i "$ROOT/output/gerrymandering_pip_demo.mp4" -frames:v 1 -q:v 2 "$ROOT/output/poster.jpg" -loglevel error
ls -lh "$ROOT/output/gerrymandering_pip_demo.mp4" "$ROOT/output/poster.jpg"
