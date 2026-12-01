import type { AnalysisSettings, GridSpec, SceneGrid, SensitivityPoint, Stats } from "./types";

/** Sentinel-2 L2A Scene Classification values treated as unusable. */
export const SCL_INVALID = new Set([0, 1, 2, 3, 8, 9, 10, 11]);
export const SCL_CLOUD = new Set([3, 8, 9, 10, 11]);
export const SCL_NODATA = new Set([0, 1, 2]);

export function normalizedDifference(a: number, b: number): number {
  const denominator = a + b;
  if (!Number.isFinite(denominator) || Math.abs(denominator) < 1e-6) return Number.NaN;
  return (a - b) / denominator;
}

export function isReflectanceValid(value: number): boolean {
  return Number.isFinite(value) && value > -0.15 && value < 1.6;
}

export interface SceneDerived {
  ndwi: Float32Array;
  mndwi: Float32Array;
  valid: Uint8Array;
  cloud: Uint8Array;
  nodata: Uint8Array;
  water: Uint8Array;
}

export function deriveScene(scene: SceneGrid, settings: AnalysisSettings, width: number, height: number): SceneDerived {
  const n = scene.green.length;
  const ndwi = new Float32Array(n);
  const mndwi = new Float32Array(n);
  const valid = new Uint8Array(n);
  const cloud = new Uint8Array(n);
  const nodata = new Uint8Array(n);
  const water = new Uint8Array(n);

  for (let i = 0; i < n; i++) {
    const scl = scene.scl[i];
    const green = scene.green[i];
    const nir = scene.nir[i];
    const swir = scene.swir[i];
    if (SCL_CLOUD.has(scl)) cloud[i] = 1;
    if (SCL_NODATA.has(scl)) nodata[i] = 1;
    if (SCL_INVALID.has(scl)) continue;
    if (![green, nir, swir].every(isReflectanceValid)) {
      nodata[i] = 1;
      continue;
    }
    const nw = normalizedDifference(green, nir);
    const mw = normalizedDifference(green, swir);
    if (!Number.isFinite(nw) || !Number.isFinite(mw)) continue;
    ndwi[i] = nw;
    mndwi[i] = mw;
    valid[i] = 1;

    const ndwiWater = nw > settings.ndwiThreshold;
    const mndwiWater = mw > settings.mndwiThreshold;
    water[i] = settings.method === "ndwi" ? +ndwiWater
      : settings.method === "mndwi" ? +mndwiWater
      : +(ndwiWater && mndwiWater);
  }

  if (settings.denoise) water.set(majority3x3(water, valid, width, height));
  return { ndwi, mndwi, valid, cloud, nodata, water };
}

/** 3×3 majority filter constrained to valid pixels. */
export function majority3x3(mask: Uint8Array, valid: Uint8Array, w: number, h: number): Uint8Array {
  if (w < 3 || h < 3) return mask;
  const out = mask.slice();
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (!valid[idx]) continue;
      let votes = 0, cells = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const j = (y + dy) * w + (x + dx);
          if (!valid[j]) continue;
          cells++;
          if (mask[j]) votes++;
        }
      }
      if (cells >= 5) out[idx] = votes * 2 > cells ? 1 : 0;
    }
  }
  return out;
}

export interface ClassificationOutput {
  mask: Uint8Array;
  stats: Stats;
  sensitivity: SensitivityPoint[];
}

