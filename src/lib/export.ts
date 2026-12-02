import JSZip from "jszip";
import type { AnalysisResult, AnalysisSettings, StacItem } from "./types";
import type { PolygonGeometry } from "./geo";
import { geometryBbox, maskToGeoJSON } from "./geo";
import { downloadBlob, formatArea, formatDateTime, formatPercent } from "./utils";

const DISCLAIMER = "SENTINEL is an experimental Earth observation and research platform. Its outputs are preliminary estimates and should not replace official emergency guidance, professional assessments or evacuation instructions.";

const ATTRIBUTION = "Contains modified Copernicus Sentinel-2 data retrieved through Element 84 Earth Search on AWS Open Data. Copernicus data: European Union / ESA. Basemaps © OpenStreetMap contributors (ODbL), OpenFreeMap or NASA GIBS where selected. Infrastructure data © OpenStreetMap contributors.";

export type WaterLayer = "all" | "before" | "after" | "new" | "persistent" | "unknown";

export function maskForLayer(result: AnalysisResult, layer: WaterLayer): Uint8Array {
  if (layer === "all") return result.mask;
  const selected = new Uint8Array(result.mask.length);
  for (let i = 0; i < selected.length; i++) {
    if (!result.inside[i]) continue;
    if (layer === "before") selected[i] = result.beforeWater[i] ? 2 : 0;
    else if (layer === "after") selected[i] = result.afterWater[i] ? 2 : 0;
    else if (layer === "new") selected[i] = result.mask[i] === 1 ? 1 : 0;
    else if (layer === "persistent") selected[i] = result.mask[i] === 2 ? 2 : 0;
    else selected[i] = result.mask[i] === 3 ? 3 : 0;
  }
  return selected;
}

export function maskToDataUrl(result: AnalysisResult, options: { alpha?: number; hatching?: boolean; layer?: WaterLayer } = {}): string {
  const { width, height } = result;
  const mask = maskForLayer(result, options.layer ?? "all");
  const alpha = options.alpha ?? 220;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  const image = context.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const cls = mask[i];
      let rgba: [number, number, number, number] | null = null;
      if (cls === 1) rgba = [34, 211, 238, alpha];
      else if (cls === 2) rgba = [30, 64, 175, alpha];
      else if (cls === 3 && options.hatching !== false) {
        if ((x + y) % 8 < 2) rgba = [148, 163, 184, Math.min(alpha, 80)];
      }
      if (rgba) {
        image.data[i * 4] = rgba[0];
        image.data[i * 4 + 1] = rgba[1];
        image.data[i * 4 + 2] = rgba[2];
        image.data[i * 4 + 3] = rgba[3];
      }
    }
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL("image/png");
}

export function createMaskBlob(result: AnalysisResult): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = result.width;
  canvas.height = result.height;
  const context = canvas.getContext("2d")!;
  const image = context.createImageData(result.width, result.height);
  for (let i = 0; i < result.mask.length; i++) {
    const cls = result.mask[i];
    let rgba: [number, number, number, number] | null = null;
    if (cls === 1) rgba = [34, 211, 238, 255];
    else if (cls === 2) rgba = [30, 64, 175, 255];
    else if (cls === 3) rgba = [148, 163, 184, 120];
    if (rgba) {
      image.data[i * 4] = rgba[0];
      image.data[i * 4 + 1] = rgba[1];
      image.data[i * 4 + 2] = rgba[2];
      image.data[i * 4 + 3] = rgba[3];
    }
  }
  context.putImageData(image, 0, 0);
  return new Promise(resolve => canvas.toBlob(blob => resolve(blob ?? new Blob()), "image/png"));
}

export function exportGeoJSON(result: AnalysisResult, before: StacItem, after: StacItem, settings: AnalysisSettings) {
  const collection = maskToGeoJSON(result.mask, result.grid, [
    { value: 1, name: "new_water" },
    { value: 2, name: "persistent_water" },
    { value: 3, name: "insufficient_observations" },
  ]);
  const payload = {
    ...collection,
    sentinel: {
      generated_at: new Date().toISOString(),
      before_acquisition: before.datetime,
      after_acquisition: after.datetime,
      before_scene: before.id,
      after_scene: after.id,
      epsg: result.grid.epsg,
      analysis_grid_px: [result.width, result.height],
      effective_resolution_m: result.grid.pixelSize,
      thresholds: settings,
      statistics: result.stats,
      disclaimer: DISCLAIMER,
      attribution: ATTRIBUTION,
      note: "Polygon boundaries are vectorised at 0.5-pixel contours for visualisation. Reported areas come from the raster cell count.",
    },
  };
  downloadBlob(`sentinel-flood-${after.datetime.slice(0, 10)}.geojson`, new Blob([JSON.stringify(payload, null, 2)], { type: "application/geo+json" }));
  return payload;
}

