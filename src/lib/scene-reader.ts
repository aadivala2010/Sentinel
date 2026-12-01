import { fromUrl } from "geotiff";
import proj4 from "proj4";
import type { GridSpec, SceneGrid, StacItem } from "./types";

export type BandKey = "blue" | "green" | "red" | "nir" | "swir" | "swir22" | "scl";

const BAND_LABELS: Record<BandKey, string> = {
  blue: "B02 blue",
  green: "B03 green",
  red: "B04 red",
  nir: "B08 near-infrared",
  swir: "B11 shortwave-infrared",
  swir22: "B12 shortwave-infrared",
  scl: "SCL scene classification",
};

export class SceneReadError extends Error {
  code: string;
  constructor(message: string, code = "BAND_READ_FAILED") {
    super(message);
    this.name = "SceneReadError";
    this.code = code;
  }
}

interface ReadOptions {
  signal?: AbortSignal;
  onProgress?: (message: string, fraction: number) => void;
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function readBandOnce(
  item: StacItem,
  key: BandKey,
  grid: GridSpec,
  width: number,
  height: number,
  signal?: AbortSignal,
): Promise<Float32Array> {
  const asset = item.assets[key];
  if (!asset?.href) throw new SceneReadError(`This acquisition does not publish a ${BAND_LABELS[key]} asset.`, "MISSING_ASSET");
  if (signal?.aborted) throw new SceneReadError("The analysis was cancelled.", "ABORTED");

  let tiff;
  try {
    tiff = await fromUrl(asset.href, { allowFullFile: false });
  } catch {
    throw new SceneReadError(`Could not open the ${BAND_LABELS[key]} Cloud-Optimized GeoTIFF. The archive may be temporarily unavailable.`, "COG_OPEN_FAILED");
  }

  {
    const base = await tiff.getImage(0);
    const [baseResX, baseResY] = base.getResolution();
    if (!Number.isFinite(baseResX) || !Number.isFinite(baseResY) || baseResX === 0 || baseResY === 0) {
      throw new SceneReadError("The GeoTIFF does not expose a usable affine transform.", "INVALID_GEOREFERENCE");
    }

    // The archive publishes reduced-resolution overviews. Read the closest
    // overview at or below the requested analysis resolution instead of
    // decoding native 10 m tiles and downsampling them in memory.
    let image = base;
    try {
      const count = Math.min(await tiff.getImageCount(), 5);
      let best = Math.abs(baseResX) <= grid.pixelSize * 1.05 ? Math.abs(baseResX) : 0;
      for (let i = 1; i < count; i++) {
        const overview = await tiff.getImage(i);
        const factor = base.getWidth() / overview.getWidth();
        const oxRes = Math.abs(baseResX) * factor;
        if (oxRes > best && oxRes <= grid.pixelSize * 1.05) {
          best = oxRes;
          image = overview;
        }
      }
    } catch {
      image = base;
    }

    // Internal COG overviews often omit their own affine transform. They
    // retain the base image footprint, so derive their pixel size from it.
    const [imgMinX, imgMinY, imgMaxX, imgMaxY] = base.getBoundingBox();
    const resX = Math.abs(baseResX) * base.getWidth() / image.getWidth();
    const resY = Math.abs(baseResY) * base.getHeight() / image.getHeight();

    // Grid bbox is in the AOI's UTM CRS; translate it to the scene CRS when they differ.
    const [gMinX, gMinY, gMaxX, gMaxY] = grid.bboxUtm;
    let srcMinX = gMinX, srcMinY = gMinY, srcMaxX = gMaxX, srcMaxY = gMaxY;
    if (grid.epsg !== item.epsg) {
      const corners = [
        proj4(`EPSG:${grid.epsg}`, `EPSG:${item.epsg}`, [gMinX, gMinY]),
        proj4(`EPSG:${grid.epsg}`, `EPSG:${item.epsg}`, [gMaxX, gMinY]),
        proj4(`EPSG:${grid.epsg}`, `EPSG:${item.epsg}`, [gMaxX, gMaxY]),
        proj4(`EPSG:${grid.epsg}`, `EPSG:${item.epsg}`, [gMinX, gMaxY]),
      ];
      const xs = corners.map(c => c[0]);
      const ys = corners.map(c => c[1]);
      srcMinX = Math.min(...xs); srcMaxX = Math.max(...xs);
      srcMinY = Math.min(...ys); srcMaxY = Math.max(...ys);
    }

    if (srcMaxX < imgMinX || srcMinX > imgMaxX || srcMaxY < imgMinY || srcMinY > imgMaxY) {
      throw new SceneReadError("The selected area falls outside this acquisition's footprint.", "OUTSIDE_FOOTPRINT");
    }

    const window = [
      Math.max(0, Math.floor((srcMinX - imgMinX) / resX) - 1),
      Math.max(0, Math.floor((imgMaxY - srcMaxY) / resY) - 1),
      Math.min(image.getWidth(), Math.ceil((srcMaxX - imgMinX) / resX) + 1),
      Math.min(image.getHeight(), Math.ceil((imgMaxY - srcMinY) / resY) + 1),
    ];
    if (window[2] - window[0] < 2 || window[3] - window[1] < 2) {
      throw new SceneReadError("The analysis window is smaller than two source pixels.", "WINDOW_TOO_SMALL");
    }

    const rasters = await image.readRasters({ window, samples: [0] });
    const source = rasters[0] as ArrayLike<number>;
    const sourceWidth = window[2] - window[0];
    const sourceHeight = window[3] - window[1];
    const out = new Float32Array(width * height);
    const offset = item.offsetApplied ? 0 : -0.1;
    const transform = grid.epsg === item.epsg ? null : proj4(`EPSG:${grid.epsg}`, `EPSG:${item.epsg}`);
    const [minX, , , maxY] = grid.bboxUtm;
    for (let y = 0; y < height; y++) {
      if (signal?.aborted) throw new SceneReadError("The analysis was cancelled.", "ABORTED");
      for (let x = 0; x < width; x++) {
        const gridPoint: [number, number] = [minX + (x + 0.5) * grid.pixelSize, maxY - (y + 0.5) * grid.pixelSize];
        const [sceneX, sceneY] = transform ? transform.forward(gridPoint) : gridPoint;
        const sourceX = (sceneX - imgMinX) / resX - 0.5 - window[0];
        const sourceY = (imgMaxY - sceneY) / resY - 0.5 - window[1];
        const raw = key === "scl"
          ? nearestSample(source, sourceWidth, sourceHeight, sourceX, sourceY)
          : bilinearSample(source, sourceWidth, sourceHeight, sourceX, sourceY);
        out[y * width + x] = key === "scl" ? raw : Number.isFinite(raw) && raw !== 0 ? raw * 0.0001 + offset : Number.NaN;
      }
    }
    return out;
  }
}

function nearestSample(source: ArrayLike<number>, width: number, height: number, x: number, y: number): number {
  const px = Math.round(x), py = Math.round(y);
  return px >= 0 && py >= 0 && px < width && py < height ? source[py * width + px] : 0;
}

function bilinearSample(source: ArrayLike<number>, width: number, height: number, x: number, y: number): number {
  if (x < 0 || y < 0 || x > width - 1 || y > height - 1) return Number.NaN;
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const x1 = Math.min(x0 + 1, width - 1), y1 = Math.min(y0 + 1, height - 1);
  const a = source[y0 * width + x0], b = source[y0 * width + x1];
  const c = source[y1 * width + x0], d = source[y1 * width + x1];
  if (![a, b, c, d].every(value => Number.isFinite(value) && value !== 0)) return Number.NaN;
  const dx = x - x0, dy = y - y0;
  return (a * (1 - dx) + b * dx) * (1 - dy) + (c * (1 - dx) + d * dx) * dy;
}

async function readBand(
  item: StacItem,
  key: BandKey,
  grid: GridSpec,
  width: number,
  height: number,
  signal?: AbortSignal,
): Promise<Float32Array> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await readBandOnce(item, key, grid, width, height, signal);
    } catch (error) {
      lastError = error;
      if (error instanceof SceneReadError && ["MISSING_ASSET", "OUTSIDE_FOOTPRINT", "WINDOW_TOO_SMALL", "ABORTED"].includes(error.code)) throw error;
      if (signal?.aborted) throw error;
      await sleep(700 * (attempt + 1));
    }
  }
  if (lastError instanceof SceneReadError) throw lastError;
  throw new SceneReadError(`Sample satellite data could not be retrieved after three attempts (${BAND_LABELS[key]}): ${lastError instanceof Error ? lastError.message : String(lastError)}.`, "BAND_READ_FAILED");
}

