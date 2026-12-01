import { classify, deriveScene, quantizeIndex, reliabilityFor, trueColor } from "../lib/science";
import { readScene, SceneReadError } from "../lib/scene-reader";
import { buildGrid, geometryBbox, rasterizePolygon } from "../lib/geo";
import type { AnalysisResult } from "../lib/types";
import type { WorkerRequest, WorkerResponse } from "../lib/analysis-protocol";

const scope = self as unknown as {
  postMessage: (message: WorkerResponse, transfer?: Transferable[]) => void;
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
};

function post(message: WorkerResponse, transfer: Transferable[] = []) {
  scope.postMessage(message, transfer);
}

scope.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const request = event.data;
  if (!request || request.type !== "run") return;
  const { id, before, after, geometry, settings } = request;
  const started = performance.now();

  try {
    const bbox = geometryBbox(geometry);
    const grid = buildGrid(bbox, settings.pixelSize, settings.maxGrid);
    const inside = rasterizePolygon(geometry, grid);
    let insideCount = 0;
    for (let i = 0; i < inside.length; i++) insideCount += inside[i];
    if (!insideCount) throw new SceneReadError("The selected geometry does not cover any pixels of the analysis grid.", "EMPTY_AOI");

    post({ type: "progress", id, stage: "Preparing", detail: `Grid ${grid.width} × ${grid.height} px at ${grid.pixelSize} m · EPSG:${grid.epsg}`, fraction: 0.04 });

    post({ type: "progress", id, stage: "Before acquisition", detail: `${before.id} · ${before.datetime.slice(0, 10)}`, fraction: 0.06 });
    const beforeScene = await readScene(before, grid, {
      onProgress: (detail, fraction) => post({ type: "progress", id, stage: `Before · ${before.datetime.slice(0, 10)}`, detail, fraction: 0.06 + fraction * 0.34 }),
    });

    post({ type: "progress", id, stage: "After acquisition", detail: `${after.id} · ${after.datetime.slice(0, 10)}`, fraction: 0.42 });
    const afterScene = await readScene(after, grid, {
      onProgress: (detail, fraction) => post({ type: "progress", id, stage: `After · ${after.datetime.slice(0, 10)}`, detail, fraction: 0.42 + fraction * 0.34 }),
    });

    post({ type: "progress", id, stage: "Computing indices", detail: "NDWI and MNDWI on the common analysis grid", fraction: 0.79 });
    const beforeDerived = deriveScene(beforeScene, settings, grid.width, grid.height);
    const afterDerived = deriveScene(afterScene, settings, grid.width, grid.height);

    post({ type: "progress", id, stage: "Classifying", detail: "Temporal water change and sensitivity", fraction: 0.87 });
    const classified = classify(beforeDerived, afterDerived, grid, inside, settings);
    const reliability = reliabilityFor(classified.stats);

    post({ type: "progress", id, stage: "Rendering", detail: "True-colour previews and inspection grids", fraction: 0.94 });
    const beforeRgb = trueColor(beforeScene.red, beforeScene.green, beforeScene.blue, grid.width, grid.height);
    const afterRgb = trueColor(afterScene.red, afterScene.green, afterScene.blue, grid.width, grid.height);

    const result: AnalysisResult = {
      mask: classified.mask,
      inside,
      beforeWater: beforeDerived.water,
      afterWater: afterDerived.water,
      width: grid.width,
      height: grid.height,
      grid,
      stats: classified.stats,
      sensitivity: classified.sensitivity,
      beforeRgb,
      afterRgb,
      ndwiBefore: quantizeIndex(beforeDerived.ndwi),
      ndwiAfter: quantizeIndex(afterDerived.ndwi),
      mndwiBefore: quantizeIndex(beforeDerived.mndwi),
      mndwiAfter: quantizeIndex(afterDerived.mndwi),
      sclBefore: beforeScene.scl,
      sclAfter: afterScene.scl,
      greenBefore: quantizeReflectance(beforeScene.green),
      greenAfter: quantizeReflectance(afterScene.green),
      nirBefore: quantizeReflectance(beforeScene.nir),
      nirAfter: quantizeReflectance(afterScene.nir),
      swirBefore: quantizeReflectance(beforeScene.swir),
      swirAfter: quantizeReflectance(afterScene.swir),
      durationMs: Math.round(performance.now() - started),
      reliability: reliability.level,
      reliabilityNote: reliability.note,
    };

    post({ type: "progress", id, stage: "Complete", detail: reliability.note, fraction: 1 });
    post({ type: "result", id, result }, [
      result.mask.buffer,
      result.inside.buffer,
      result.beforeWater.buffer,
      result.afterWater.buffer,
      result.beforeRgb.buffer,
      result.afterRgb.buffer,
      result.ndwiBefore.buffer,
      result.ndwiAfter.buffer,
      result.mndwiBefore.buffer,
      result.mndwiAfter.buffer,
      result.sclBefore.buffer,
      result.sclAfter.buffer,
      result.greenBefore.buffer,
      result.greenAfter.buffer,
      result.nirBefore.buffer,
      result.nirAfter.buffer,
      result.swirBefore.buffer,
      result.swirAfter.buffer,
    ]);
  } catch (error) {
    const err = error as Error;
    const code = error instanceof SceneReadError ? error.code : "PROCESSING_FAILED";
    post({
      type: "error",
      id,
      code,
      message: err?.message || "The analysis failed while processing satellite data.",
    });
  }
};

function quantizeReflectance(values: Float32Array): Uint16Array {
  const out = new Uint16Array(values.length);
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    out[i] = Number.isFinite(v) ? Math.max(0, Math.min(60000, Math.round(v * 10000))) : 0;
  }
  return out;
}