export function classify(
  before: SceneDerived,
  after: SceneDerived,
  grid: GridSpec,
  inside: Uint8Array,
  settings: AnalysisSettings,
): ClassificationOutput {
  const n = before.water.length;
  const mask = new Uint8Array(n);
  const pixelArea = (grid.pixelSize * grid.pixelSize) / 1_000_000;

  let totalPixels = 0;
  let validPixels = 0;
  let newPixels = 0;
  let persistentPixels = 0;
  let recededPixels = 0;
  let cloudPixels = 0;
  let unknownPixels = 0;
  let ndwiAgree = 0;
  let ndwiComparable = 0;

  for (let i = 0; i < n; i++) {
    if (!inside[i]) continue;
    totalPixels++;
    const bothValid = before.valid[i] === 1 && after.valid[i] === 1;
    if (before.cloud[i] || after.cloud[i]) cloudPixels++;
    if (!bothValid) {
      unknownPixels++;
      mask[i] = 3;
      continue;
    }
    validPixels++;
    if (before.water[i] && after.water[i]) {
      persistentPixels++;
      mask[i] = 2;
    } else if (!before.water[i] && after.water[i]) {
      newPixels++;
      mask[i] = 1;
    } else if (before.water[i] && !after.water[i]) {
      recededPixels++;
    }
    const ndwiBefore = before.ndwi[i] > settings.ndwiThreshold;
    const ndwiAfter = after.ndwi[i] > settings.ndwiThreshold;
    const mndwiBefore = before.mndwi[i] > settings.mndwiThreshold;
    const mndwiAfter = after.mndwi[i] > settings.mndwiThreshold;
    ndwiComparable += 2;
    if (ndwiBefore === mndwiBefore) ndwiAgree++;
    if (ndwiAfter === mndwiAfter) ndwiAgree++;
  }

  const stats: Stats = {
    totalAreaKm2: totalPixels * pixelArea,
    validAreaKm2: validPixels * pixelArea,
    newWaterAreaKm2: newPixels * pixelArea,
    persistentAreaKm2: persistentPixels * pixelArea,
    recededAreaKm2: recededPixels * pixelArea,
    cloudAreaKm2: cloudPixels * pixelArea,
    unknownAreaKm2: unknownPixels * pixelArea,
    aoiAreaKm2: totalPixels * pixelArea,
    validCoverage: totalPixels ? validPixels / totalPixels : 0,
    cloudCoverage: totalPixels ? cloudPixels / totalPixels : 0,
    newWaterFractionOfValid: validPixels ? newPixels / validPixels : 0,
    newWaterFractionOfAoi: totalPixels ? newPixels / totalPixels : 0,
    agreement: ndwiComparable ? ndwiAgree / ndwiComparable : 0,
    validPixels,
    totalPixels,
    newWaterPixels: newPixels,
    persistentPixels,
    unknownPixels,
    cloudPixels,
  };

  const sensitivity: SensitivityPoint[] = [-0.2, -0.1, 0, 0.1, 0.2].map(offset => {
    const nt = Math.max(-0.8, Math.min(0.8, settings.ndwiThreshold + offset));
    const mt = Math.max(-0.8, Math.min(0.8, settings.mndwiThreshold + offset));
    // Re-run the same spatial filter at each threshold so the sweep compares
    // like with like. The baseline (offset 0) then equals the reported area.
    const beforeWaterMask = new Uint8Array(n);
    const afterWaterMask = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      if (before.valid[i] !== 1 || after.valid[i] !== 1) continue;
      beforeWaterMask[i] = +waterAt(before, i, settings.method, nt, mt);
      afterWaterMask[i] = +waterAt(after, i, settings.method, nt, mt);
    }
    if (settings.denoise) {
      beforeWaterMask.set(majority3x3(beforeWaterMask, before.valid, grid.width, grid.height));
      afterWaterMask.set(majority3x3(afterWaterMask, after.valid, grid.width, grid.height));
    }
    let count = 0;
    for (let i = 0; i < n; i++) {
      if (!inside[i] || before.valid[i] !== 1 || after.valid[i] !== 1) continue;
      if (!beforeWaterMask[i] && afterWaterMask[i]) count++;
    }
    const area = count * pixelArea;
    return {
      offset,
      ndwiThreshold: Number(nt.toFixed(3)),
      mndwiThreshold: Number(mt.toFixed(3)),
      newWaterAreaKm2: area,
      deltaPct: newPixels ? (area - newPixels * pixelArea) / (newPixels * pixelArea) : 0,
    };
  });

  return { mask, stats, sensitivity };
}

function waterAt(scene: SceneDerived, i: number, method: AnalysisSettings["method"], nt: number, mt: number): boolean {
  const nw = scene.ndwi[i] > nt;
  const mw = scene.mndwi[i] > mt;
  if (method === "ndwi") return nw;
  if (method === "mndwi") return mw;
  return nw && mw;
}

export function reliabilityFor(stats: Stats): { level: "good" | "limited" | "insufficient"; note: string } {
  if (stats.totalPixels === 0) {
    return { level: "insufficient", note: "The analysis region contains no analysable pixels." };
  }
  if (stats.validCoverage >= 0.65) {
    return {
      level: "good",
      note: `Both acquisitions were usable for ${(stats.validCoverage * 100).toFixed(1)}% of the region.`,
    };
  }
  if (stats.validCoverage >= 0.3) {
    return {
      level: "limited",
      note: `Only ${(stats.validCoverage * 100).toFixed(1)}% of the region had valid observations in both scenes. Treat the extent as indicative.`,
    };
  }
  return {
    level: "insufficient",
    note: `Only ${(stats.validCoverage * 100).toFixed(1)}% of the region had valid observations in both scenes — below the 30% threshold for a usable comparison.`,
  };
}

/** Convert reflectance to a display-ready true-colour buffer. */
export function trueColor(
  red: Float32Array, green: Float32Array, blue: Float32Array, width: number, height: number,
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const r = stretch(red[i]);
    const g = stretch(green[i]);
    const b = stretch(blue[i]);
    out[i * 4] = r;
    out[i * 4 + 1] = g;
    out[i * 4 + 2] = b;
    out[i * 4 + 3] = 255;
  }
  return out;
}

function stretch(value: number): number {
  if (!Number.isFinite(value)) return 8;
  const v = Math.max(0, Math.min(1, (value - 0.012) / 0.3));
  return Math.round(Math.pow(v, 0.82) * 255);
}

export function quantizeIndex(values: Float32Array): Int16Array {
  const out = new Int16Array(values.length);
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    out[i] = Number.isFinite(v) ? Math.max(-30000, Math.min(30000, Math.round(v * 10000))) : -32768;
  }
  return out;
}
