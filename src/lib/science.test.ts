import { describe, expect, it } from "vitest";
import {
  classify,
  deriveScene,
  isReflectanceValid,
  majority3x3,
  normalizedDifference,
  reliabilityFor,
} from "./science";
import type { SceneDerived } from "./science";
import type { AnalysisSettings, SceneGrid } from "./types";

const settings: AnalysisSettings = {
  ndwiThreshold: 0,
  mndwiThreshold: 0,
  method: "combined",
  denoise: false,
  pixelSize: 10,
  maxGrid: 1400,
};

function scene(values: Partial<SceneGrid> = {}): SceneGrid {
  const n = values.green?.length ?? 1;
  return {
    blue: values.blue ?? new Float32Array(n),
    green: values.green ?? new Float32Array(n),
    red: values.red ?? new Float32Array(n),
    nir: values.nir ?? new Float32Array(n),
    swir: values.swir ?? new Float32Array(n),
    swir22: values.swir22 ?? new Float32Array(n),
    scl: values.scl ?? new Uint8Array(n).fill(4),
  };
}

const water = { green: 0.3, nir: 0.04, swir: 0.05 };
const land = { green: 0.08, nir: 0.4, swir: 0.3 };

function fill(values: { green: number; nir: number; swir: number }, n: number) {
  return scene({
    green: new Float32Array(n).fill(values.green),
    nir: new Float32Array(n).fill(values.nir),
    swir: new Float32Array(n).fill(values.swir),
  });
}

describe("normalizedDifference", () => {
  it("returns the normalised difference for a valid pair", () => {
    expect(normalizedDifference(0.3, 0.05)).toBeCloseTo(0.7142857, 6);
  });

  it("does not divide by zero", () => {
    expect(normalizedDifference(0, 0)).toBeNaN();
  });
});

describe("reflectance validation", () => {
  it("accepts realistic surface reflectance and rejects sentinel fill values", () => {
    expect(isReflectanceValid(0)).toBe(true);
    expect(isReflectanceValid(0.42)).toBe(true);
    expect(isReflectanceValid(-0.2)).toBe(false);
    expect(isReflectanceValid(2)).toBe(false);
    expect(isReflectanceValid(Number.NaN)).toBe(false);
  });
});

describe("deriveScene", () => {
  it("classifies water and land with NDWI and MNDWI", () => {
    const result = deriveScene(
      scene({
        green: new Float32Array([water.green, land.green]),
        nir: new Float32Array([water.nir, land.nir]),
        swir: new Float32Array([water.swir, land.swir]),
      }),
      settings,
      2,
      1,
    );
    expect(Array.from(result.water)).toEqual([1, 0]);
    expect(result.valid[0]).toBe(1);
    expect(result.valid[1]).toBe(1);
    expect(result.ndwi[0]).toBeGreaterThan(0);
    expect(result.mndwi[1]).toBeLessThan(0);
  });

  it("masks cloud, shadow and no-data classes instead of interpolating", () => {
    const scl = new Uint8Array([9, 3, 0, 4]);
    const values = fill(water, 4);
    const result = deriveScene(scene({ ...values, scl }), settings, 4, 1);
    expect(Array.from(result.valid)).toEqual([0, 0, 0, 1]);
    expect(Array.from(result.cloud)).toEqual([1, 1, 0, 0]);
    expect(Array.from(result.nodata)).toEqual([0, 0, 1, 0]);
    expect(result.water[3]).toBe(1);
  });

  it("honours the selected individual index", () => {
    const result = deriveScene(fill({ green: 0.2, nir: 0.25, swir: 0.05 }, 1), { ...settings, method: "mndwi" }, 1, 1);
    expect(result.ndwi[0]).toBeLessThan(0);
    expect(result.mndwi[0]).toBeGreaterThan(0);
    expect(result.water[0]).toBe(1);
  });
});

describe("majority3x3", () => {
  it("fills an isolated dry cell surrounded by valid water", () => {
    const w = 3, h = 3;
    const mask = new Uint8Array(9).fill(1);
    mask[4] = 0;
    const valid = new Uint8Array(9).fill(1);
    const filtered = majority3x3(mask, valid, w, h);
    expect(filtered[4]).toBe(1);
  });

  it("leaves a cell unchanged when fewer than five neighbours are valid", () => {
    const mask = new Uint8Array(9).fill(1);
    mask[4] = 0;
    const valid = new Uint8Array(9);
    valid[4] = 1;
    valid[0] = 1;
    valid[1] = 1;
    const filtered = majority3x3(mask, valid, 3, 3);
    expect(filtered[4]).toBe(0);
  });

  it("is applied by deriveScene when denoise is enabled", () => {
    const n = 9;
    const green = new Float32Array(n).fill(0.3);
    const nir = new Float32Array(n).fill(0.04);
    const swir = new Float32Array(n).fill(0.05);
    green[4] = 0.08; nir[4] = 0.4; swir[4] = 0.3;
    const result = deriveScene(scene({ green, nir, swir }), { ...settings, denoise: true }, 3, 3);
    expect(result.water[4]).toBe(1);
  });
});

