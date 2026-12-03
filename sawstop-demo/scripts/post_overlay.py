import argparse
import os
import subprocess

SUBTITLES = [
    (0.00, 0.65, "The moment"),
    (0.65, 1.30, "your finger"),
    (1.30, 1.80, "touches"),
    (1.80, 2.60, "a spinning"),
    (2.60, 3.30, "saw blade,"),
    (3.30, 4.20, "your skin drains"),
    (4.20, 5.20, "a tiny"),
    (5.20, 6.20, "electrical charge."),
    (6.20, 7.20, "Inside the table,"),
    (7.20, 8.00, "a fuse snaps,"),
    (8.00, 8.80, "firing a"),
    (8.80, 9.70, "heavy spring"),
    (9.70, 10.60, "into an"),
    (10.60, 11.40, "aluminum block."),
    (11.40, 12.40, "It jams"),
    (12.40, 13.20, "the teeth"),
    (13.20, 14.00, "in five milliseconds."),
]


def fmt_ass_time(sec):
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = sec % 60
    return f"{h}:{m:02d}:{s:05.2f}"


def write_ass(path):
    header = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: ZackSub,Helvetica Neue,66,&H00FFFFFF,&H00FFFFFF,&H00080C12,&H66000000,-1,0,0,0,100,100,0,0,1,6,3,2,70,70,425,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines = [header]
    for start, end, text in SUBTITLES:
        lines.append(f"Dialogue: 0,{fmt_ass_time(start)},{fmt_ass_time(end)},ZackSub,,0,0,0,,{text}\n")
    with open(path, "w", encoding="utf-8") as f:
        f.writelines(lines)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("input_mp4")
    parser.add_argument("audio_wav")
    parser.add_argument("output_mp4")
    args = parser.parse_args()

    os.makedirs(os.path.dirname(args.output_mp4), exist_ok=True)
    ass_path = os.path.join(os.path.dirname(args.output_mp4), "_subs.ass")
    write_ass(ass_path)

    # Probe duration so audio/video match cleanly if Omni returned ~14-15s
    dur_str = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", args.input_mp4],
        text=True,
    ).strip()
    in_dur = float(dur_str)
    setpts_expr = f"setpts={14.0 / in_dur:.6f}*PTS," if abs(in_dur - 14.0) > 0.15 and in_dur > 1.0 else ""

    esc_ass = ass_path.replace("\\", "\\\\").replace(":", "\\:")
    vf = f"{setpts_expr}scale=1080:1920:flags=lanczos,ass='{esc_ass}'"

    subprocess.run(
        [
            "ffmpeg", "-y",
            "-i", args.input_mp4,
            "-i", args.audio_wav,
            "-vf", vf,
            "-map", "0:v:0",
            "-map", "1:a:0",
            "-c:v", "libx264",
            "-preset", "medium",
            "-crf", "17",
            "-pix_fmt", "yuv420p",
            "-c:a", "aac",
            "-b:a", "192k",
            "-t", "14.0",
            "-movflags", "+faststart",
            args.output_mp4,
        ],
        check=True,
    )
    os.remove(ass_path)
    print(f"Final Omni + Subtitles + Audio MP4 written to {args.output_mp4}")


if __name__ == "__main__":
    main()
