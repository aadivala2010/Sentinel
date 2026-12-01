"""Compare the cached Thessaly flood mask with Copernicus EMSR692 AOI05.

Run after `npm run cases` with the packages in requirements-validation.txt.
The EMS product was acquired at 09:15 on 2023-09-10, 15 minutes before
SENTINEL's after scene. This is inter-product agreement, not ground truth.
"""

from __future__ import annotations

import io
import json
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile

import numpy as np
from PIL import Image
from pyproj import Transformer
from shapely import contains_xy, union_all
from shapely.geometry import box, shape


ROOT = Path(__file__).resolve().parents[1]
CASE = ROOT / "public/case-studies/thessaly-2023"
SOURCE = "https://rapidmapping.emergency.copernicus.eu/backend/EMSR692/AOI05/DEL_PRODUCT/EMSR692_AOI05_DEL_PRODUCT_v2.zip"
PREFIX = "EMSR692_AOI05_DEL_PRODUCT_"


def features(archive: ZipFile, layer: str):
    data = json.loads(archive.read(f"{PREFIX}{layer}_v2.json"))
    return data["features"]


def clipped_union(items, region):
    return union_all([
        geometry.intersection(region)
        for item in items
        if (geometry := shape(item["geometry"])).intersects(region)
    ])


def main() -> None:
    record = json.loads((CASE / "analysis.json").read_text(encoding="utf-8"))
    if record["stats"]["validCoverage"] != 1:
        raise ValueError("The cached case no longer has complete valid coverage; add its valid-pixel raster before comparing.")
    if record["after"]["datetime"][:10] != "2023-09-10":
        raise ValueError("The after acquisition has changed; review reference timing before comparing.")

    grid = record["grid"]
    height, width = grid["height"], grid["width"]
    rgba = np.asarray(Image.open(CASE / "mask.png").convert("RGBA"))
    if rgba.shape[:2] != (height, width):
        raise ValueError("Cached mask and analysis grid disagree.")
    predicted = (rgba[:, :, 0] == 34) & (rgba[:, :, 1] == 211) & (rgba[:, :, 2] == 238) & (rgba[:, :, 3] > 0)

    x = grid["bboxUtm"][0] + (np.arange(width) + 0.5) * grid["pixelSize"]
    y = grid["bboxUtm"][3] - (np.arange(height) + 0.5) * grid["pixelSize"]
    xx, yy = np.meshgrid(x, y)
    lon, lat = Transformer.from_crs(f"EPSG:{grid['epsg']}", "EPSG:4326", always_xy=True).transform(xx, yy)
    west, south, east, north = record["bbox"]
    selected = (lon >= west) & (lon <= east) & (lat >= south) & (lat <= north)
    region = box(west, south, east, north)

    with urlopen(SOURCE, timeout=90) as response:
        archive = ZipFile(io.BytesIO(response.read()))
    flood = clipped_union(
        [feature for feature in features(archive, "observedEventA") if feature["properties"].get("notation") == "Flooded area"],
        region,
    )
    trace = clipped_union(
        [feature for feature in features(archive, "observedEventA") if feature["properties"].get("notation") == "Flood trace"],
        region,
    )
    footprints = features(archive, "imageFootprintA")
    analysed = clipped_union(
        [feature for feature in footprints if feature["properties"].get("obj_type") == "Image Footprint" and feature["properties"].get("or_src_id") == 2],
        region,
    )
    excluded = clipped_union(
        [feature for feature in footprints if feature["properties"].get("obj_type") == "Not Analysed"],
        region,
    )
    reference = contains_xy(flood, lon, lat)
    comparable = selected & contains_xy(analysed, lon, lat) & ~contains_xy(excluded, lon, lat) & ~contains_xy(trace, lon, lat)

    tp = int(np.count_nonzero(comparable & predicted & reference))
    fp = int(np.count_nonzero(comparable & predicted & ~reference))
    fn = int(np.count_nonzero(comparable & ~predicted & reference))
    tn = int(np.count_nonzero(comparable & ~predicted & ~reference))
    cell_area = grid["pixelSize"] ** 2 / 1_000_000
    result = {
        "reference": "Copernicus EMS Rapid Mapping EMSR692 AOI05 DEL_PRODUCT v2",
        "reference_url": SOURCE,
        "reference_acquisition": "2023-09-10T09:15:00",
        "sentinel_after_acquisition": record["after"]["datetime"],
        "method": "Pixel-centre comparison at the 20 m SENTINEL UTM grid; EMS Flooded area is positive. Flood trace, Not Analysed, and locations outside the EMS image footprint are excluded.",
        "counts": {"tp": tp, "fp": fp, "fn": fn, "tn": tn},
        "comparable_area_km2": (tp + fp + fn + tn) * cell_area,
        "reference_water_area_km2": (tp + fn) * cell_area,
        "sentinel_water_area_on_common_area_km2": (tp + fp) * cell_area,
        "area_difference_km2": (fp - fn) * cell_area,
        "precision": tp / (tp + fp) if tp + fp else None,
        "recall": tp / (tp + fn) if tp + fn else None,
        "f1": 2 * tp / (2 * tp + fp + fn) if 2 * tp + fp + fn else None,
        "iou": tp / (tp + fp + fn) if tp + fp + fn else None,
        "coverage_of_selected_area": (tp + fp + fn + tn) / int(np.count_nonzero(selected)),
        "limitations": "The EMS and SENTINEL masks use different sensors and methods. EMS is an independent map, not ground truth. The comparison excludes flood-trace polygons and depends on the published cached SENTINEL raster.",
    }
    (ROOT / "src/content/case-studies/thessaly-validation.json").write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
