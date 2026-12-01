import { describe, expect, it } from "vitest";
import { parseGeoJsonRegion } from "./region-import";

const polygon = {
  type: "Polygon",
  coordinates: [[[22, 39], [22.1, 39], [22.1, 39.1], [22, 39.1]]],
};

describe("GeoJSON region import", () => {
  it("closes polygon rings and keeps coordinate order", () => {
    const region = parseGeoJsonRegion({ type: "Feature", geometry: polygon });
    expect(region.type).toBe("Polygon");
    expect(region.coordinates[0][0]).toEqual([22, 39]);
    expect(region.coordinates[0][4]).toEqual([22, 39]);
  });

  it("combines polygon features into one multipolygon", () => {
    const region = parseGeoJsonRegion({ type: "FeatureCollection", features: [
      { type: "Feature", geometry: polygon },
      { type: "Feature", geometry: polygon },
    ] });
    expect(region.type).toBe("MultiPolygon");
    expect(region.coordinates).toHaveLength(2);
  });

  it("rejects non-geographic and non-polygon data", () => {
    expect(() => parseGeoJsonRegion({ type: "Point", coordinates: [22, 39] })).toThrow(/Polygon/);
    expect(() => parseGeoJsonRegion({ type: "Polygon", coordinates: [[[181, 39], [22, 39], [22, 40]]] })).toThrow(/longitude/);
  });
});
