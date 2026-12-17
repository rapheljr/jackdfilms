#!/usr/bin/env python3
"""On-demand Kenney.nl CC0 3D asset pack fetcher (extracts only needed .glb files into public/assets/kenney/<slug>/)."""

from __future__ import annotations

import argparse
import http.cookiejar
import io
import json
import re
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_BASE = ROOT / "public" / "assets" / "kenney"
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"


def fetch_pack(slug: str, filter_substr: str | None = None, list_only: bool = False) -> dict:
    cj = http.cookiejar.CookieJar()
    opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
    opener.addheaders = [("User-Agent", UA)]

    asset_url = f"https://kenney.nl/assets/{slug}"
    html = opener.open(asset_url, timeout=20).read().decode("utf-8", errors="ignore")
    m = re.search(r"data-download-id=['\"]([0-9a-fA-F]+)['\"]", html)
    dl_id = m.group(1) if m else f"assets/{slug}".encode("utf-8").hex()

    link_req = urllib.request.Request(
        f"https://kenney.nl/download-link/{dl_id}",
        headers={"Referer": asset_url, "Accept": "application/json"},
    )
    meta = json.loads(opener.open(link_req, timeout=20).read().decode("utf-8"))
    zip_url = meta.get("url")
    if not zip_url:
        raise RuntimeError(f"No download URL returned for {slug}: {meta}")

    print(f"Downloading {slug} from {zip_url.split('?')[0]}...")
    zip_bytes = opener.open(zip_url, timeout=120).read()

    dest_dir = OUT_BASE / slug
    extracted: list[str] = []
    available: list[str] = []

    with zipfile.ZipFile(io.BytesIO(zip_bytes)) as zf:
        glb_members = [n for n in zf.namelist() if n.lower().endswith(".glb") and "__MACOSX" not in n]
        # Prefer standard Models/GLB format directory if both FBX/OBJ/GLB exist cleanly
        for member in sorted(glb_members):
            fname = Path(member).name
            if filter_substr and filter_substr.lower() not in fname.lower():
                continue
            available.append(fname)
            if not list_only:
                dest_dir.mkdir(parents=True, exist_ok=True)
                out_file = dest_dir / fname
                out_file.write_bytes(zf.read(member))
                extracted.append(f"/assets/kenney/{slug}/{fname}")

    return {
        "slug": slug,
        "dest_dir": str(dest_dir),
        "matched_count": len(available),
        "files": available if list_only else extracted,
    }


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("slug", help="Kenney asset slug, e.g. nature-kit, furniture-kit, city-kit-suburban, car-kit")
    ap.add_argument("--filter", default=None, help="Optional case-insensitive filename substring filter (e.g. palm, chair, car)")
    ap.add_argument("--list", action="store_true", help="List available .glb models in pack without writing files")
    args = ap.parse_args()

    res = fetch_pack(args.slug, filter_substr=args.filter, list_only=args.list)
    print(json.dumps(res, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
