import argparse
import base64
import math
import os
import random
import struct
import subprocess
import wave

SR = 48000
DURATION = 14.0
NUM_SAMPLES = int(SR * DURATION)


def run(cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)


def load_env_key():
    if os.environ.get("GEMINI_API_KEY"):
        return os.environ["GEMINI_API_KEY"]
    candidates = [
        os.path.join(os.path.dirname(__file__), "..", ".env"),
        os.path.expanduser("~/.config/watch/.env"),
        os.path.expanduser("~/.env"),
    ]
    for path in candidates:
        if os.path.isfile(path):
            with open(path, "r", encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if line.startswith("GEMINI_API_KEY="):
                        val = line.split("=", 1)[1].strip().strip('"').strip("'")
                        if val:
                            return val
    return None


def read_wav_mono(path):
    with wave.open(path, "rb") as w:
        assert w.getframerate() == SR
        frames = w.readframes(w.getnframes())
        ch = w.getnchannels()
        samples = struct.unpack(f"<{len(frames)//2}h", frames)
        if ch == 2:
            samples = [(samples[i] + samples[i + 1]) * 0.5 for i in range(0, len(samples), 2)]
        return [s / 32768.0 for s in samples]


def write_wav_stereo(path, left, right):
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        buf = bytearray()
        for l, r in zip(left, right):
            lv = max(-32767, min(32767, int(l * 32767.0)))
            rv = max(-32767, min(32767, int(r * 32767.0)))
            buf += struct.pack("<hh", lv, rv)
        w.writeframes(bytes(buf))


def mix_into(buf, start_sec, samples, gain=1.0):
    start_idx = int(start_sec * SR)
    for i, s in enumerate(samples):
        idx = start_idx + i
        if 0 <= idx < len(buf):
            buf[idx] += s * gain


def synthesize_gemini_clause(client, voice, text, out_raw_wav):
    interaction = client.interactions.create(
        model="gemini-3.8-flash-tts",
        input=[{
            "type": "user_input",
            "content": [{
                "type": "text",
                "text": text,
                "annotations": [{
                    "type": "speech_metadata",
                    "style": "crisp, dry, authoritative documentary narrator, steady brisk pace",
                }],
            }],
        }],
        response_format={"type": "audio"},
        generation_config={
            "speech_config": [{"voice": voice}],
        },
    )
    with open(out_raw_wav, "wb") as f:
        f.write(base64.b64decode(interaction.output_audio.data))


def synthesize_say_clause(text, out_aiff):
    run(["say", "-v", "Daniel", "-r", "195", "-o", out_aiff, text])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("out_dir", nargs="?", default="build_audio")
    parser.add_argument("--tts", choices=["auto", "gemini", "say"], default="auto")
    parser.add_argument("--voice", default="Charon")
    args = parser.parse_args()

    out_dir = args.out_dir
    os.makedirs(out_dir, exist_ok=True)

    api_key = load_env_key()
    use_gemini = args.tts == "gemini" or (args.tts == "auto" and bool(api_key))
    if args.tts == "gemini" and not api_key:
        raise RuntimeError("GEMINI_API_KEY not found in environment or .env")

    client = None
    if use_gemini:
        from google import genai
        client = genai.Client(api_key=api_key, http_options={"api_version": "v1beta"})
        print(f"Using Gemini 3.8 Flash TTS (voice={args.voice})")
    else:
        print("Using macOS say fallback")

    clauses = [
        (0.05, 3.20, "The moment your finger touches a spinning saw blade,"),
        (3.30, 6.10, "your skin drains a tiny electrical charge."),
        (6.20, 8.15, "Inside the table, a fuse snaps,"),
        (8.20, 11.25, "firing a heavy spring into an aluminum block."),
        (11.35, 13.85, "It jams the teeth in five milliseconds."),
    ]

    vo = [0.0] * NUM_SAMPLES
    for idx, (t_start, t_end, text) in enumerate(clauses):
        src_path = os.path.join(out_dir, f"vo_{idx}_src.{'wav' if use_gemini else 'aiff'}")
        wav_raw = os.path.join(out_dir, f"vo_{idx}_raw.wav")
        wav_fit = os.path.join(out_dir, f"vo_{idx}_fit.wav")

        if use_gemini:
            synthesize_gemini_clause(client, args.voice, text, src_path)
        else:
            synthesize_say_clause(text, src_path)

        # Trim leading/trailing silence and resample to 48kHz mono WAV
        run([
            "ffmpeg", "-y", "-i", src_path,
            "-af", "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse",
            "-ar", str(SR), "-ac", "1", wav_raw,
        ])
        raw_samples = read_wav_mono(wav_raw)
        raw_dur = len(raw_samples) / SR
        target_slot = t_end - t_start
        if raw_dur > target_slot and target_slot > 0.4:
            tempo = min(1.5, raw_dur / target_slot)
            run(["ffmpeg", "-y", "-i", wav_raw, "-af", f"atempo={tempo:.3f}", "-ar", str(SR), "-ac", "1", wav_fit])
            raw_samples = read_wav_mono(wav_fit)
        mix_into(vo, t_start, raw_samples, gain=0.88)

    # Event-locked micro-Foley & clinical pulse underscore
    rng = random.Random(42)
    sfx_l = [0.0] * NUM_SAMPLES
    sfx_r = [0.0] * NUM_SAMPLES

    # Spinning saw hum + blade tooth air-whine (0.00s -> stops dead at 8.86s)
    for i in range(int(8.88 * SR)):
        t = i / SR
        fade_in = min(1.0, t / 0.15)
        stop_env = 1.0 if t < 8.70 else max(0.0, 1.0 - (t - 8.70) / 0.16)
        hum = 0.09 * math.sin(2 * math.pi * 165 * t) + 0.045 * math.sin(2 * math.pi * 330 * t)
        whine = 0.03 * math.sin(2 * math.pi * 1320 * t) * (0.7 + 0.3 * math.sin(2 * math.pi * 18 * t))
        air = rng.uniform(-1, 1) * 0.022
        val = (hum + whine + air) * fade_in * stop_env
        sfx_l[i] += val
        sfx_r[i] += val

    # Subtle clinical bass pulse underscore (120 BPM)
    for beat in range(28):
        bt = beat * 0.5
        dur = 0.24
        for j in range(int(dur * SR)):
            lt = j / SR
            env = math.exp(-lt * 14.0) * (1.0 - math.exp(-lt * 120.0))
            sub = 0.075 * math.sin(2 * math.pi * 55.0 * lt) * env
            idx = int(bt * SR) + j
            if idx < NUM_SAMPLES:
                sfx_l[idx] += sub
                sfx_r[idx] += sub

    # Electrical capacitance snap/zap at 2.20s
    for j in range(int(0.32 * SR)):
        lt = j / SR
        env = math.exp(-lt * 15.0)
        freq = 1400.0 * math.exp(-lt * 6.0) + 420.0
        zap = 0.24 * math.sin(2 * math.pi * freq * lt) * env + 0.08 * rng.uniform(-1, 1) * math.exp(-lt * 35.0)
        idx = int(2.20 * SR) + j
        if idx < NUM_SAMPLES:
            sfx_l[idx] += zap
            sfx_r[idx] += zap

    # Cutaway & payoff whip-whooshes at 4.50s and 11.50s
    for t_whoosh in (4.50, 11.50):
        for j in range(int(0.38 * SR)):
            lt = j / SR
            env = math.sin(math.pi * (lt / 0.38)) ** 1.4
            sweep = math.sin(2 * math.pi * (120 + 480 * (lt / 0.38)) * lt) * 0.08
            noise = rng.uniform(-1, 1) * 0.12
            idx = int(t_whoosh * SR) + j
            if idx < NUM_SAMPLES:
                sfx_l[idx] += (sweep + noise) * env
                sfx_r[idx] += (sweep + noise) * env

    # Fuse snap crackle at 8.50s
    for j in range(int(0.14 * SR)):
        lt = j / SR
        env = math.exp(-lt * 38.0)
        snap = (0.35 * rng.uniform(-1, 1) + 0.2 * math.sin(2 * math.pi * 2200 * lt)) * env
        idx = int(8.50 * SR) + j
        if idx < NUM_SAMPLES:
            sfx_l[idx] += snap
            sfx_r[idx] += snap

    # Heavy aluminum brake slam + spring twang at 8.70s
    for j in range(int(0.55 * SR)):
        lt = j / SR
        thud = 0.55 * math.sin(2 * math.pi * (110 * math.exp(-lt * 18) + 48) * lt) * math.exp(-lt * 12.0)
        clank = 0.26 * math.sin(2 * math.pi * 680 * lt) * math.exp(-lt * 22.0)
        twang = 0.14 * math.sin(2 * math.pi * 310 * lt) * math.exp(-lt * 7.5)
        burst = 0.28 * rng.uniform(-1, 1) * math.exp(-lt * 45.0)
        idx = int(8.70 * SR) + j
        if idx < NUM_SAMPLES:
            sfx_l[idx] += thud + clank + twang + burst
            sfx_r[idx] += thud + clank + twang + burst

    # Lock & payoff chimes at 8.86s and 12.20s
    for t_chime, f0 in ((8.86, 1046.5), (12.20, 1318.5)):
        for j in range(int(0.45 * SR)):
            lt = j / SR
            env = math.exp(-lt * 9.0) * (1.0 - math.exp(-lt * 160.0))
            tone = 0.16 * (math.sin(2 * math.pi * f0 * lt) + 0.45 * math.sin(2 * math.pi * (f0 * 1.5) * lt)) * env
            idx = int(t_chime * SR) + j
            if idx < NUM_SAMPLES:
                sfx_l[idx] += tone
                sfx_r[idx] += tone

    mix_l = [max(-0.98, min(0.98, vo[i] + sfx_l[i])) for i in range(NUM_SAMPLES)]
    mix_r = [max(-0.98, min(0.98, vo[i] + sfx_r[i])) for i in range(NUM_SAMPLES)]

    raw_mix = os.path.join(out_dir, "mix_raw.wav")
    master_wav = os.path.join(out_dir, "audio_master.wav")
    write_wav_stereo(raw_mix, mix_l, mix_r)

    run([
        "ffmpeg", "-y", "-i", raw_mix,
        "-af", "loudnorm=I=-14.2:TP=-1.0:LRA=2.5",
        "-ar", str(SR), "-ac", "2", master_wav,
    ])
    print(f"Mastered audio written to {master_wav}")


if __name__ == "__main__":
    main()
