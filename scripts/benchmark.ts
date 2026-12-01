import { mkdir, writeFile } from "node:fs/promises";
import study from "../src/content/case-studies/thessaly-2023.json";
import { bboxPolygon, buildGrid, rasterizePolygon } from "../src/lib/geo.ts";
import { readScene } from "../src/lib/scene-reader.ts";
import { classify, deriveScene } from "../src/lib/science.ts";
import { searchObservations } from "../src/lib/stac.ts";
import type { AnalysisSettings, Bbox } from "../src/lib/types.ts";

const bbox = study.bbox as Bbox;
const settings = study.settings as AnalysisSettings;
const grid = buildGrid(bbox, settings.pixelSize, settings.maxGrid ?? 900);
const inside = rasterizePolygon(bboxPolygon(bbox), grid);
let sampledPeakResidentMemoryBytes = process.memoryUsage().rss;
const sampleMemory = () => { sampledPeakResidentMemoryBytes = Math.max(sampledPeakResidentMemoryBytes, process.memoryUsage().rss); };
const started = performance.now();
const observations = await searchObservations({ bbox, start: "2023-08-20", end: "2023-09-11", maxCloud: 100, limit: 80 });
const before = observations.find(item => item.id === study.before.id);
const after = observations.find(item => item.id === study.after.id);
if (!before || !after) throw new Error("The benchmark scene pair is no longer available from Earth Search.");
const searched = performance.now();
sampleMemory();
const beforeScene = await readScene(before, grid);
const beforeRead = performance.now();
sampleMemory();
const afterScene = await readScene(after, grid);
const afterRead = performance.now();
sampleMemory();
const result = classify(
  deriveScene(beforeScene, settings, grid.width, grid.height),
  deriveScene(afterScene, settings, grid.width, grid.height),
  grid,
  inside,
  settings,
);
const finished = performance.now();
sampleMemory();

const record = {
  generatedAt: new Date().toISOString(),
  runtime: `Node ${process.version}`,
  sceneIds: [before.id, after.id],
  grid: { width: grid.width, height: grid.height, pixelSize: grid.pixelSize, epsg: grid.epsg },
  milliseconds: {
    catalogSearch: Math.round(searched - started),
    beforeRead: Math.round(beforeRead - searched),
    afterRead: Math.round(afterRead - beforeRead),
    classification: Math.round(finished - afterRead),
    total: Math.round(finished - started),
  },
  sampledPeakResidentMemoryMb: Math.round(sampledPeakResidentMemoryBytes / 1_048_576),
  newWaterAreaKm2: result.stats.newWaterAreaKm2,
  note: "Node benchmark using the same reader and classifier as the browser. Memory is sampled at stage boundaries, not continuously. Network and device conditions affect timings; this is not a mobile-browser measurement.",
};
await mkdir("benchmarks", { recursive: true });
await writeFile("benchmarks/latest.json", `${JSON.stringify(record, null, 2)}\n`);
console.log(JSON.stringify(record, null, 2));
