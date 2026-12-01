import { useCallback, useEffect, useRef, useState } from "react";
import type { AnalysisResult, AnalysisSettings, StacItem } from "@/lib/types";
import type { PolygonGeometry } from "@/lib/geo";
import type { WorkerResponse } from "@/lib/analysis-protocol";

export interface ProgressState {
  stage: string;
  detail: string;
  fraction: number;
}

export type RunStatus = "idle" | "running" | "done" | "error";

export function useAnalysisEngine() {
  const workerRef = useRef<Worker | null>(null);
  const [status, setStatus] = useState<RunStatus>("idle");
  const [progress, setProgress] = useState<ProgressState>({ stage: "", detail: "", fraction: 0 });
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<{ code: string; message: string } | null>(null);
  const activeId = useRef<string>("");

  const ensureWorker = useCallback(() => {
    if (workerRef.current) return workerRef.current;
    const worker = new Worker(new URL("../workers/analysis.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const message = event.data;
      if (message.id !== activeId.current) return;
      if (message.type === "progress") {
        setProgress({ stage: message.stage, detail: message.detail, fraction: message.fraction });
      } else if (message.type === "result") {
        setResult(message.result);
        setStatus("done");
        setProgress({ stage: "Complete", detail: "", fraction: 1 });
      } else if (message.type === "error") {
        setError({ code: message.code, message: message.message });
        setStatus("error");
      }
    };
    worker.onerror = () => {
      setError({ code: "WORKER_FAILED", message: "The analysis worker stopped unexpectedly. Retry, or reduce the selected area." });
      setStatus("error");
    };
    workerRef.current = worker;
    return worker;
  }, []);

  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

  const start = useCallback((before: StacItem, after: StacItem, geometry: PolygonGeometry, settings: AnalysisSettings) => {
    const worker = ensureWorker();
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    activeId.current = id;
    setStatus("running");
    setError(null);
    setResult(null);
    setProgress({ stage: "Queued", detail: "Preparing the analysis worker", fraction: 0.01 });
    worker.postMessage({ type: "run", id, before, after, geometry, settings });
  }, [ensureWorker]);

  const cancel = useCallback(() => {
    workerRef.current?.terminate();
    workerRef.current = null;
    activeId.current = "";
    setStatus("error");
    setError({ code: "ABORTED", message: "The analysis was cancelled. No partial result was kept." });
  }, []);

  const reset = useCallback(() => {
    workerRef.current?.terminate();
    workerRef.current = null;
    activeId.current = "";
    setStatus("idle");
    setResult(null);
    setError(null);
    setProgress({ stage: "", detail: "", fraction: 0 });
  }, []);

  return { status, progress, result, error, start, cancel, reset };
}
