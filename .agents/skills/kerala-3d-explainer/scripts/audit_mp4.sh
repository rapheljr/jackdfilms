#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -lt 1 ]; then
  echo "Usage: $0 <video.mp4> [out_audit_sheet.jpg]" >&2
  exit 1
fi

MP4="$1"
SHEET="${2:-}"

echo "=== ffprobe streams & duration ==="
ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_name,width,height,r_frame_rate,sample_rate,channels -of compact "$MP4"

echo "=== blackdetect & ebur128 loudness ==="
ffmpeg -i "$MP4" -vf "blackdetect=d=0.1:pix_th=0.10" -af "ebur128=peak=true" -f null - 2>&1 \
  | grep -E "black_start|Integrated loudness:|^[[:space:]]+I:|True peak:|^[[:space:]]+Peak:" || true

if [ -n "$SHEET" ]; then
  DUR=$(ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 "$MP4")
  FPS=$(awk -v d="$DUR" 'BEGIN { printf "%.4f", 30.0 / d }')
  mkdir -p "$(dirname "$SHEET")"
  ffmpeg -y -i "$MP4" -vf "fps=${FPS},scale=360:640,tile=6x5" -frames:v 1 -q:v 3 "$SHEET"
  echo "Wrote contact sheet: $SHEET"
fi