// Each band is an independent range-request stream. Running a few at once hides
// per-request latency without saturating a typical browser connection.
const BAND_CONCURRENCY = 3;

export async function readScene(item: StacItem, grid: GridSpec, options: ReadOptions = {}): Promise<SceneGrid> {
  const bands: BandKey[] = ["blue", "green", "red", "nir", "swir", "swir22", "scl"];
  const arrays: Partial<Record<BandKey, Float32Array>> = {};
  const queue = [...bands];
  let done = 0;

  const consume = async () => {
    for (;;) {
      const key = queue.shift();
      if (!key) return;
      if (options.signal?.aborted) throw new SceneReadError("The analysis was cancelled.", "ABORTED");
      options.onProgress?.(`Retrieving ${BAND_LABELS[key]}`, done / bands.length);
      arrays[key] = await readBand(item, key, grid, grid.width, grid.height, options.signal);
      done++;
      options.onProgress?.(`Retrieved ${BAND_LABELS[key]}`, done / bands.length);
    }
  };

  await Promise.all(Array.from({ length: Math.min(BAND_CONCURRENCY, bands.length) }, consume));
  const scl = new Uint8Array(grid.width * grid.height);
  for (let i = 0; i < scl.length; i++) scl[i] = arrays.scl![i];
  return {
    blue: arrays.blue!,
    green: arrays.green!,
    red: arrays.red!,
    nir: arrays.nir!,
    swir: arrays.swir!,
    swir22: arrays.swir22!,
    scl,
  };
}
