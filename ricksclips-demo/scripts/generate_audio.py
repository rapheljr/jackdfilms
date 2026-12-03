import argparse
import base64
import math
import os
import random
import re
import signal
import struct
import subprocess
import wave

SR = 48000
DURATION = 15.0
NUM_SAMPLES = int(SR * DURATION)


def run(cmd):
    return subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)


def load_env_key():
    if os.environ.get("GEMINI_API_KEY"):
        return os.environ["GEMINI_API_KEY"]
    for path in (
        os.path.join(os.path.dirname(__file__), "..", ".env"),
        os.path.join(os.path.dirname(__file__), "..", "..", "sawstop-demo", ".env"),
        os.path.expanduser("~/.config/watch/.env"),
        os.path.expanduser("~/.env"),
    ):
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


ML_SEGMENTS = [
    (0.08, 2.55, "സ്പേസിൽ സോഡ കുടിച്ചാൽ ഏമ്പക്കം വിടാൻ പറ്റില്ല."),
    (2.65, 4.45, "കമാൻഡർ മുന്നറിയിപ്പ് കൊടുത്തതാണ്."),
    (4.65, 7.95, "ഭൂമിയിൽ ഗ്രാവിറ്റി കാരണം ലിക്വിഡ് താഴെ നിൽക്കും, ഗ്യാസ് പുറത്തുപോകും."),
    (8.05, 9.95, "സീറോ-ജിയിൽ എല്ലാം കൂടി കലരും."),
    (10.05, 12.85, "ഏമ്പക്കം വിടാൻ നോക്കിയാൽ പകരം സോഡ ചീറ്റിത്തെറിക്കും!"),
    (13.05, 14.90, "ഇപ്പോ ദാ സീലിംഗ് തുടയ്ക്കേണ്ടി വന്നു."),
]


def split_wav_into_slots(src_wav, segments, out_dir):
    """Split single-shot TTS WAV at pauses via ffmpeg silencedetect or numpy energy and fit each slot."""
    import numpy as np
    import soundfile as sf

    y, sr = sf.read(src_wav)
    if y.ndim > 1:
        y = y.mean(axis=1)
    # Resample cleanly via ffmpeg already to SR mono before calling, or verify sr == SR
    if sr != SR:
        tmp48 = os.path.join(out_dir, "ml_48k.wav")
        run(["ffmpeg", "-y", "-i", src_wav, "-ar", str(SR), "-ac", "1", tmp48])
        y, sr = sf.read(tmp48)

    # Energy-based silence splitting (window 20ms, threshold -34 dB below peak)
    win = int(0.02 * SR)
    peak = max(1e-6, float(np.abs(y).max()))
    thresh = peak * 0.022
    active = np.abs(y) > thresh
    # Bridge small consonantal dips (< 180 ms)
    min_gap = int(0.18 * SR)
    spans = []
    in_seg = False
    start = 0
    gap_count = 0
    for idx in range(0, len(y), win):
        block_on = bool(np.any(active[idx : idx + win]))
        if block_on:
            if not in_seg:
                start = max(0, idx - win)
                in_seg = True
            gap_count = 0
        elif in_seg:
            gap_count += win
            if gap_count >= min_gap:
                spans.append([start, min(len(y), idx - gap_count + win)])
                in_seg = False
                gap_count = 0
    if in_seg:
        spans.append([start, len(y)])

    # Merge closest spans if > len(segments)
    while len(spans) > len(segments):
        gaps = [(spans[i + 1][0] - spans[i][1], i) for i in range(len(spans) - 1)]
        _, i_min = min(gaps)
        spans[i_min][1] = spans[i_min + 1][1]
        spans.pop(i_min + 1)

    # Split longest spans proportionally if < len(segments)
    if len(spans) < len(segments):
        non_silent = np.concatenate([y[s:e] for s, e in spans]) if spans else y
        tot_chars = sum(len(seg[2]) for seg in segments)
        cur = 0
        spans = []
        for idx, (_, _, txt) in enumerate(segments):
            share = int(round(len(non_silent) * (len(txt) / tot_chars)))
            end = len(non_silent) if idx == len(segments) - 1 else min(len(non_silent), cur + share)
            spans.append([cur, end])
            cur = end
        y = non_silent

    vo = [0.0] * NUM_SAMPLES
    for idx, (bounds, (t0, t1, txt)) in enumerate(zip(spans, segments)):
        seg_audio = y[bounds[0] : bounds[1]].astype(np.float64)
        seg_in = os.path.join(out_dir, f"ml_seg_{idx}.wav")
        seg_fit = os.path.join(out_dir, f"ml_seg_{idx}_fit.wav")
        sf.write(seg_in, seg_audio, SR)
        raw_dur = len(seg_audio) / SR
        slot_dur = t1 - t0
        if raw_dur > slot_dur and slot_dur > 0.4:
            tempo = min(1.45, raw_dur / slot_dur)
            run(["ffmpeg", "-y", "-i", seg_in, "-af", f"atempo={tempo:.3f}", "-ar", str(SR), "-ac", "1", seg_fit])
            chunk = read_wav_mono(seg_fit)
        else:
            chunk = read_wav_mono(seg_in)
        print(f"  ML seg {idx+1} [{t0:.2f}s..{t1:.2f}s] dur={len(chunk)/SR:.2f}s: {txt}", flush=True)
        mix_into(vo, t0, chunk, gain=0.95)
    return vo


