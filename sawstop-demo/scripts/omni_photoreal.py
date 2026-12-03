import argparse
import base64
import os
import time
from google import genai
from google.genai import types


def load_env_key():
    if os.environ.get("GEMINI_API_KEY"):
        return os.environ["GEMINI_API_KEY"]
    for p in (
        os.path.join(os.path.dirname(__file__), "..", ".env"),
        os.path.expanduser("~/.config/watch/.env"),
    ):
        if os.path.isfile(p):
            with open(p, "r", encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if line.startswith("GEMINI_API_KEY="):
                        val = line.split("=", 1)[1].strip().strip('"').strip("'")
                        if val:
                            return val
    raise RuntimeError("GEMINI_API_KEY not found")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("video_path")
    parser.add_argument("out_path")
    parser.add_argument("--duration", type=int, default=14)
    parser.add_argument("--resolution", default="1080p")
    parser.add_argument("--model", default="gemini-omni-1.2-flash")
    parser.add_argument("--max-wait", type=int, default=420)
    args = parser.parse_args()

    os.makedirs(os.path.dirname(args.out_path), exist_ok=True)
    api_key = load_env_key()
    client = genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(api_version="v1beta", timeout=180_000),
    )

    print(f"Uploading {args.video_path}...", flush=True)
    video_file = client.files.upload(file=args.video_path)
    while str(video_file.state).endswith("PROCESSING"):
        print("Waiting for file processing...", flush=True)
        time.sleep(3)
        video_file = client.files.get(name=video_file.name)
    if str(video_file.state).endswith("FAILED"):
        raise RuntimeError(f"File processing failed: {video_file.state}")
    print(f"Uploaded and ACTIVE: {video_file.uri}", flush=True)

    prompt = (
        "Upgrade this 3D animation to photorealistic Blender CGI with realistic human skin pores "
        "and fingernail, brushed steel saw blade with subtle radial scratches, soft studio depth of field, "
        "and realistic metal shavings on brake impact. Keep everything else the same, including camera moves, "
        "cutaway timing, ZACK D FILMS text, glowing VFX, and 00:05 ms readout. No dialogue."
    )

    print(f"Starting background interaction with {args.model} (v1beta)...", flush=True)
    interaction = client.interactions.create(
        model=args.model,
        input=[
            {"type": "video", "uri": video_file.uri, "mime_type": "video/mp4"},
            {"type": "text", "text": prompt},
        ],
        response_format={
            "type": "video",
            "aspect_ratio": "9:16",
            "duration": f"{args.duration}s",
            "resolution": args.resolution,
            "delivery": "uri",
        },
        background=True,
    )
    print(f"Created interaction: id={interaction.id} status={interaction.status}", flush=True)

    t0 = time.time()
    while interaction.status in ("queued", "in_progress"):
        elapsed = int(time.time() - t0)
        if elapsed > args.max_wait:
            raise TimeoutError(f"Timed out after {elapsed}s (status={interaction.status})")
        time.sleep(10)
        interaction = client.interactions.get(id=interaction.id)
        print(f"[{elapsed + 10}s] status={interaction.status}", flush=True)

    if interaction.status != "completed":
        raise RuntimeError(f"Interaction did not complete cleanly: status={interaction.status} detail={interaction}")

    out_video = getattr(interaction, "output_video", None)
    if out_video and getattr(out_video, "uri", None):
        print("Downloading video URI...", flush=True)
        data = client.files.download(file=out_video.uri)
        with open(args.out_path, "wb") as f:
            f.write(data)
    elif out_video and getattr(out_video, "data", None):
        with open(args.out_path, "wb") as f:
            f.write(base64.b64decode(out_video.data))
    else:
        raise RuntimeError(f"No output_video in response: {interaction}")
    print(f"Saved Omni output to {args.out_path}", flush=True)


if __name__ == "__main__":
    main()
