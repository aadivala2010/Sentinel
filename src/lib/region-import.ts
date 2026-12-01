import type { PolygonGeometry } from "./geo";

/** Accept only bounded, finite polygon coordinates from an imported GeoJSON file. */
export function parseGeoJsonRegion(value: unknown): PolygonGeometry {
  const polygons: number[][][][] = [];
  let vertices = 0;

  const ring = (input: unknown): number[][] => {
    if (!Array.isArray(input) || input.length < 3) throw new Error("Every polygon ring needs at least three points.");
    const points = input.map(point => {
      if (!Array.isArray(point) || point.length < 2) throw new Error("GeoJSON coordinates must be [longitude, latitude].");
      const [lon, lat] = point;
      if (typeof lon !== "number" || typeof lat !== "number" || !Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon) > 180 || Math.abs(lat) > 85) {
        throw new Error("GeoJSON coordinates must be finite longitude/latitude values within the supported map range.");
      }
      if (++vertices > 25_000) throw new Error("This region has too many vertices. Simplify it before importing.");
      return [lon, lat];
    });
    if (points[0][0] !== points[points.length - 1][0] || points[0][1] !== points[points.length - 1][1]) points.push([...points[0]]);
    if (points.length < 4) throw new Error("A polygon ring must contain at least three distinct points.");
    return points;
  };

  const geometry = (item: unknown): void => {
    if (!item || typeof item !== "object") throw new Error("The file does not contain a GeoJSON geometry.");
    const object = item as { type?: string; coordinates?: unknown; geometry?: unknown; features?: unknown };
    if (object.type === "Feature") return geometry(object.geometry);
    if (object.type === "FeatureCollection") {
      if (!Array.isArray(object.features) || !object.features.length) throw new Error("The GeoJSON feature collection is empty.");
      object.features.forEach(geometry);
      return;
    }
    if (object.type === "Polygon") {
      if (!Array.isArray(object.coordinates) || !object.coordinates.length) throw new Error("The GeoJSON polygon is empty.");
      polygons.push(object.coordinates.map(ring));
      return;
    }
    if (object.type === "MultiPolygon") {
      if (!Array.isArray(object.coordinates) || !object.coordinates.length) throw new Error("The GeoJSON multipolygon is empty.");
      for (const polygon of object.coordinates) {
        if (!Array.isArray(polygon) || !polygon.length) throw new Error("A GeoJSON multipolygon contains an empty polygon.");
        polygons.push(polygon.map(ring));
      }
      return;
    }
    throw new Error("Import a Polygon or MultiPolygon GeoJSON region.");
  };

  geometry(value);
  if (!polygons.length) throw new Error("No polygon was found in the GeoJSON file.");
  return polygons.length === 1
    ? { type: "Polygon", coordinates: polygons[0] }
    : { type: "MultiPolygon", coordinates: polygons };
}