export function exportStatisticsCsv(result: AnalysisResult, before: StacItem, after: StacItem, settings: AnalysisSettings) {
  const s = result.stats;
  const rows: [string, string | number][] = [
    ["generated_at", new Date().toISOString()],
    ["before_scene", before.id],
    ["before_datetime", before.datetime],
    ["before_cloud_cover_pct", before.cloud],
    ["after_scene", after.id],
    ["after_datetime", after.datetime],
    ["after_cloud_cover_pct", after.cloud],
    ["effective_resolution_m", result.grid.pixelSize],
    ["grid_width_px", result.width],
    ["grid_height_px", result.height],
    ["crs", `EPSG:${result.grid.epsg}`],
    ["ndwi_threshold", settings.ndwiThreshold],
    ["mndwi_threshold", settings.mndwiThreshold],
    ["detection_method", settings.method],
    ["denoise", settings.denoise ? "majority_3x3" : "none"],
    ["selected_area_km2", s.totalAreaKm2],
    ["valid_analyzed_area_km2", s.validAreaKm2],
    ["newly_inundated_area_km2", s.newWaterAreaKm2],
    ["persistent_water_area_km2", s.persistentAreaKm2],
    ["receded_water_area_km2", s.recededAreaKm2],
    ["cloud_obscured_area_km2", s.cloudAreaKm2],
    ["insufficient_area_km2", s.unknownAreaKm2],
    ["valid_coverage", s.validCoverage],
    ["new_water_fraction_of_valid", s.newWaterFractionOfValid],
    ["new_water_fraction_of_aoi", s.newWaterFractionOfAoi],
    ["index_agreement", s.agreement],
    ["processing_duration_ms", result.durationMs],
    ["reliability", result.reliability],
    ["reliability_note", result.reliabilityNote],
    ["scientific_disclaimer", DISCLAIMER],
    ["data_attribution", ATTRIBUTION],
  ];
  const csv = rows.map(([key, value]) => `"${key}","${String(value).replace(/"/g, '""')}"`).join("\r\n");
  downloadBlob(`sentinel-statistics-${after.datetime.slice(0, 10)}.csv`, new Blob([`key,value\r\n${csv}`], { type: "text/csv;charset=utf-8" }));
}

export function exportConfig(aoi: PolygonGeometry, before: StacItem, after: StacItem, settings: AnalysisSettings, result?: AnalysisResult) {
  const config = {
    schema: "sentinel.analysis-config.v1",
    generated_at: new Date().toISOString(),
    aoi,
    before_scene: before.id,
    before_datetime: before.datetime,
    after_scene: after.id,
    after_datetime: after.datetime,
    settings,
    result_summary: result ? {
      new_water_km2: result.stats.newWaterAreaKm2,
      valid_coverage: result.stats.validCoverage,
      reliability: result.reliability,
    } : null,
    disclaimer: DISCLAIMER,
    attribution: ATTRIBUTION,
  };
  downloadBlob("sentinel-analysis-config.json", new Blob([JSON.stringify(config, null, 2)], { type: "application/json" }));
}

export function exportMapPng(map: { getCanvas: () => HTMLCanvasElement }, result: AnalysisResult, before: StacItem, after: StacItem, basemap: "dark" | "street" | "terrain" | "satellite") {
  const source = map.getCanvas();
  const canvas = document.createElement("canvas");
  canvas.width = source.width;
  const basemapCredit = basemap === "satellite" ? "NASA EOSDIS GIBS Blue Marble (historical composite)" : basemap === "terrain" ? "OpenTopoMap · OpenStreetMap contributors" : "OpenFreeMap · OpenStreetMap contributors";
  const measure = document.createElement("canvas").getContext("2d");
  if (!measure) throw new Error("Could not prepare the map image.");
  measure.font = "11px sans-serif";
  const lines = [
    `SENTINEL · ${before.datetime.slice(0, 10)} → ${after.datetime.slice(0, 10)} · ${result.grid.pixelSize} m · New water ${formatArea(result.stats.newWaterAreaKm2)}`,
    ...wrapCanvasText(`Copernicus Sentinel-2 data: European Union / ESA. ${basemapCredit}.`, measure, canvas.width - 32),
    ...wrapCanvasText(DISCLAIMER, measure, canvas.width - 32),
  ];
  canvas.height = source.height + 20 + lines.length * 16;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not prepare the map image.");
  context.drawImage(source, 0, 0);
  context.fillStyle = "#050608";
  context.fillRect(0, source.height, canvas.width, canvas.height - source.height);
  context.fillStyle = "#f5f5f7";
  context.font = "11px sans-serif";
  lines.forEach((line, index) => context.fillText(line, 16, source.height + 18 + index * 16, canvas.width - 32));
  const url = canvas.toDataURL("image/png");
  const link = document.createElement("a");
  link.href = url;
  link.download = "sentinel-map.png";
  link.click();
}

