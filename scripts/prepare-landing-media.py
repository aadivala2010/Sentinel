"""Build local WebP scroll frames from NASA SVS web masters.

Keep the downloaded source movies in media/source, outside Vite's public folder.
Run this script from the repository root after downloading the named SVS files.
"""

import json
import subprocess
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "media" / "source"
OUTPUT = ROOT / "public" / "media" / "landing"
SVS = "https://svs.gsfc.nasa.gov/vis/a010000/a014800/a014858/"
CLIPS = (
    ("arrival", "L9_SlowPush_Web.mp4", 4, 12),
    ("exploration", "L9_CloseRotation_Web.mp4", 0, 7),
    ("perspective", "L9_EarthReveal_Web.mp4", 0, 10),
    ("orbital-motion", "L9_SolarPanelView_Web.mp4", 0, 3),
    ("destination", "L9_Day-NightBoundary_Web.mp4", 4, 13),
)
VARIANTS = (("desktop", 1600, 24, 58), ("mobile", 960, 15, 54))


def probe(path: Path) -> dict:
    return json.loads(
        subprocess.check_output(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration,size:stream=width,height,r_frame_rate", "-of", "json", str(path)],
            text=True,
        )
    )


def run(command: list[str]) -> None:
    subprocess.run(command, check=True)


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    manifest = {
        "credit": "NASA's Goddard Space Flight Center; visualization by Ross K. Walter (SSAI)",
        "sourcePage": "https://svs.gsfc.nasa.gov/14858/",
        "usage": "Illustrative Landsat 9 animation. Sentinel's analysis uses Copernicus Sentinel-2 imagery. NASA and USGS do not endorse Sentinel.",
        "clips": {},
    }
    for key, filename, start, length in CLIPS:
        source = SOURCE / filename
        if not source.is_file():
            raise FileNotFoundError(source)
        metadata = probe(source)
        video = next(stream for stream in metadata["streams"] if "width" in stream)
        record = {
            "originalFilename": filename,
            "sourceUrl": SVS + filename,
            "sourceResolution": [video["width"], video["height"]],
            "sourceDurationSeconds": float(metadata["format"]["duration"]),
            "selectedRangeSeconds": [start, start + length],
            "variants": {},
        }
        for variant, width, fps, quality in VARIANTS:
            folder = OUTPUT / variant / key
            folder.mkdir(parents=True, exist_ok=True)
            run([
                "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
                "-ss", str(start), "-t", str(length), "-i", str(source),
                "-vf", f"fps={fps},scale={width}:-2:flags=lanczos",
                "-an", "-c:v", "libwebp", "-quality", str(quality),
                "-compression_level", "3", "-start_number", "0",
                str(folder / "%04d.webp"),
            ])
            frames = sorted(folder.glob("*.webp"))
            record["variants"][variant] = {
                "path": f"/media/landing/{variant}/{key}/",
                "optimizedFilename": "%04d.webp",
                "frameCount": len(frames),
                "fps": fps,
                "width": width,
                "bytes": sum(frame.stat().st_size for frame in frames),
            }
            print(f"{key} {variant}: {len(frames)} frames", flush=True)
        manifest["clips"][key] = record

    poster = SOURCE / "Landsat9-PushIn.jpg"
    if not poster.is_file():
        raise FileNotFoundError(poster)
    run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(poster), "-vf", "scale=1600:-2:flags=lanczos", "-frames:v", "1", "-c:v", "libwebp", "-quality", "72", str(OUTPUT / "poster.webp")])
    manifest["poster"] = {
        "originalFilename": poster.name,
        "sourceUrl": SVS + poster.name,
        "sourceResolution": [3840, 2160],
        "optimizedFilename": "poster.webp",
        "bytes": (OUTPUT / "poster.webp").stat().st_size,
    }
    manifest["caseStudy"] = {
        "name": "Sindh, Pakistan — 2022 monsoon floods",
        "source": "Copernicus Sentinel-2 Level-2A, European Union / ESA",
        "beforeAcquisition": "S2B_42RUQ_20220627_0_L2A",
        "afterAcquisition": "S2A_42RUQ_20220910_0_L2A",
        "images": [
            {"originalFilename": "before.jpg", "path": "/case-studies/sindh-2022/before.jpg", "resolution": [804, 672]},
            {"originalFilename": "after.jpg", "path": "/case-studies/sindh-2022/after.jpg", "resolution": [804, 672]},
            {"originalFilename": "overlay.jpg", "path": "/case-studies/sindh-2022/overlay.jpg", "resolution": [804, 672]},
        ],
    }
    (OUTPUT / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