function derived(n: number, water: number[], valid: number[], ndwi: number[], cloud?: number[]): SceneDerived {
  return {
    ndwi: Float32Array.from(ndwi),
    mndwi: Float32Array.from(ndwi),
    valid: Uint8Array.from(valid),
    cloud: Uint8Array.from(cloud ?? new Array(n).fill(0)),
    nodata: new Uint8Array(n),
    water: Uint8Array.from(water),
  };
}

describe("classify", () => {
  const n = 4;
  const grid = { width: 2, height: 2, pixelSize: 10, epsg: 32633, bboxUtm: [0, 0, 20, 20] as [number, number, number, number] };
  const inside = new Uint8Array([1, 1, 1, 1]);

  it("counts classes from projected cells and reports coverage", () => {
    const before = derived(n, [0, 1, 0, 0], [1, 1, 1, 1], [-0.5, 0.5, 0, 0]);
    const after = derived(n, [1, 1, 0, 0], [1, 1, 1, 0], [0.5, 0.5, -0.5, 0], [0, 0, 0, 1]);
    const { mask, stats } = classify(before, after, grid, inside, settings);

    expect(stats.totalPixels).toBe(4);
    expect(stats.validPixels).toBe(3);
    expect(stats.newWaterPixels).toBe(1);
    expect(stats.persistentPixels).toBe(1);
    expect(stats.unknownPixels).toBe(1);
    expect(stats.cloudPixels).toBe(1);
    expect(stats.newWaterAreaKm2).toBeCloseTo(0.0001, 10);
    expect(stats.validCoverage).toBeCloseTo(0.75, 10);
    expect(stats.cloudCoverage).toBeCloseTo(0.25, 10);
    expect(stats.agreement).toBeCloseTo(1, 10);
    expect(Array.from(mask)).toEqual([1, 2, 0, 3]);
  });

  it("excludes cells outside the drawn area", () => {
    const before = derived(n, [0, 0, 0, 0], [1, 1, 1, 1], [-0.5, -0.5, -0.5, -0.5]);
    const after = derived(n, [1, 1, 1, 1], [1, 1, 1, 1], [0.5, 0.5, 0.5, 0.5]);
    const { stats } = classify(before, after, grid, new Uint8Array([1, 1, 0, 0]), settings);
    expect(stats.totalPixels).toBe(2);
    expect(stats.newWaterAreaKm2).toBeCloseTo(0.0002, 10);
  });

  it("recomputes new water across the threshold sweep", () => {
    const before = derived(n, [0, 1, 0, 0], [1, 1, 1, 1], [-0.5, 0.5, 0, 0]);
    const after = derived(n, [1, 1, 0, 0], [1, 1, 1, 1], [0.5, 0.5, -0.5, 0]);
    const { sensitivity } = classify(before, after, grid, inside, settings);
    expect(sensitivity).toHaveLength(5);
    expect(sensitivity[2].offset).toBe(0);
    expect(sensitivity[2].newWaterAreaKm2).toBeCloseTo(0.0001, 10);
    expect(sensitivity[2].deltaPct).toBe(0);
  });
});

describe("reliabilityFor", () => {
  const base = { totalPixels: 100 } as Parameters<typeof reliabilityFor>[0];
  it("uses a 65% gate for a good comparison", () => {
    expect(reliabilityFor({ ...base, validCoverage: 0.65 }).level).toBe("good");
    expect(reliabilityFor({ ...base, validCoverage: 0.64 }).level).toBe("limited");
  });
  it("rejects coverage below 30%", () => {
    expect(reliabilityFor({ ...base, validCoverage: 0.3 }).level).toBe("limited");
    expect(reliabilityFor({ ...base, validCoverage: 0.29 }).level).toBe("insufficient");
    expect(reliabilityFor({ ...base, totalPixels: 0, validCoverage: 0 }).level).toBe("insufficient");
  });
});
