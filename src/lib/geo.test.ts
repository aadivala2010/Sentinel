import { describe, expect, it } from "vitest";
import {
  bboxPolygon,
  bboxToUtm,
  buildGrid,
  geometryBbox,
  gridPixelToLonLat,
  lonLatToGridPixel,
  pointInPolygon,
  polygonAreaKm2,
  rasterizePolygon,
  utmEpsgForBbox,
} from "./geo";

describe("projection", () => {
  it("selects the UTM zone and hemisphere from the area centre", () => {
    expect(utmEpsgForBbox([67.78, 26.3, 67.94, 26.42])).toBe(32642);
    expect(utmEpsgForBbox([-51.3, -30.08, -51.19, -29.99])).toBe(32722);
    expect(utmEpsgForBbox([21.95, 39.33, 22.12, 39.45])).toBe(32634);
  });

  it("projects bboxes into ordered metric bounds", () => {
    const [minX, minY, maxX, maxY] = bboxToUtm([21.95, 39.33, 22.12, 39.45], 32634);
    expect(maxX).toBeGreaterThan(minX);
    expect(maxY).toBeGreaterThan(minY);
    expect(maxX - minX).toBeGreaterThan(14_000);
    expect(maxY - minY).toBeGreaterThan(13_000);
  });
});

describe("buildGrid", () => {
  it("keeps the requested pixel size when the area fits the grid limit", () => {
    const grid = buildGrid([21.95, 39.33, 22.12, 39.45], 20, 1400);
    expect(grid.epsg).toBe(32634);
    expect(grid.pixelSize).toBe(20);
    expect(grid.width).toBe(740);
    expect(grid.height).toBe(674);
    expect(grid.bboxUtm[2] - grid.bboxUtm[0]).toBe(grid.width * grid.pixelSize);
    expect(grid.bboxUtm[3] - grid.bboxUtm[1]).toBe(grid.height * grid.pixelSize);
  });

  it("coarsens resolution rather than exceeding the grid limit", () => {
    const grid = buildGrid([21.95, 39.33, 22.12, 39.45], 20, 100);
    expect(grid.pixelSize).toBeGreaterThan(20);
    expect(grid.width).toBeLessThanOrEqual(101);
    expect(grid.height).toBeLessThanOrEqual(101);
    expect(grid.pixelSize % 1).toBe(0);
  });

  it("never reports a resolution below the 10 m source", () => {
    const grid = buildGrid([21.95, 39.33, 22.12, 39.45], 5, 2000);
    expect(grid.pixelSize).toBe(10);
  });
});

describe("polygon geometry", () => {
  it("computes spherical area with holes subtracted", () => {
    const outer = bboxPolygon([21.95, 39.33, 22.12, 39.45]);
    const outerRing = (outer.coordinates as number[][][])[0];
    const hole: number[][] = [[22.0, 39.35], [22.05, 39.35], [22.05, 39.4], [22.0, 39.4], [22.0, 39.35]];
    const withHole = { type: "Polygon" as const, coordinates: [outerRing, hole] };
    const solid = polygonAreaKm2(outer);
    const holed = polygonAreaKm2(withHole);
    expect(solid).toBeGreaterThan(190);
    expect(solid).toBeLessThan(200);
    expect(holed).toBeLessThan(solid);
    expect(holed).toBeGreaterThan(solid * 0.85);
    expect(solid - holed).toBeGreaterThan(15);
  });

  it("honours holes in point-in-polygon tests", () => {
    const geometry = {
      type: "Polygon" as const,
      coordinates: [
        [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]],
        [[0.25, 0.25], [0.75, 0.25], [0.75, 0.75], [0.25, 0.75], [0.25, 0.25]],
      ],
    };
    expect(pointInPolygon(0.1, 0.1, geometry)).toBe(true);
    expect(pointInPolygon(0.5, 0.5, geometry)).toBe(false);
    expect(pointInPolygon(2, 2, geometry)).toBe(false);
  });

  it("recovers the bbox from a polygon", () => {
    expect(geometryBbox(bboxPolygon([1, 2, 3, 4]))).toEqual([1, 2, 3, 4]);
  });
});

describe("rasterisation", () => {
  it("marks cell centres inside the polygon and rejects the rest", () => {
    const bbox = [21.95, 39.33, 22.12, 39.45] as [number, number, number, number];
    const grid = buildGrid(bbox, 100, 1400);
    const inside = rasterizePolygon(bboxPolygon(bbox), grid);
    const marked = inside.reduce((sum, v) => sum + v, 0);
    const fraction = marked / inside.length;
    expect(fraction).toBeGreaterThan(0.8);
    expect(fraction).toBeLessThanOrEqual(1);
    expect(inside[Math.floor(inside.length / 2)]).toBe(1);
  });

  it("round-trips between pixel indices and geographic coordinates", () => {
    const grid = buildGrid([21.95, 39.33, 22.12, 39.45], 20, 1400);
    const [lon, lat] = gridPixelToLonLat(grid, 100, 80);
    const back = lonLatToGridPixel(grid, lon, lat);
    expect(back).not.toBeNull();
    expect(Math.abs(back![0] - 100)).toBeLessThanOrEqual(1);
    expect(Math.abs(back![1] - 80)).toBeLessThanOrEqual(1);
  });
});
