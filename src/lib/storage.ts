import type { AnalysisSettings } from "./types";
import type { PolygonGeometry } from "./geo";

export interface SavedAnalysis {
  id: string;
  name: string;
  createdAt: string;
  aoi: PolygonGeometry;
  before: string;
  after: string;
  beforeDate: string;
  afterDate: string;
  settings: AnalysisSettings;
  summary?: {
    newWaterKm2: number;
    validCoverage: number;
    reliability: string;
  };
}

const KEY = "sentinel.saved-analyses.v1";
const THEME_KEY = "sentinel.theme.v1";

export function loadSaved(): SavedAnalysis[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedAnalysis[];
    return Array.isArray(parsed) ? parsed.slice(0, 24) : [];
  } catch {
    return [];
  }
}

export function persistSaved(items: SavedAnalysis[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items.slice(0, 24)));
  } catch {
    // Storage quotas are non-critical; the workspace remains usable.
  }
}

export function saveAnalysis(item: SavedAnalysis): SavedAnalysis[] {
  const items = loadSaved().filter(existing => existing.id !== item.id);
  const next = [item, ...items].slice(0, 24);
  persistSaved(next);
  return next;
}

export function deleteSaved(id: string): SavedAnalysis[] {
  const next = loadSaved().filter(item => item.id !== id);
  persistSaved(next);
  return next;
}

export function loadTheme(): "dark" | "light" {
  const stored = localStorage.getItem(THEME_KEY);
  return stored === "light" ? "light" : "dark";
}

export function persistTheme(theme: "dark" | "light") {
  localStorage.setItem(THEME_KEY, theme);
}