def synthesize_with_timeout(client, model, voice, text, out_raw_wav, timeout_s=25, style="brisk, witty, expressive YouTube Shorts storyteller, playful comedic timing"):
    def _alarm(signum, frame):
        raise TimeoutError(f"TTS request exceeded {timeout_s}s")

    old = signal.signal(signal.SIGALRM, _alarm)
    signal.alarm(timeout_s)
    try:
        interaction = client.interactions.create(
            model=model,
            input=[{
                "type": "user_input",
                "content": [{
                    "type": "text",
                    "text": text,
                    "annotations": [{
                        "type": "speech_metadata",
                        "style": style,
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
    finally:
        signal.alarm(0)
        signal.signal(signal.SIGALRM, old)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("out_dir", nargs="?", default="build_audio")
    parser.add_argument("--voice", default="Puck")
    parser.add_argument("--lang", choices=("en", "ml"), default="en")
    args = parser.parse_args()

    out_dir = args.out_dir
    os.makedirs(out_dir, exist_ok=True)

    api_key = load_env_key()
    if args.lang == "ml":
        full_script = " ... ".join(seg[2] for seg in ML_SEGMENTS)
        style_hint = "natural, expressive Malayalam YouTube Shorts storyteller, clear pronunciation, crisp brief pause at each ellipsis"
    else:
        full_script = (
            "If you drink soda in space, you can't burp. "
            "The commander warned him. "
            "On Earth, gravity pulls liquid down, letting gas escape. "
            "In zero-G, it all mixes. "
            "Try to burp, and soda blasts out instead. "
            "Now he's cleaning the ceiling."
        )
        style_hint = "brisk, witty, expressive YouTube Shorts storyteller, playful comedic timing"
    full_src = os.path.join(out_dir, "vo_full_src.wav")
    full_48k = os.path.join(out_dir, "vo_full_48k.wav")
    full_fit = os.path.join(out_dir, "vo_full_fit.wav")

    synthesized = False
    if api_key:
        from google import genai
        from google.genai import types
        client = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(api_version="v1beta", timeout=20_000),
        )
        for model in ("gemini-3.8-flash-lite-tts", "gemini-3.8-flash-tts"):
            try:
                print(f"Trying {model} (voice={args.voice}, lang={args.lang})...", flush=True)
                synthesize_with_timeout(client, model, args.voice, full_script, full_src, timeout_s=25, style=style_hint)
                synthesized = True
                print(f"Success with {model}", flush=True)
                break
            except Exception as e:
                print(f"{model} skipped ({e})", flush=True)

    if not synthesized:
        if args.lang == "ml":
            raise RuntimeError("Malayalam TTS requires Gemini API (no macOS fallback voice installed)")
        print("Falling back to macOS say (Daniel -r 200) due to TTS rate limit", flush=True)
        aiff_src = os.path.join(out_dir, "vo_full_src.aiff")
        run(["say", "-v", "Daniel", "-r", "200", "-o", aiff_src, full_script])
        full_src = aiff_src

    # Trim outer silence
    run([
        "ffmpeg", "-y", "-i", full_src,
        "-af", "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse",
        "-ar", str(SR), "-ac", "1", full_48k,
    ])
    raw_samples = read_wav_mono(full_48k)
    raw_dur = len(raw_samples) / SR
    print(f"Raw TTS duration: {raw_dur:.2f}s", flush=True)

    if args.lang == "ml":
        vo = split_wav_into_slots(full_48k, ML_SEGMENTS, out_dir)
    else:
        if raw_dur > 14.3:
            tempo = min(1.5, raw_dur / 14.3)
            run(["ffmpeg", "-y", "-i", full_48k, "-af", f"atempo={tempo:.3f}", "-ar", str(SR), "-ac", "1", full_fit])
            raw_samples = read_wav_mono(full_fit)

        vo = [0.0] * NUM_SAMPLES
        mix_into(vo, 0.08, raw_samples, gain=0.92)

    # Event-locked cartoon-cinematic Foley & playful sci-fi pulse
    rng = random.Random(101)
    sfx_l = [0.0] * NUM_SAMPLES
    sfx_r = [0.0] * NUM_SAMPLES

    for i in range(NUM_SAMPLES):
        t = i / SR
        hum = 0.025 * math.sin(2 * math.pi * 88 * t) + 0.012 * math.sin(2 * math.pi * 176 * t)
        sfx_l[i] += hum
        sfx_r[i] += hum

    for beat in range(32):
        bt = beat * 0.4615
        for j in range(int(0.2 * SR)):
            lt = j / SR
            env = math.exp(-lt * 16.0)
            freq = 65.0 if beat % 2 == 0 else 82.4
            val = 0.065 * math.sin(2 * math.pi * freq * lt) * env
            idx = int(bt * SR) + j
            if idx < NUM_SAMPLES:
                sfx_l[idx] += val
                sfx_r[idx] += val

    for j in range(int(0.55 * SR)):
        lt = j / SR
        pop = 0.3 * math.sin(2 * math.pi * 920 * lt) * math.exp(-lt * 55.0)
        fizz = 0.12 * rng.uniform(-1, 1) * math.exp(-lt * 6.5)
        idx = int(0.70 * SR) + j
        if idx < NUM_SAMPLES:
            sfx_l[idx] += pop + fizz
            sfx_r[idx] += pop + fizz

    for t_beep in (2.85, 3.05, 11.40, 11.60):
        for j in range(int(0.12 * SR)):
            lt = j / SR
            env = math.sin(math.pi * (lt / 0.12))
            val = 0.14 * math.sin(2 * math.pi * 1180 * lt) * env
            idx = int(t_beep * SR) + j
            if idx < NUM_SAMPLES:
                sfx_l[idx] += val
                sfx_r[idx] += val

    for t_w in (4.50, 10.00):
        for j in range(int(0.35 * SR)):
            lt = j / SR
            env = math.sin(math.pi * (lt / 0.35)) ** 1.4
            val = (rng.uniform(-1, 1) * 0.11 + 0.07 * math.sin(2 * math.pi * (140 + 440 * lt) * lt)) * env
            idx = int(t_w * SR) + j
            if idx < NUM_SAMPLES:
                sfx_l[idx] += val
                sfx_r[idx] += val

    for k in range(14):
        tb = 5.20 + k * 0.31
        f_start = 420 + (k % 5) * 90
        for j in range(int(0.08 * SR)):
            lt = j / SR
            env = math.exp(-lt * 32.0)
            val = 0.14 * math.sin(2 * math.pi * (f_start + 700 * lt) * lt) * env
            idx = int(tb * SR) + j
            if idx < NUM_SAMPLES:
                sfx_l[idx] += val
                sfx_r[idx] += val

    for j in range(int(0.95 * SR)):
        lt = j / SR
        env = math.sin(math.pi * min(1.0, lt / 0.95)) ** 0.7
        buzz = 0.18 * math.sin(2 * math.pi * (95 + 45 * math.sin(lt * 22)) * lt)
        spray = 0.22 * rng.uniform(-1, 1)
        idx = int(11.85 * SR) + j
        if idx < NUM_SAMPLES:
            sfx_l[idx] += (buzz + spray) * env
            sfx_r[idx] += (buzz + spray) * env

    for j in range(int(0.28 * SR)):
        lt = j / SR
        splat = 0.42 * math.sin(2 * math.pi * (130 * math.exp(-lt * 16) + 55) * lt) * math.exp(-lt * 14.0)
        wet = 0.18 * rng.uniform(-1, 1) * math.exp(-lt * 22.0)
        idx = int(12.65 * SR) + j
        if idx < NUM_SAMPLES:
            sfx_l[idx] += splat + wet
            sfx_r[idx] += splat + wet

    mix_l = [max(-0.98, min(0.98, vo[i] + sfx_l[i])) for i in range(NUM_SAMPLES)]
    mix_r = [max(-0.98, min(0.98, vo[i] + sfx_r[i])) for i in range(NUM_SAMPLES)]

    raw_mix = os.path.join(out_dir, "mix_raw.wav")
    master_wav = os.path.join(out_dir, "audio_master.wav")
    write_wav_stereo(raw_mix, mix_l, mix_r)

    run([
        "ffmpeg", "-y", "-i", raw_mix,
        "-af", "loudnorm=I=-14.1:TP=-1.5:LRA=2.0",
        "-ar", str(SR), "-ac", "2", master_wav,
    ])
    print(f"Mastered Rick's Clips audio written to {master_wav}", flush=True)


if __name__ == "__main__":
    main()
