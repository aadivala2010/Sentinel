"""Build the scroll-scrubbed film from the original NASA SVS web clips.

Downloaded sources stay in media/source/, outside the production bundle. The
aligned Sindh stills are the existing project's Sentinel-2 case-study imagery.
Requires FFmpeg with libx264 and libwebp.
"""

import json
import subprocess
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "media" / "source"
OUTPUT = ROOT / "public" / "media" / "landing"
CASE = ROOT / "public" / "case-studies" / "sindh-2022"
SVS = "https://svs.gsfc.nasa.gov/vis/a010000/a014800/a014858/"
TRANSITION_SECONDS = 0.5

# Durations place the visual beats near 20, 38, 58, 80 and 100 percent.
SHOTS = [
    ("arrival", "L9_SlowPush_Web.mp4", 4, 12),
    ("exploration", "L9_CloseRotation_Web.mp4", 0, 9),
    ("perspective", "L9_EarthReveal_Web.mp4", 0, 9),
    ("orbital-motion", "L9_SolarPanelView_Web.mp4", 0, 3),
    ("before", "before.jpg", 0, 4),
    ("after", "after.jpg", 0, 4),
    ("analysis", "overlay.jpg", 0, 4),
    ("destination", "L9_Day-NightBoundary_Web.mp4", 4, 11),
]
VARIANTS = [("desktop", 1600, 900, 24, 23, 3), ("mobile", 960, 540, 15, 23, 2)]


def probe(path: Path) -> dict:
    return json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries",
        "format=duration,size:stream=width,height,r_frame_rate,nb_frames",
        "-of", "json", str(path),
    ], text=True))


def run(command: list[str]) -> None:
    subprocess.run(command, check=True)


def encode(name: str, width: int, height: int, fps: int, crf: int, keyframe: int) -> dict:
    inputs = []
    filters = []
    clip_metadata = []
    for index, (key, filename, start, duration) in enumerate(SHOTS):
        still = filename.endswith(".jpg")
        path = CASE / filename if still else SOURCE / filename
        if not path.is_file():
            raise FileNotFoundError(path)
        if still:
            inputs += ["-loop", "1", "-framerate", str(fps), "-t", str(duration), "-i", str(path)]
            fit = f"scale=-2:{height}:flags=lanczos,pad={width}:{height}:ow-iw:0:black"
        else:
            inputs += ["-ss", str(start), "-t", str(duration), "-i", str(path)]
            fit = f"scale={width}:{height}:flags=lanczos"
        filters.append(f"[{index}:v]fps={fps},{fit},setsar=1,format=yuv420p,settb=AVTB,setpts=PTS-STARTPTS[v{index}]")
        if not still:
            original = probe(path)
            video = next(stream for stream in original["streams"] if "width" in stream)
            clip_metadata.append({
                "beat": key,
                "originalFilename": filename,
                "sourceUrl": SVS + filename,
                "sourceResolution": [video["width"], video["height"]],
                "sourceDurationSeconds": float(original["format"]["duration"]),
                "selectedRangeSeconds": [start, start + duration],
            })

    elapsed = SHOTS[0][3]
    previous = "v0"
    for index in range(1, len(SHOTS)):
        transition = "fade" if SHOTS[index - 1][0] in ("before", "after") else "fadeblack"
        offset = elapsed - TRANSITION_SECONDS
        label = f"mix{index}"
        filters.append(f"[{previous}][v{index}]xfade=transition={transition}:duration={TRANSITION_SECONDS}:offset={offset:.3f}[{label}]")
        previous = label
        elapsed += SHOTS[index][3] - TRANSITION_SECONDS

    target = OUTPUT / f"{name}.mp4"
    run([
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *inputs,
        "-filter_complex", ";".join(filters), "-map", f"[{previous}]",
        "-an", "-c:v", "libx264", "-preset", "medium", "-crf", str(crf),
        "-pix_fmt", "yuv420p", "-g", str(keyframe), "-keyint_min", str(keyframe),
        "-sc_threshold", "0", "-movflags", "+faststart", str(target),
    ])
    info = probe(target)
    video = next(stream for stream in info["streams"] if "width" in stream)
    print(f"{name}: {info['format']['duration']}s, {target.stat().st_size / 1_000_000:.1f} MB", flush=True)
    return {
        "path": f"/media/landing/{name}.mp4",
        "optimizedFilename": target.name,
        "resolution": [video["width"], video["height"]],
        "fps": fps,
        "durationSeconds": float(info["format"]["duration"]),
        "frameCount": int(video["nb_frames"]),
        "bytes": target.stat().st_size,
        "sourceClips": clip_metadata,
    }


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    variants = {}
    for args in VARIANTS:
        name = args[0]
        variants[name] = encode(*args)

    stills = OUTPUT / "stills"
    stills.mkdir(exist_ok=True)
    still_metadata = []
    for name, second in (("exploration", 15), ("perspective", 25), ("destination", 47)):
        run([
            "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
            "-ss", str(second), "-i", str(OUTPUT / "mobile.mp4"),
            "-frames:v", "1", "-c:v", "libwebp", "-quality", "70", str(stills / f"{name}.webp"),
        ])
        still_metadata.append({"filename": f"{name}.webp", "sourceVariant": "mobile", "timeSeconds": second})

    poster = SOURCE / "Landsat9-PushIn.jpg"
    if not poster.is_file():
        raise FileNotFoundError(poster)
    run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(poster), "-vf", "scale=1600:-2:flags=lanczos", "-frames:v", "1", "-c:v", "libwebp", "-quality", "72", str(OUTPUT / "poster.webp")])
    manifest = {
        "credit": "NASA's Goddard Space Flight Center; visualization by Ross K. Walter (SSAI)",
        "sourcePage": "https://svs.gsfc.nasa.gov/14858/",
        "usage": "Illustrative Landsat 9 animation. Sentinel analyzes Copernicus Sentinel-2 imagery. NASA and USGS do not endorse Sentinel.",
        "model": {
            "filename": "landsat-9.glb",
            "sourceUrl": "https://assets.science.nasa.gov/content/dam/science/missions/landsat/2026/05/Landsat9Kit_Assembled_final.glb",
            "sourcePage": "https://science.nasa.gov/mission/landsat/outreach/landsat-9-3d-model/",
            "bytes": (ROOT / "public" / "models" / "landsat-9.glb").stat().st_size,
            "usage": "Illustrative NASA 3D model. Sentinel flood analysis uses Copernicus Sentinel-2 imagery.",
        },
        "film": {
            "transitionSeconds": TRANSITION_SECONDS,
            "shotOrder": [shot[0] for shot in SHOTS],
            "variants": variants,
            "stills": still_metadata,
        },
        "poster": {
            "originalFilename": poster.name,
            "sourceUrl": SVS + poster.name,
            "sourceResolution": [3840, 2160],
            "optimizedFilename": "poster.webp",
            "bytes": (OUTPUT / "poster.webp").stat().st_size,
        },
        "caseStudy": {
            "name": "Sindh, Pakistan — 2022 monsoon floods",
            "source": "Copernicus Sentinel-2 Level-2A, European Union / ESA",
            "beforeAcquisition": "S2B_42RUQ_20220627_0_L2A",
            "afterAcquisition": "S2A_42RUQ_20220910_0_L2A",
            "images": [
                {"originalFilename": name + ".jpg", "path": "/case-studies/sindh-2022/" + name + ".jpg", "resolution": [804, 672]}
                for name in ("before", "after", "overlay")
            ],
        },
    }
    (OUTPUT / "manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