function wrapCanvasText(value: string, context: CanvasRenderingContext2D, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of value.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && context.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export async function exportGeoreferencedRaster(result: AnalysisResult, before: StacItem, after: StacItem) {
  const zip = new JSZip();
  const mask = await createMaskBlob(result);
  zip.file("sentinel_flood_mask.png", mask);
  const [minX, , , maxY] = result.grid.bboxUtm;
  const px = result.grid.pixelSize;
  const world = [
    px.toFixed(6),
    "0.000000",
    "0.000000",
    (-px).toFixed(6),
    (minX + px / 2).toFixed(6),
    (maxY - px / 2).toFixed(6),
  ].join("\r\n");
  zip.file("sentinel_flood_mask.pgw", world);
  zip.file("CRS.txt", `SENTINEL classification raster\r\nProjected CRS: EPSG:${result.grid.epsg}\r\nPixel size: ${px} m\r\nGrid: ${result.width} x ${result.height}\r\nClasses: 34,211,238 = new water; 30,64,175 = persistent water; grey = insufficient observations; transparent = land / outside AOI.\r\nWorld file coordinates are in the projected CRS.\r\n\r\nBefore: ${before.id} ${before.datetime}\r\nAfter: ${after.id} ${after.datetime}\r\n${ATTRIBUTION}`);
  zip.file("README.txt", `This archive contains a georeferenced PNG and world file, not a Cloud-Optimized GeoTIFF.\r\nUse the EPSG code above and the .pgw to position the raster in a GIS client.\r\n\r\n${DISCLAIMER}`);
  const blob = await zip.generateAsync({ type: "blob" });
  downloadBlob(`sentinel-raster-${after.datetime.slice(0, 10)}.zip`, blob);
}

export function openReport({
  result,
  before,
  after,
  settings,
  aoiName,
  aoi,
  mapSnapshot,
}: {
  result: AnalysisResult;
  before: StacItem;
  after: StacItem;
  settings: AnalysisSettings;
  aoiName: string;
  aoi: PolygonGeometry;
  mapSnapshot?: string;
}) {
  const s = result.stats;
  const region = geometryBbox(aoi);
  const sen = result.sensitivity.map(p => `<tr><td>${p.offset > 0 ? "+" : ""}${p.offset}</td><td>${p.ndwiThreshold}</td><td>${p.mndwiThreshold}</td><td>${formatArea(p.newWaterAreaKm2)}</td><td>${(p.deltaPct * 100).toFixed(1)}%</td></tr>`).join("");
  const rows = [
    ["Selected area", formatArea(s.totalAreaKm2)],
    ["Valid analyzed area", `${formatArea(s.validAreaKm2)} (${formatPercent(s.validCoverage)})`],
    ["Newly inundated area", formatArea(s.newWaterAreaKm2)],
    ["Persistent water", formatArea(s.persistentAreaKm2)],
    ["Cloud area (within insufficient)", formatArea(s.cloudAreaKm2)],
    ["Insufficient / unknown", formatArea(s.unknownAreaKm2)],
    ["NDWI / MNDWI agreement", formatPercent(s.agreement)],
    ["Effective resolution", `${result.grid.pixelSize} m (EPSG:${result.grid.epsg})`],
    ["Processing duration", `${(result.durationMs / 1000).toFixed(1)} s`],
  ].map(([k, v]) => `<tr><th>${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`).join("");

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>SENTINEL report — ${escapeHtml(after.datetime.slice(0, 10))}</title>
<style>
  @page { margin: 18mm; }
  * { box-sizing: border-box; }
  body { font-family: Inter, ui-sans-serif, system-ui, sans-serif; color:#0a0f16; margin:0; font-size:11px; line-height:1.6; }
  header { display:flex; justify-content:space-between; align-items:flex-start; border-bottom:1px solid #cbd5e1; padding-bottom:14px; }
  .brand { font-family: ui-monospace, monospace; letter-spacing:.22em; font-size:13px; }
  h1 { font-size:25px; letter-spacing:-.04em; font-weight:600; margin:26px 0 6px; }
  h2 { font-size:12px; letter-spacing:.14em; text-transform:uppercase; font-family: ui-monospace, monospace; margin:26px 0 8px; color:#334155; }
  .meta { color:#475569; font-size:10px; }
  .grid { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
  table { width:100%; border-collapse:collapse; }
  th, td { text-align:left; border-bottom:1px solid #e2e8f0; padding:6px 0; vertical-align:top; }
  th { color:#475569; font-weight:500; width:46%; }
  img { width:100%; height:auto; border:1px solid #cbd5e1; }
  .warn { border-left:3px solid #b45309; background:#fffbeb; padding:10px 12px; font-size:10px; }
  .note { color:#475569; font-size:9.5px; }
  footer { margin-top:28px; border-top:1px solid #cbd5e1; padding-top:10px; font-size:9px; color:#475569; }
  .pill { display:inline-block; border:1px solid #94a3b8; padding:2px 7px; font-family:ui-monospace,monospace; font-size:9px; letter-spacing:.08em; text-transform:uppercase; }
</style></head><body>
<header>
  <div><div class="brand">SENTINEL</div><div class="meta">Earth Observation &amp; Disaster Intelligence</div></div>
  <div style="text-align:right" class="meta">Preliminary analysis report<br>${new Date().toISOString().slice(0, 10)}</div>
</header>
<h1>Flood change analysis</h1>
 <div class="meta">${escapeHtml(aoiName)} · ${region.map(value => value.toFixed(5)).join(", ")} (west, south, east, north) · <span class="pill">${result.reliability}</span></div>
${mapSnapshot ? `<img src="${mapSnapshot}" alt="Map snapshot">` : ""}
<h2>Observations</h2>
<div class="grid">
  <div><strong>Before</strong><br>${escapeHtml(before.id)}<br>${formatDateTime(before.datetime)}<br>Cloud cover ${formatPercent(before.cloud / 100)}</div>
  <div><strong>After</strong><br>${escapeHtml(after.id)}<br>${formatDateTime(after.datetime)}<br>Cloud cover ${formatPercent(after.cloud / 100)}</div>
</div>
<h2>Results</h2>
<table>${rows}</table>
<h2>Threshold sensitivity</h2>
<table><thead><tr><th>Offset</th><th>NDWI</th><th>MNDWI</th><th>New water</th><th>Δ baseline</th></tr></thead><tbody>${sen}</tbody></table>
<h2>Method</h2>
<p>Sentinel-2 Level-2A surface reflectance (B03, B08, B11) was sampled on a common ${result.grid.pixelSize} m UTM grid. Water was detected where ${settings.method === "combined" ? "both NDWI and MNDWI exceeded" : settings.method === "ndwi" ? "NDWI exceeded" : "MNDWI exceeded"} the selected thresholds. Clouds, cloud shadows and missing data were excluded using the Scene Classification Layer. Newly inundated pixels are valid in both acquisitions, water in the after scene, and non-water in the before scene. Areas are summed from projected raster cells.</p>
<p>Thresholds: NDWI &gt; ${settings.ndwiThreshold}; MNDWI &gt; ${settings.mndwiThreshold}; ${settings.denoise ? "3×3 majority filter applied" : "no majority filter"}.</p>
<h2>Uncertainty</h2>
 <div class="warn">${escapeHtml(result.reliabilityNote)} Cloud cover (${formatPercent(s.cloudCoverage)}), temporal separation, ${result.grid.pixelSize} m analysis resolution, mixed shoreline pixels and sediment-laden shallow water all affect this estimate. Wet soil can meet the water thresholds. A detected water pixel is not a confirmed damage assessment.</div>
<h2>Attribution &amp; limitations</h2>
<p class="note">${escapeHtml(ATTRIBUTION)}</p>
<p class="note">${escapeHtml(DISCLAIMER)} This report was generated from open satellite data without independent ground verification.</p>
<footer>SENTINEL · self-generated research output · ${escapeHtml(before.id)} → ${escapeHtml(after.id)}</footer>
</body></html>`;

  const win = window.open("", "_blank");
  if (!win) return false;
  win.document.open();
  win.document.write(html);
  win.document.close();
  setTimeout(() => win.print(), 600);
  return true;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
}
