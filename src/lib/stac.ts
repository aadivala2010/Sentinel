import type { Bbox, StacItem } from "./types";

const STAC_ENDPOINT = "https://earth-search.aws.element84.com/v1";
export const COLLECTION = "sentinel-2-l2a";

export class StacError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "StacError";
    this.status = status;
  }
}

export interface SearchParams {
  bbox: Bbox;
  start: string;
  end: string;
  maxCloud: number;
  limit?: number;
  signal?: AbortSignal;
}

interface StacFeature {
  id: string;
  bbox?: number[];
  collection?: string;
  properties: Record<string, unknown>;
  assets: Record<string, { href?: string; type?: string } | undefined>;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function toStacItem(feature: StacFeature): StacItem {
  const props = feature.properties;
  const href = (key: string) => {
    const asset = feature.assets[key];
    return asset?.href ? { href: asset.href, type: asset.type } : undefined;
  };
  return {
    id: feature.id,
    datetime: String(props.datetime ?? ""),
    cloud: asNumber(props["eo:cloud_cover"], 100),
    epsg: asNumber(props["proj:epsg"], 4326),
    platform: String(props.platform ?? (String(props["processing:software"] ?? "").includes("Sen2Cor") ? "Sentinel-2" : "Sentinel-2")),
    collection: feature.collection ?? COLLECTION,
    tile: String(props["grid:code"] ?? props["mgrs:grid_square"] ?? ""),
    itemUrl: `${STAC_ENDPOINT}/collections/${COLLECTION}/items/${feature.id}`,
    sunElevation: typeof props["view:sun_elevation"] === "number" ? (props["view:sun_elevation"] as number) : null,
    offsetApplied: props["earthsearch:boa_offset_applied"] === true,
    assets: {
      blue: href("blue"),
      green: href("green"),
      red: href("red"),
      nir: href("nir"),
      swir: href("swir16"),
      swir22: href("swir22"),
      scl: href("scl"),
      visual: href("visual"),
    },
    bbox: (feature.bbox as Bbox) ?? [0, 0, 0, 0],
  };
}

export async function searchObservations({ bbox, start, end, maxCloud, limit = 60, signal }: SearchParams): Promise<StacItem[]> {
  if (!(bbox[0] < bbox[2]) || !(bbox[1] < bbox[3])) throw new StacError("The search bounding box is invalid.");
  const body = {
    collections: [COLLECTION],
    bbox,
    datetime: `${start}T00:00:00Z/${end}T23:59:59Z`,
    query: { "eo:cloud_cover": { lt: maxCloud } },
    limit,
    sortby: [{ field: "properties.datetime", direction: "desc" }],
  };
  let response: Response;
  try {
    response = await fetch(`${STAC_ENDPOINT}/search`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/geo+json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if ((error as Error)?.name === "AbortError") throw error;
    throw new StacError("Could not reach the Earth Search catalog. Check your connection and retry.");
  }
  if (response.status === 429) throw new StacError("The Earth Search catalog is rate-limiting requests. Wait a moment and retry.", 429);
  if (!response.ok) throw new StacError(`Earth Search returned HTTP ${response.status}.`, response.status);
  const json = (await response.json()) as { features?: StacFeature[] };
  return (json.features ?? []).map(toStacItem).filter(item => item.assets.blue && item.assets.green && item.assets.red && item.assets.nir && item.assets.swir && item.assets.swir22 && item.assets.scl);
}

export function observationUrl(item: StacItem): string {
  return `https://browser.dataspace.copernicus.eu/?zoom=12&lat=${(item.bbox[1] + item.bbox[3]) / 2}&lng=${(item.bbox[0] + item.bbox[2]) / 2}`;
}
