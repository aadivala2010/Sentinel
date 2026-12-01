import proj4 from "proj4";
import { contours } from "d3-contour";
import type { Bbox, GridSpec } from "./types";

const R = 6371.0088;
const rad = Math.PI / 180;

export function ringAreaKm2(ring: number[][]): number {
  let total = 0;
  for (let i = 0, n = ring.length; i < n; i++) {
    const [lon1, lat1] = ring[i];
    const [lon2, lat2] = ring[(i + 1) % n];
    total += (lon2 - lon1) * rad * (2 + Math.sin(lat1 * rad) + Math.sin(lat2 * rad));
  }
  return Math.abs(total * R * R / 2);
}

export interface PolygonGeometry {
  type: "Polygon" | "MultiPolygon";
  coordinates: number[][][] | number[][][][];
}

export function isPolygonGeometry(value: unknown): value is PolygonGeometry {
  if (!value || typeof value !== "object") return false;
  const g = value as { type?: string; coordinates?: unknown };
  return (g.type === "Polygon" || g.type === "MultiPolygon") && Array.isArray(g.coordinates);
}

/** Spherical polygon area with holes, in square kilometres. */
export function polygonAreaKm2(geometry: PolygonGeometry): number {
  if (geometry.type === "Polygon") {
    const [outer, ...holes] = geometry.coordinates as number[][][];
    return Math.max(0, ringAreaKm2(outer) - holes.reduce((sum, h) => sum + ringAreaKm2(h), 0));
  }
  return (geometry.coordinates as number[][][][]).reduce((sum, poly) => sum + polygonAreaKm2({ type: "Polygon", coordinates: poly }), 0);
}

export function geometryBbox(geometry: PolygonGeometry): Bbox {
  let west = Infinity, south = Infinity, east = -Infinity, north = -Infinity;
  const visit = (coords: unknown) => {
    if (Array.isArray(coords) && typeof coords[0] === "number" && typeof coords[1] === "number") {
      west = Math.min(west, coords[0]);
      east = Math.max(east, coords[0]);
      south = Math.min(south, coords[1]);
      north = Math.max(north, coords[1]);
    } else if (Array.isArray(coords)) {
      coords.forEach(visit);
    }
  };
  visit(geometry.coordinates);
  return [west, south, east, north];
}

export function bboxPolygon(bbox: Bbox): PolygonGeometry {
  const [w, s, e, n] = bbox;
  return { type: "Polygon", coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]] };
}

/** Ray-casting test against a polygon, including holes. */
export function pointInRing(lon: number, lat: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1];
    const xj = ring[j][0], yj = ring[j][1];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function pointInPolygon(lon: number, lat: number, geometry: PolygonGeometry): boolean {
  if (geometry.type === "Polygon") {
    const [outer, ...holes] = geometry.coordinates as number[][][];
    return pointInRing(lon, lat, outer) && !holes.some(hole => pointInRing(lon, lat, hole));
  }
  return (geometry.coordinates as number[][][][]).some(poly => pointInPolygon(lon, lat, { type: "Polygon", coordinates: poly }));
}

export function utmEpsgForBbox(bbox: Bbox): number {
  const center = (bbox[0] + bbox[2]) / 2;
  const zone = Math.max(1, Math.min(60, Math.floor((center + 180) / 6) + 1));
  return (bbox[1] >= 0 ? 32600 : 32700) + zone;
}

export function projectTo(lon: number, lat: number, epsg: number): [number, number] {
  return proj4("EPSG:4326", `EPSG:${epsg}`, [lon, lat]) as [number, number];
}

export function projectFrom(x: number, y: number, epsg: number): [number, number] {
  return proj4(`EPSG:${epsg}`, "EPSG:4326", [x, y]) as [number, number];
}

