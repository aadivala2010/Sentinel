import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { searchObservations } from "../src/lib/stac.ts";
import { readScene } from "../src/lib/scene-reader.ts";
import { classify, deriveScene, reliabilityFor, trueColor } from "../src/lib/science.ts";
import { buildGrid, bboxPolygon, rasterizePolygon } from "../src/lib/geo.ts";
import type { AnalysisSettings } from "../src/lib/types.ts";

const jobs = [
  {
    slug: "sindh-2022",
    name: "Sindh, Pakistan — 2022 monsoon floods",
    bbox: [67.78, 26.30, 67.94, 26.42],
    before: ["2022-06-20", "2022-07-01"],
    after: ["2022-09-01", "2022-09-15"],
  },
  {
    slug: "romagna-2023",
    name: "Emilia-Romagna, Italy — May 2023 floods",
    bbox: [11.84, 44.25, 11.99, 44.36],
    before: ["2023-05-01", "2023-05-10"],
    after: ["2023-05-18", "2023-05-31"],
  },
  {
    slug: "rio-grande-2024",
    name: "Rio Grande do Sul, Brazil — May 2024 floods",
    bbox: [-51.30, -30.08, -51.19, -29.99],
    before: ["2024-04-15", "2024-04-30"],
    after: ["2024-05-18", "2024-05-28"],
  },
  {
    slug: "thessaly-2023",
    name: "Thessaly, Greece — Storm Daniel 2023",
    bbox: [21.95, 39.33, 22.12, 39.45],
    before: ["2023-08-15", "2023-08-31"],
    after: ["2023-09-08", "2023-09-20"],
  },
];

const settings: AnalysisSettings = {
  ndwiThreshold: 0,
  mndwiThreshold: 0,
  method: "combined",
  denoise: true,
  pixelSize: 20,
  maxGrid: 900,
};

async function pickItem(bbox, range) {
  const items = await searchObservations({ bbox, start: range[0], end: range[1], maxCloud: 60, limit: 40 });
  if (!items.length) throw new Error(`No items for ${bbox} ${range}`);
  console.log("candidates", range, items.map(i => `${i.id}:${i.cloud.toFixed(1)}%`).join(" "));
  return items.sort((a, b) => a.cloud - b.cloud)[0];
}

const only = process.argv[2];
for (const job of jobs) {
  if (only && job.slug !== only) continue;
  console.log("\n=== " + job.name);
  try {
    const beforeItem = await pickItem(job.bbox, job.before);
    const afterItem = await pickItem(job.bbox, job.after);
    console.log("using", beforeItem.id, beforeItem.datetime, "|", afterItem.id, afterItem.datetime);

    const geometry = bboxPolygon(job.bbox);
    const grid = buildGrid(job.bbox, settings.pixelSize, settings.maxGrid);
    console.log("grid", grid.width, "x", grid.height, "px", grid.pixelSize, "m epsg", grid.epsg);
    const inside = rasterizePolygon(geometry, grid);

    const beforeScene = await readScene(beforeItem, grid);
    const afterScene = await readScene(afterItem, grid);
    const before = deriveScene(beforeScene, settings, grid.width, grid.height);
    const after = deriveScene(afterScene, settings, grid.width, grid.height);
    const { mask, stats, sensitivity } = classify(before, after, grid, inside, settings);
    const reliability = reliabilityFor(stats);
    console.log("reliability", reliability);
    console.log("stats", JSON.stringify(stats, null, 2));
    console.log("sensitivity", sensitivity.map(s => `${s.offset}: ${s.newWaterAreaKm2.toFixed(1)} km2 (${(s.deltaPct * 100).toFixed(1)}%)`).join(", "));

    const dir = `public/case-studies/${job.slug}`;
    await mkdir(dir, { recursive: true });
    const beforeRgb = trueColor(beforeScene.red, beforeScene.green, beforeScene.blue, grid.width, grid.height);
    const afterRgb = trueColor(afterScene.red, afterScene.green, afterScene.blue, grid.width, grid.height);
    await sharp(Buffer.from(beforeRgb.buffer), { raw: { width: grid.width, height: grid.height, channels: 4 } }).jpeg({ quality: 90 }).toFile(`${dir}/before.jpg`);
    await sharp(Buffer.from(afterRgb.buffer), { raw: { width: grid.width, height: grid.height, channels: 4 } }).jpeg({ quality: 90 }).toFile(`${dir}/after.jpg`);

    const overlay = Buffer.alloc(grid.width * grid.height * 4);
    const composite = Buffer.from(afterRgb);
    for (let y = 0; y < grid.height; y++) {
      for (let x = 0; x < grid.width; x++) {
        const i = y * grid.width + x;
        const cls = mask[i];
        let color = null;
        if (cls === 1) color = [34, 211, 238, 210];
        else if (cls === 2) color = [30, 64, 175, 210];
        else if (cls === 3) {
          if ((x + y) % 8 < 2) color = [148, 163, 184, 48];
        }
        if (!color) continue;
        overlay[i * 4] = color[0]; overlay[i * 4 + 1] = color[1]; overlay[i * 4 + 2] = color[2]; overlay[i * 4 + 3] = color[3];
        const a = color[3] / 255;
        composite[i * 4] = Math.round(color[0] * a + composite[i * 4] * (1 - a));
        composite[i * 4 + 1] = Math.round(color[1] * a + composite[i * 4 + 1] * (1 - a));
        composite[i * 4 + 2] = Math.round(color[2] * a + composite[i * 4 + 2] * (1 - a));
      }
    }
    await sharp(Buffer.from(overlay.buffer), { raw: { width: grid.width, height: grid.height, channels: 4 } }).png().toFile(`${dir}/mask.png`);
    await sharp(Buffer.from(composite), { raw: { width: grid.width, height: grid.height, channels: 4 } }).jpeg({ quality: 90 }).toFile(`${dir}/overlay.jpg`);

    const record = {
      slug: job.slug,
      name: job.name,
      bbox: job.bbox,
      grid,
      before: { id: beforeItem.id, datetime: beforeItem.datetime, cloud: beforeItem.cloud, epsg: beforeItem.epsg },
      after: { id: afterItem.id, datetime: afterItem.datetime, cloud: afterItem.cloud, epsg: afterItem.epsg },
      settings,
      stats,
      sensitivity,
      reliability,
    };
    const json = JSON.stringify(record, null, 2);
    await writeFile(`${dir}/analysis.json`, json);
    // The app imports the record at build time so the case pages never
    // depend on a live network request.
    await mkdir("src/content/case-studies", { recursive: true });
    await writeFile(`src/content/case-studies/${job.slug}.json`, json);
    console.log("wrote", dir, "and src/content/case-studies/" + job.slug + ".json");
  } catch (error) {
    console.error("FAILED", job.slug, error);
  }
}
