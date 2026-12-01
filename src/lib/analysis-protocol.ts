import type { AnalysisResult, AnalysisSettings, StacItem } from "./types";
import type { PolygonGeometry } from "./geo";

export interface RunRequest {
  type: "run";
  id: string;
  before: StacItem;
  after: StacItem;
  geometry: PolygonGeometry;
  settings: AnalysisSettings;
}

export interface ProgressMessage {
  type: "progress";
  id: string;
  stage: string;
  detail: string;
  fraction: number;
}

export interface ResultMessage {
  type: "result";
  id: string;
  result: AnalysisResult;
}

export interface ErrorMessage {
  type: "error";
  id: string;
  code: string;
  message: string;
}

export type WorkerRequest = RunRequest;
export type WorkerResponse = ProgressMessage | ResultMessage | ErrorMessage;
