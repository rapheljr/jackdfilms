#!/bin/sh
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LEMO_OPUSCAR_HOME:-$HOME/lemo-opuscar}
if [ -x "$HERE/../.venv/bin/python" ]; then
  MEDIA_PY=${MEDIA_PY:-$HERE/../.venv/bin/python}
else
  MEDIA_PY=${MEDIA_PY:-$HOME/.gemini/config/venvs/media/bin/python}
fi
[ -f "$LIB/core/render/video.mjs" ] || { echo "Set LEMO_OPUSCAR_HOME to the Lemo-Opuscar directory"; exit 1; }

# 1. Audio score + librosa beat-sync + Gemini TTS + Foley mix
"$MEDIA_PY" "$HERE/scripts/build_audio.py"
"$LIB/.venv/bin/python" "$LIB/core/render/srt.py" "$HERE/subtitles.json" "$HERE/subtitles_en.srt"

# 2. Reading-time check and full 1080x1920 30fps render (mux grain=0 per swiss-motion STYLE.md)
cd "$LIB"
node core/render/readcheck.mjs "$HERE" --size 1080x1920
node core/render/video.mjs "$HERE" --size 1080x1920 --fps 30 --workers 3 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/output/swiss_24fps_demo.mp4" 30 0
node core/render/still.mjs "$HERE" 22.2 --size 1080x1920 --prefix poster_ --out "$HERE/out"
cp "$HERE/out/poster_22.2.jpg" "$HERE/poster.jpg"
