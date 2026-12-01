import type { Bbox } from "./types";
import { clamp } from "./utils";

const cache = new Map<string, { savedAt: number; places: Place[] }>();
let lastRequestAt = 0;

export interface Place {
  name: string;
  detail: string;
  bbox: Bbox;
  center: [number, number];
}

export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const cacheKey = q.toLocaleLowerCase();
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.savedAt < 10 * 60_000) return cached.places;
  const delay = Math.max(0, 1_000 - (Date.now() - lastRequestAt));
  if (delay) await new Promise(resolve => setTimeout(resolve, delay));
  if (signal?.aborted) throw new DOMException("Search cancelled", "AbortError");
  lastRequestAt = Date.now();
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("q", q);
  url.searchParams.set("limit", "6");
  url.searchParams.set("addressdetails", "0");
  let response: Response;
  try {
    response = await fetch(url, {
      signal,
      headers: { Accept: "application/json" },
    });
  } catch (error) {
    if ((error as Error)?.name === "AbortError") throw error;
    throw new Error("Geocoding is unavailable. Check your connection or draw an area directly on the map.");
  }
  if (response.status === 429) throw new Error("The OpenStreetMap geocoder is rate-limiting requests. Wait a moment and retry.");
  if (!response.ok) throw new Error(`The OpenStreetMap geocoder returned HTTP ${response.status}.`);
  const json = (await response.json()) as {
    display_name: string;
    name?: string;
    lat: string;
    lon: string;
    boundingbox: [string, string, string, string];
    type?: string;
  }[];
  const places = json.map(place => {
    const [south, north, west, east] = place.boundingbox.map(Number);
    const center: [number, number] = [Number(place.lon), Number(place.lat)];
    // Constrain very large administrative results to a workable analysis window.
    const span = Math.max(east - west, north - south);
    const limit = 0.11;
    const scale = span > limit ? limit / span : 1;
    const bbox: Bbox = [
      clamp(center[0] - ((center[0] - west) * scale), -180, 180),
      clamp(center[1] - ((center[1] - south) * scale), -85, 85),
      clamp(center[0] + ((east - center[0]) * scale), -180, 180),
      clamp(center[1] + ((north - center[1]) * scale), -85, 85),
    ];
    return {
      name: place.name || place.display_name.split(",")[0],
      detail: place.display_name,
      bbox,
      center,
    };
  });
  cache.set(cacheKey, { savedAt: Date.now(), places });
  return places;
}
