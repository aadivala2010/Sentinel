import type { AnalysisResult } from "./types";
import type { PolygonGeometry } from "./geo";
import { lonLatToGridPixel, pointInRing, projectFrom, projectTo } from "./geo";

export interface ExposureFeature {
  kind: "road" | "building" | "hospital" | "school" | "bridge";
  name?: string;
}

export interface ExposureResult {
  roadKm: number;
  buildings: number;
  hospitals: number;
  schools: number;
  bridges: number;
  totalRoadsInArea: number;
  osmFeatures: number;
  assessedAt: string;
  note: string;
  points: { kind: ExposureFeature["kind"]; lon: number; lat: number }[];
}

interface OverpassElement {
  type: string;
  id: number;
  tags?: Record<string, string>;
  geometry?: { lat: number; lon: number }[];
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
}

const ENDPOINT = "https://overpass-api.de/api/interpreter";

function haversineKm(a: [number, number], b: [number, number]): number {
  const R = 6371.0088;
  const dLat = ((b[1] - a[1]) * Math.PI) / 180;
  const dLon = ((b[0] - a[0]) * Math.PI) / 180;
  const lat1 = (a[1] * Math.PI) / 180;
  const lat2 = (b[1] * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export async function assessExposure(
  geometry: PolygonGeometry,
  result: AnalysisResult,
  signal?: AbortSignal,
): Promise<ExposureResult> {
  const xs: number[] = [], ys: number[] = [];
  const visit = (coords: unknown) => {
    if (Array.isArray(coords) && typeof coords[0] === "number") {
      xs.push(coords[0]);
      ys.push(coords[1]);
    } else if (Array.isArray(coords)) coords.forEach(visit);
  };
  visit(geometry.coordinates);
  const bbox = [Math.min(...ys), Math.min(...xs), Math.max(...ys), Math.max(...xs)];
  const query = `[out:json][timeout:30];
(
  way["highway"](${bbox.join(",")});
  way["building"](${bbox.join(",")});
  way["bridge"](${bbox.join(",")});
  node["amenity"~"^(hospital|school|clinic|college|university)$"](${bbox.join(",")});
  way["amenity"~"^(hospital|school|clinic|college|university)$"](${bbox.join(",")});
);
out tags center geom;`;

  let response: Response;
  try {
    response = await fetch(ENDPOINT, {
      method: "POST",
      body: `data=${encodeURIComponent(query)}`,
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      signal,
    });
  } catch {
    throw new Error("The OpenStreetMap Overpass service could not be reached. Infrastructure exposure is unavailable for this run.");
  }
  if (!response.ok) {
    throw new Error(response.status === 429
      ? "Overpass is rate-limiting requests. Try again shortly or continue with the satellite-only result."
      : `Overpass returned HTTP ${response.status}. Infrastructure exposure is unavailable.`);
  }
  const json = (await response.json()) as { elements?: OverpassElement[] };
  const elements = json.elements ?? [];

  let roadKm = 0;
  let totalRoads = 0;
  let buildings = 0;
  let hospitals = 0;
  let schools = 0;
  let bridges = 0;
  const points: ExposureResult["points"] = [];

  const wetAt = (lon: number, lat: number): boolean => {
    const pixel = lonLatToGridPixel(result.grid, lon, lat);
    if (!pixel) return false;
    return result.mask[pixel[1] * result.width + pixel[0]] === 1;
  };

  const roadOverlap = (a: { lon: number; lat: number }, b: { lon: number; lat: number }) => {
    const [ax, ay] = projectTo(a.lon, a.lat, result.grid.epsg);
    const [bx, by] = projectTo(b.lon, b.lat, result.grid.epsg);
    const [west, , , north] = result.grid.bboxUtm;
    const size = result.grid.pixelSize;
    const x0 = (ax - west) / size, x1 = (bx - west) / size;
    const y0 = (north - ay) / size, y1 = (north - by) / size;
    const cuts = [0, 1];
    const addCrossings = (start: number, end: number) => {
      if (start === end) return;
      for (let edge = Math.floor(Math.min(start, end)) + 1; edge < Math.max(start, end); edge++) {
        cuts.push((edge - start) / (end - start));
      }
    };
    addCrossings(x0, x1);
    addCrossings(y0, y1);
    cuts.sort((left, right) => left - right);
    const length = haversineKm([a.lon, a.lat], [b.lon, b.lat]);
    let km = 0;
    let point: { lon: number; lat: number } | null = null;
    for (let i = 1; i < cuts.length; i++) {
      const mid = (cuts[i - 1] + cuts[i]) / 2;
      const px = Math.floor(x0 + mid * (x1 - x0));
      const py = Math.floor(y0 + mid * (y1 - y0));
      if (px < 0 || py < 0 || px >= result.width || py >= result.height || result.mask[py * result.width + px] !== 1) continue;
      km += length * (cuts[i] - cuts[i - 1]);
      point ??= { lon: a.lon + mid * (b.lon - a.lon), lat: a.lat + mid * (b.lat - a.lat) };
    }
    return { km, point };
  };

  const polygonOverlap = (ring: { lon: number; lat: number }[]): { lon: number; lat: number } | null => {
    for (const vertex of ring) if (wetAt(vertex.lon, vertex.lat)) return vertex;
    for (let i = 1; i < ring.length; i++) {
      const hit = roadOverlap(ring[i - 1], ring[i]).point;
      if (hit) return hit;
    }
    const projected = ring.map(vertex => projectTo(vertex.lon, vertex.lat, result.grid.epsg));
    const [west, , , north] = result.grid.bboxUtm;
    const size = result.grid.pixelSize;
    const xs = projected.map(point => point[0]);
    const ys = projected.map(point => point[1]);
    const left = Math.max(0, Math.floor((Math.min(...xs) - west) / size));
    const right = Math.min(result.width - 1, Math.floor((Math.max(...xs) - west) / size));
    const top = Math.max(0, Math.floor((north - Math.max(...ys)) / size));
    const bottom = Math.min(result.height - 1, Math.floor((north - Math.min(...ys)) / size));
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        if (result.mask[y * result.width + x] !== 1) continue;
        const px = west + (x + 0.5) * size;
        const py = north - (y + 0.5) * size;
        if (pointInRing(px, py, projected)) {
          const [lon, lat] = projectFrom(px, py, result.grid.epsg);
          return { lon, lat };
        }
      }
    }
    return null;
  };

  for (const element of elements) {
    const tags = element.tags ?? {};
    const isRoad = Boolean(tags.highway);
    const isBuilding = Boolean(tags.building);
    const amenity = tags.amenity ?? "";
    const critical = /^(hospital|school|clinic|college|university)$/.test(amenity);
    if (isRoad) totalRoads++;

    let roadPoint: { lon: number; lat: number } | null = null;
    if (isRoad && element.geometry?.length) {
      for (let i = 1; i < element.geometry.length; i++) {
        const a = element.geometry[i - 1];
        const b = element.geometry[i];
        const overlap = roadOverlap(a, b);
        roadKm += overlap.km;
        roadPoint ??= overlap.point;
      }
      if (roadPoint) points.push({ kind: "road", ...roadPoint });
    }
    if (tags.bridge && tags.bridge !== "no" && element.geometry?.length) {
      const bridgePoint = roadPoint ?? element.geometry.find(point => wetAt(point.lon, point.lat));
      if (bridgePoint) { bridges++; points.push({ kind: "bridge", lon: bridgePoint.lon, lat: bridgePoint.lat }); }
    }

    if (isBuilding) {
      const hit = element.geometry?.length ? polygonOverlap(element.geometry) : element.center && wetAt(element.center.lon, element.center.lat) ? element.center : null;
      if (hit) { buildings++; points.push({ kind: "building", lon: hit.lon, lat: hit.lat }); }
    }

    if (critical) {
      const point = element.geometry?.length ? polygonOverlap(element.geometry) : element.center ?? element;
      if (point?.lat != null && point.lon != null && (element.geometry?.length || wetAt(point.lon, point.lat))) {
        const kind = /hospital|clinic/.test(amenity) ? "hospital" : "school";
        if (kind === "hospital") hospitals++;
        else schools++;
        points.push({ kind, lon: point.lon, lat: point.lat });
      }
    }
  }

  return {
    roadKm: Math.round(roadKm * 100) / 100,
    buildings,
    hospitals,
    schools,
    bridges,
    totalRoadsInArea: totalRoads,
    osmFeatures: elements.length,
    points,
    assessedAt: new Date().toISOString(),
    note: "Road length is measured where mapped segments cross detected-water cells; building outlines and mapped sites are checked against those cells. These are potential spatial overlaps, not damage or impassability. OpenStreetMap completeness varies.",
  };
}