export function bboxToUtm(bbox: Bbox, epsg: number): [number, number, number, number] {
  const corners = [
    projectTo(bbox[0], bbox[1], epsg),
    projectTo(bbox[2], bbox[1], epsg),
    projectTo(bbox[2], bbox[3], epsg),
    projectTo(bbox[0], bbox[3], epsg),
  ];
  const xs = corners.map(c => c[0]);
  const ys = corners.map(c => c[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

/** Build a north-up grid aligned to the projected UTM bounding box. */
export function buildGrid(bbox: Bbox, requestedPixelSize: number, maxGrid: number): GridSpec {
  const epsg = utmEpsgForBbox(bbox);
  const utm = bboxToUtm(bbox, epsg);
  const spanX = utm[2] - utm[0];
  const spanY = utm[3] - utm[1];
  let pixelSize = Math.max(requestedPixelSize, Math.ceil(Math.max(spanX, spanY) / maxGrid));
  // Round to a whole metre so the reported resolution is honest.
  pixelSize = Math.max(10, Math.ceil(pixelSize));
  const width = Math.max(2, Math.round(spanX / pixelSize));
  const height = Math.max(2, Math.round(spanY / pixelSize));
  return {
    width,
    height,
    epsg,
    pixelSize,
    bboxUtm: [utm[0], utm[1], utm[0] + width * pixelSize, utm[1] + height * pixelSize],
  };
}

export function gridPixelToLonLat(grid: GridSpec, x: number, y: number): [number, number] {
  const [minX, , , maxY] = grid.bboxUtm;
  return projectFrom(minX + x * grid.pixelSize, maxY - y * grid.pixelSize, grid.epsg);
}

export function lonLatToGridPixel(grid: GridSpec, lon: number, lat: number): [number, number] | null {
  const [x, y] = projectTo(lon, lat, grid.epsg);
  const [minX, , , maxY] = grid.bboxUtm;
  const px = Math.floor((x - minX) / grid.pixelSize);
  const py = Math.floor((maxY - y) / grid.pixelSize);
  if (px < 0 || py < 0 || px >= grid.width || py >= grid.height) return null;
  return [px, py];
}

/** Rasterise the AOI polygon (with holes) onto the analysis grid. */
export function rasterizePolygon(geometry: PolygonGeometry, grid: GridSpec): Uint8Array {
  const out = new Uint8Array(grid.width * grid.height);
  const epsg = grid.epsg;
  const projectRing = (ring: number[][]) => ring.map(([lon, lat]) => projectTo(lon, lat, epsg));
  const polygons = (geometry.type === "Polygon"
    ? [geometry.coordinates as number[][][]]
    : (geometry.coordinates as number[][][][]))
    .map(poly => poly.map(projectRing));
  const [minX, , , maxY] = grid.bboxUtm;

  for (let py = 0; py < grid.height; py++) {
    const y = maxY - (py + 0.5) * grid.pixelSize;
    for (let px = 0; px < grid.width; px++) {
      const x = minX + (px + 0.5) * grid.pixelSize;
      let inside = false;
      for (const ringsOfPoly of polygons) {
        const [outer, ...holes] = ringsOfPoly;
        if (pointInRing(x, y, outer) && !holes.some(hole => pointInRing(x, y, hole))) { inside = true; break; }
      }
      if (inside) out[py * grid.width + px] = 1;
    }
  }
  return out;
}

export interface MaskFeatureCollection {
  type: "FeatureCollection";
  features: {
    type: "Feature";
    properties: Record<string, string | number>;
    geometry: { type: "MultiPolygon"; coordinates: number[][][][] };
  }[];
}

/**
 * Vectorise the classified raster with marching squares (d3-contour) and
 * reproject the resulting rings into WGS84. Each cell contributes half a
 * pixel of boundary expansion, so areas are reported from the raster, not
 * from these polygons.
 */
export function maskToGeoJSON(mask: Uint8Array, grid: GridSpec, classes: { value: number; name: string }[]): MaskFeatureCollection {
  const features: MaskFeatureCollection["features"] = [];
  for (const cls of classes) {
    const binary = new Float32Array(mask.length);
    for (let i = 0; i < mask.length; i++) binary[i] = mask[i] === cls.value ? 1 : 0;
    const multi = contours().size([grid.width, grid.height]).thresholds([0.5])(binary as unknown as number[])[0];
    if (!multi || !multi.coordinates.length) continue;
    const coordinates = multi.coordinates.map(poly =>
      poly.map(ring =>
        ring.map(([x, y]): [number, number] => {
          const [lon, lat] = projectFrom(
            grid.bboxUtm[0] + x * grid.pixelSize,
            grid.bboxUtm[3] - y * grid.pixelSize,
            grid.epsg,
          );
          return [Number(lon.toFixed(6)), Number(lat.toFixed(6))];
        }),
      ),
    );
    features.push({
      type: "Feature",
      properties: { class: cls.name, class_id: cls.value, pixel_count: countClass(mask, cls.value) },
      geometry: { type: "MultiPolygon", coordinates },
    });
  }
  return { type: "FeatureCollection", features };
}

export function countClass(mask: Uint8Array, value: number): number {
  let n = 0;
  for (let i = 0; i < mask.length; i++) if (mask[i] === value) n++;
  return n;
}

export function maskBounds(grid: GridSpec): [[number, number], [number, number], [number, number], [number, number]] {
  const [west, south, east, north] = grid.bboxUtm;
  return [
    projectFrom(west, north, grid.epsg),
    projectFrom(east, north, grid.epsg),
    projectFrom(east, south, grid.epsg),
    projectFrom(west, south, grid.epsg),
  ];
}
