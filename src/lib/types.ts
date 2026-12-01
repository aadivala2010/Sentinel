export type Bbox = [number, number, number, number];

export interface StacAsset {
  href: string;
  type?: string;
}

export interface StacItem {
  id: string;
  datetime: string;
  cloud: number;
  epsg: number;
  platform: string;
  collection: string;
  tile: string;
  itemUrl: string;
  sunElevation: number | null;
  offsetApplied: boolean;
  assets: {
    blue?: StacAsset;
    green?: StacAsset;
    red?: StacAsset;
    nir?: StacAsset;
    swir?: StacAsset;
    swir22?: StacAsset;
    scl?: StacAsset;
    visual?: StacAsset;
  };
  bbox: Bbox;
}

export type DetectionMethod = "combined" | "ndwi" | "mndwi";

export interface AnalysisSettings {
  ndwiThreshold: number;
  mndwiThreshold: number;
  method: DetectionMethod;
  denoise: boolean;
  pixelSize: number;
  maxGrid: number;
}

export interface GridSpec {
  width: number;
  height: number;
  bboxUtm: [number, number, number, number];
  epsg: number;
  pixelSize: number;
}

export interface SceneGrid {
  blue: Float32Array;
  green: Float32Array;
  red: Float32Array;
  nir: Float32Array;
  swir: Float32Array;
  swir22: Float32Array;
  scl: Uint8Array;
}

export interface Stats {
  totalAreaKm2: number;
  validAreaKm2: number;
  newWaterAreaKm2: number;
  persistentAreaKm2: number;
  recededAreaKm2: number;
  cloudAreaKm2: number;
  unknownAreaKm2: number;
  aoiAreaKm2: number;
  validCoverage: number;
  cloudCoverage: number;
  newWaterFractionOfValid: number;
  newWaterFractionOfAoi: number;
  agreement: number;
  validPixels: number;
  totalPixels: number;
  newWaterPixels: number;
  persistentPixels: number;
  unknownPixels: number;
  cloudPixels: number;
}

export interface SensitivityPoint {
  offset: number;
  ndwiThreshold: number;
  mndwiThreshold: number;
  newWaterAreaKm2: number;
  deltaPct: number;
}

export interface AnalysisResult {
  mask: Uint8Array;
  inside: Uint8Array;
  beforeWater: Uint8Array;
  afterWater: Uint8Array;
  width: number;
  height: number;
  grid: GridSpec;
  stats: Stats;
  sensitivity: SensitivityPoint[];
  beforeRgb: Uint8ClampedArray;
  afterRgb: Uint8ClampedArray;
  ndwiBefore: Int16Array;
  ndwiAfter: Int16Array;
  mndwiBefore: Int16Array;
  mndwiAfter: Int16Array;
  sclBefore: Uint8Array;
  sclAfter: Uint8Array;
  greenBefore: Uint16Array;
  greenAfter: Uint16Array;
  nirBefore: Uint16Array;
  nirAfter: Uint16Array;
  swirBefore: Uint16Array;
  swirAfter: Uint16Array;
  durationMs: number;
  reliability: "good" | "limited" | "insufficient";
  reliabilityNote: string;
}

export type MaskClass = 0 | 1 | 2 | 3;

export const MASK_COLORS: Record<MaskClass, [number, number, number]> = {
  0: [0, 0, 0],
  1: [34, 211, 238],
  2: [30, 64, 175],
  3: [148, 163, 184],
};

export interface CaseStudy {
  slug: string;
  title: string;
  location: string;
  country: string;
  eventDate: string;
  beforeDate: string;
  afterDate: string;
  beforeId: string;
  afterId: string;
  aoi: Bbox;
  summary: string;
  context: string;
  limitations: string;
  references: { label: string; url: string }[];
  cached?: {
    stats: Stats;
    durationMs: number;
    threshold: string;
    resolution: number;
    validCoverage: number;
  };
  images?: {
    before: string;
    after: string;
    mask: string;
  };
}
