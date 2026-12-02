import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowUpRight,
  Bookmark,
  CircleHelp,
  Eraser,
  Hexagon,
  Layers,
  LogOut,
  Moon,
  Play,
  RefreshCw,
  Search,
  Square,
  Sun,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { Map as MapLibreMap } from "maplibre-gl";
import { Logo } from "@/components/site/Logo";
import type { Basemap, DrawMode, MapMode } from "@/components/app/MapView";
import { ObservationPicker, type SearchState } from "@/components/app/ObservationPicker";
import { PixelInspector } from "@/components/app/PixelInspector";
import { ResultsPanel } from "@/components/app/ResultsPanel";
import { Field, inputClass, PanelSection, Segmented, Spinner, Toggle } from "@/components/app/ui";
import { useAnalysisEngine } from "@/hooks/useAnalysisEngine";
import { searchObservations, type SearchParams } from "@/lib/stac";
import { searchPlaces, type Place } from "@/lib/geocode";
import {
  bboxPolygon,
  buildGrid,
  geometryBbox,
  polygonAreaKm2,
  type PolygonGeometry,
} from "@/lib/geo";
import { assessExposure, type ExposureResult } from "@/lib/infrastructure";
import {
  deleteSaved,
  loadSaved,
  loadTheme,
  persistTheme,
  saveAnalysis,
  type SavedAnalysis,
} from "@/lib/storage";
import type { AnalysisSettings, DetectionMethod, StacItem } from "@/lib/types";
import { studies } from "@/content/caseStudies";
import { clamp, cn, formatArea, formatDate, formatPercent, uid } from "@/lib/utils";
import { parseGeoJsonRegion } from "@/lib/region-import";
import type { WaterLayer } from "@/lib/export";
import "./Workspace.css";

const DEFAULT_SETTINGS: AnalysisSettings = {
  ndwiThreshold: 0,
  mndwiThreshold: 0,
  method: "combined",
  denoise: false,
  pixelSize: 20,
  maxGrid: 1400,
};

const MapView = lazy(() => import("@/components/app/MapView").then(module => ({ default: module.MapView })));

const MAX_ANALYSIS_AREA_KM2 = 600;

const today = new Date();
const daysAgo = (days: number) => new Date(today.getTime() - days * 86_400_000).toISOString().slice(0, 10);

function dateInput(iso: string): string {
  return iso.slice(0, 10);
}

export default function AppPage() {
  const [params] = useSearchParams();
  const [mobile, setMobile] = useState(() => window.matchMedia("(max-width: 639px)").matches);
  const caseSlug = params.get("case");
  const [theme, setTheme] = useState<"dark" | "light">(loadTheme);
  const [basemap, setBasemap] = useState<Basemap>("dark");
  const [drawMode, setDrawMode] = useState<DrawMode>("none");
  const [drawError, setDrawError] = useState<string | null>(null);

  const [aoi, setAoi] = useState<PolygonGeometry | null>(null);
  const [aoiName, setAoiName] = useState("Custom area");
  const [loadedCase, setLoadedCase] = useState<string | null>(null);
  const [flyTo, setFlyTo] = useState<{ bbox: [number, number, number, number]; nonce: number } | null>(null);

  const [placeQuery, setPlaceQuery] = useState("");
  const [places, setPlaces] = useState<Place[]>([]);
  const [placeState, setPlaceState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [placeError, setPlaceError] = useState<string | null>(null);
  const [placesOpen, setPlacesOpen] = useState(false);

  const [start, setStart] = useState(daysAgo(150));
  const [end, setEnd] = useState(today.toISOString().slice(0, 10));
  const [maxCloud, setMaxCloud] = useState(35);
  const [observations, setObservations] = useState<StacItem[]>([]);
  const [before, setBefore] = useState<StacItem | null>(null);
  const [after, setAfter] = useState<StacItem | null>(null);
  const [searchState, setSearchState] = useState<SearchState>("idle");
  const [searchError, setSearchError] = useState<string | null>(null);

  const [settings, setSettings] = useState<AnalysisSettings>(() => mobile ? { ...DEFAULT_SETTINGS, pixelSize: 60, maxGrid: 1000 } : DEFAULT_SETTINGS);
  const [mode, setMode] = useState<MapMode>("after");
  const [swipe, setSwipe] = useState(50);
  const [imageryVisible, setImageryVisible] = useState(true);
  const [maskVisible, setMaskVisible] = useState(true);
  const [maskOpacity, setMaskOpacity] = useState(0.8);
  const [imageryOpacity, setImageryOpacity] = useState(1);
  const [overlayAbove, setOverlayAbove] = useState(true);
  const [maskLayer, setMaskLayer] = useState<WaterLayer>("all");
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [coordinateInput, setCoordinateInput] = useState("");
  const [regionError, setRegionError] = useState<string | null>(null);
  const regionInput = useRef<HTMLInputElement>(null);
  const controlsRef = useRef<HTMLElement>(null);
  const settingsSectionRef = useRef<HTMLElement>(null);
  const [inspect, setInspect] = useState(false);
  const [inspectPoint, setInspectPoint] = useState<{ lon: number; lat: number } | null>(null);
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const [resultsOpen, setResultsOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);
  const [saved, setSaved] = useState<SavedAnalysis[]>(loadSaved);

  const [exposure, setExposure] = useState<ExposureResult | null>(null);
  const [exposureState, setExposureState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [exposureError, setExposureError] = useState<string | null>(null);

  const engine = useAnalysisEngine();
  const { start: startAnalysis } = engine;
  const appliedCase = useRef<string | null>(null);
  const autoRunPending = useRef(false);
  const searchSequence = useRef(0);
  const placeSequence = useRef(0);
  const exposureSequence = useRef(0);
  const lastRunInputs = useRef<{ aoi: PolygonGeometry; beforeId: string; afterId: string; settings: AnalysisSettings } | null>(null);

  useEffect(() => {
    persistTheme(theme);
  }, [theme]);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 639px)");
    const update = () => setMobile(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    exposureSequence.current++;
    setExposure(null);
    setExposureState("idle");
    setExposureError(null);
    setInspectPoint(null);
    if (engine.result) setMode("after");
    // Only react to a new result object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine.result]);

  useEffect(() => {
    if (engine.status === "error") setResultsOpen(true);
    if (engine.status === "done") setResultsOpen(true);
  }, [engine.status]);

  // ── Geocoding ──────────────────────────────────────────────────────
  const findPlace = async () => {
    const query = placeQuery.trim();
    if (query.length < 3) return;
    const sequence = ++placeSequence.current;
    setPlaceState("loading");
    setPlacesOpen(true);
    try {
      const results = await searchPlaces(query);
      if (sequence !== placeSequence.current) return;
      setPlaces(results);
      setPlaceState("ready");
      setPlaceError(null);
    } catch (error) {
      if (sequence !== placeSequence.current) return;
      setPlaceState("error");
      setPlaceError(error instanceof Error ? error.message : "Geocoding failed.");
    }
  };

  const choosePlace = (place: Place) => {
    searchSequence.current++;
    placeSequence.current++;
    const geometry = bboxPolygon(place.bbox);
    setAoi(geometry);
    setAoiName(place.name);
    setLoadedCase(null);
    setPlacesOpen(false);
    setPlaceQuery("");
    setPlaces([]);
    setFlyTo({ bbox: place.bbox, nonce: Date.now() });
    setSearchState("idle");
    setObservations([]);
    setBefore(null);
    setAfter(null);
    engine.reset();
  };

  const chooseCoordinates = () => {
    const parts = coordinateInput.split(/[ ,]+/).map(Number);
    if (parts.length !== 2 || parts.some(value => !Number.isFinite(value)) || Math.abs(parts[0]) > 85 || Math.abs(parts[1]) > 180) {
      setRegionError("Enter latitude, longitude in decimal degrees, for example 39.39, 22.03.");
      return;
    }
    const [lat, lon] = parts;
    const halfLat = 2.5 / 111.32;
    const halfLon = 2.5 / (111.32 * Math.max(0.1, Math.cos(lat * Math.PI / 180)));
    choosePlace({ name: `${lat.toFixed(4)}°, ${lon.toFixed(4)}°`, detail: "Coordinate area · about 5 × 5 km", center: [lon, lat], bbox: [Math.max(-180, lon - halfLon), lat - halfLat, Math.min(180, lon + halfLon), lat + halfLat] });
    setRegionError(null);
    setControlsOpen(false);
  };

  const importRegion = async (file: File | undefined) => {
    if (!file) return;
    try {
      if (file.size > 2_000_000) throw new Error("The GeoJSON file is over 2 MB. Simplify the region before importing.");
      const geometry = parseGeoJsonRegion(JSON.parse(await file.text()));
      const area = polygonAreaKm2(geometry);
      const limit = mobile ? 100 : MAX_ANALYSIS_AREA_KM2;
      if (!Number.isFinite(area) || area <= 0 || area > limit) throw new Error(`The polygon area must be between 0 and ${limit} km² on this device.`);
      const extent = buildGrid(geometryBbox(geometry), 20, 1400);
      if (extent.width * extent.pixelSize > 30_000 || extent.height * extent.pixelSize > 30_000) throw new Error("The region's bounding box is too wide. Import a smaller area.");
      searchSequence.current++;
      setAoi(geometry);
      setAoiName(file.name.replace(/\.geojson$|\.json$/i, ""));
      setFlyTo({ bbox: geometryBbox(geometry), nonce: Date.now() });
      setObservations([]);
      setBefore(null);
      setAfter(null);
      setSearchState("idle");
      setLoadedCase(null);
      engine.reset();
      setRegionError(null);
      setControlsOpen(false);
    } catch (error) {
      setRegionError(error instanceof SyntaxError ? "The file is not valid JSON." : error instanceof Error ? error.message : "Could not import this region.");
    } finally {
      if (regionInput.current) regionInput.current.value = "";
    }
  };

  // ── Search ─────────────────────────────────────────────────────────
  const runSearch = useCallback(
    async (
      geometry: PolygonGeometry | null = aoi,
      ids?: { before: string; after: string } | null,
      range?: { start: string; end: string },
    ) => {
      if (!geometry) {
        setSearchError("Select an area of interest before searching the archive.");
        setSearchState("error");
        return;
      }
      const searchStart = range?.start ?? start;
      const searchEnd = range?.end ?? end;
      if (!searchStart || !searchEnd || new Date(searchStart) > new Date(searchEnd)) {
        setSearchError("The date range is invalid. The start date must not follow the end date.");
        setSearchState("error");
        return;
      }
      const sequence = ++searchSequence.current;
      const bbox = geometryBbox(geometry);
      const extent = buildGrid(bbox, 20, 1400);
      if (extent.width * extent.pixelSize > 30_000 || extent.height * extent.pixelSize > 30_000) {
        setSearchError("The selected region spans more than 30 km in one direction. Select a smaller area.");
        setSearchState("error");
        return;
      }
      setSearchState("loading");
      setSearchError(null);
      try {
        const request: SearchParams = { bbox, start: searchStart, end: searchEnd, maxCloud: ids ? 100 : maxCloud, limit: 80 };
        const items = (await searchObservations(request)).slice().sort((a, b) => a.datetime.localeCompare(b.datetime));
        if (sequence !== searchSequence.current) return;
        setObservations(items);
        setSearchState("ready");
        if (!items.length) {
          autoRunPending.current = false;
          setBefore(null);
          setAfter(null);
          return;
        }
        if (ids) {
          const matchBefore = items.find(item => item.id === ids.before) ?? null;
          const matchAfter = items.find(item => item.id === ids.after) ?? null;
          setBefore(matchBefore ?? items[0]);
          setAfter(matchAfter ?? items[items.length - 1]);
          return;
        }
        setBefore(items[0]);
        setAfter(items.length > 1 ? items[items.length - 1] : null);
      } catch (error) {
        if (sequence !== searchSequence.current) return;
        if ((error as Error)?.name === "AbortError") return;
        autoRunPending.current = false;
        setSearchState("error");
        setSearchError(error instanceof Error ? error.message : "The archive search failed.");
      }
    },
    [aoi, start, end, maxCloud],
  );

  // ── Case study deep link ───────────────────────────────────────────
  useEffect(() => {
    if (!caseSlug || appliedCase.current === caseSlug) return;
    const study = studies.find(item => item.slug === caseSlug);
    if (!study) return;
    appliedCase.current = caseSlug;
    const geometry = bboxPolygon(study.aoi);
    const beforeDate = dateInput(study.record.before.datetime);
    const afterDate = dateInput(study.record.after.datetime);
    setAoi(geometry);
    setAoiName(study.shortTitle);
    setLoadedCase(study.slug);
    setStart(beforeDate);
    setEnd(afterDate);
    setSettings(prev => ({
      ...prev,
      ndwiThreshold: study.record.settings.ndwiThreshold,
      mndwiThreshold: study.record.settings.mndwiThreshold,
      method: (study.record.settings.method as DetectionMethod) ?? "combined",
      denoise: Boolean(study.record.settings.denoise),
      pixelSize: study.record.settings.pixelSize ?? 20,
    }));
    setFlyTo({ bbox: study.aoi, nonce: Date.now() });
    setBefore(null);
    setAfter(null);
    setObservations([]);
    engine.reset();
    if (study.status === "verified") autoRunPending.current = true;
    // Widen the STAC window slightly so the named scenes cannot fall outside it.
    const rangeStart = new Date(new Date(beforeDate).getTime() - 3 * 86_400_000).toISOString().slice(0, 10);
    const rangeEnd = new Date(new Date(afterDate).getTime() + 3 * 86_400_000).toISOString().slice(0, 10);
    void runSearch(
      geometry,
      { before: study.record.before.id, after: study.record.after.id },
      { start: rangeStart, end: rangeEnd },
    );
    // A new deep link is applied once; later searches are user-driven.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caseSlug]);

  // Auto-run a deep-linked, verified case study once both scenes are selected.
  useEffect(() => {
    if (!autoRunPending.current || !aoi || !before || !after) return;
    autoRunPending.current = false;
    setMode("after");
    lastRunInputs.current = { aoi, beforeId: before.id, afterId: after.id, settings };
    startAnalysis(before, after, aoi, settings);
    setResultsOpen(true);
  }, [before, after, aoi, settings, startAnalysis]);

  useEffect(() => {
    const previous = lastRunInputs.current;
    if (!previous || (previous.aoi === aoi && previous.beforeId === before?.id && previous.afterId === after?.id && previous.settings === settings)) return;
    lastRunInputs.current = null;
    engine.reset();
    setResultsOpen(false);
    // The reset callback is stable; a new result does not invalidate its own inputs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aoi, before, after, settings]);

  const quickSelect = (kind: "earliest-latest" | "closest-pair") => {
    if (observations.length < 2) return;
    if (kind === "earliest-latest") {
      setBefore(observations[0]);
      setAfter(observations[observations.length - 1]);
      return;
    }
    const half = Math.ceil(observations.length / 2);
    const firstHalf = observations.slice(0, half);
    const secondHalf = observations.slice(half);
    const clear = (list: StacItem[]) => list.reduce((best, item) => (item.cloud < best.cloud ? item : best), list[0]);
    setBefore(clear(firstHalf));
    setAfter(clear(secondHalf.length ? secondHalf : observations));
  };

  const selectObservation = (item: StacItem, role: "before" | "after") => {
    if (role === "before") {
      setBefore(item);
      if (after?.id === item.id) setAfter(null);
    } else {
      setAfter(item);
      if (before?.id === item.id) setBefore(null);
    }
  };

  // ── Derived state ──────────────────────────────────────────────────
  const aoiBbox = useMemo(() => (aoi ? geometryBbox(aoi) : null), [aoi]);
  const aoiArea = useMemo(() => (aoi ? polygonAreaKm2(aoi) : 0), [aoi]);
  const gridPreview = useMemo(() => {
    if (!aoiBbox) return null;
    try {
      return buildGrid(aoiBbox, settings.pixelSize, settings.maxGrid);
    } catch {
      return null;
    }
  }, [aoiBbox, settings.pixelSize, settings.maxGrid]);

  const maxAnalysisArea = mobile ? 100 : MAX_ANALYSIS_AREA_KM2;
  const areaTooLarge = aoiArea > maxAnalysisArea;
  const extentTooWide = Boolean(gridPreview && (gridPreview.width * gridPreview.pixelSize > 30_000 || gridPreview.height * gridPreview.pixelSize > 30_000));
  const orderingInvalid = Boolean(before && after && new Date(after.datetime) <= new Date(before.datetime));
  const canRun = Boolean(aoi && before && after && !orderingInvalid && !areaTooLarge && !extentTooWide && engine.status !== "running");
  const runBlocked = !aoi
    ? "Select or draw an area of interest."
    : !before || !after
      ? "Choose both a before and an after acquisition."
      : orderingInvalid
        ? "The after acquisition must be later than the before acquisition."
        : extentTooWide
          ? "The selected region spans more than 30 km in one direction. Select a smaller area."
        : areaTooLarge
          ? `The selected area is ${formatArea(aoiArea)}. Reduce it below ${maxAnalysisArea} km².`
          : null;

  const run = () => {
    if (!aoi || !before || !after || orderingInvalid || areaTooLarge || extentTooWide) return;
    setMode("after");
    lastRunInputs.current = { aoi, beforeId: before.id, afterId: after.id, settings };
    startAnalysis(before, after, aoi, settings);
    setResultsOpen(true);
  };

  const assess = async () => {
    if (!engine.result || !aoi) return;
    const sequence = ++exposureSequence.current;
    setExposureState("loading");
    setExposureError(null);
    try {
      const result = await assessExposure(aoi, engine.result);
      if (sequence !== exposureSequence.current) return;
      setExposure(result);
      setExposureState("done");
    } catch (error) {
      if (sequence !== exposureSequence.current) return;
      setExposureState("error");
      setExposureError(error instanceof Error ? error.message : "Infrastructure assessment failed.");
    }
  };

  const persist = () => {
    if (!engine.result || !before || !after || !aoi) return;
    const record: SavedAnalysis = {
      id: uid(),
      name: aoiName,
      createdAt: new Date().toISOString(),
      aoi,
      before: before.id,
      after: after.id,
      beforeDate: before.datetime,
      afterDate: after.datetime,
      settings,
      summary: {
        newWaterKm2: engine.result.stats.newWaterAreaKm2,
        validCoverage: engine.result.stats.validCoverage,
        reliability: engine.result.reliability,
      },
    };
    setSaved(saveAnalysis(record));
  };

  const openSaved = (item: SavedAnalysis) => {
    setSavedOpen(false);
    const sequence = ++searchSequence.current;
    lastRunInputs.current = null;
    engine.reset();
    setObservations([]);
    setBefore(null);
    setAfter(null);
    appliedCase.current = null;
    const geometry = item.aoi;
    setAoi(geometry);
    setAoiName(item.name);
    setLoadedCase(null);
    setSettings(item.settings);
    const startDate = new Date(new Date(item.beforeDate).getTime() - 20 * 86_400_000).toISOString().slice(0, 10);
    const endDate = new Date(new Date(item.afterDate).getTime() + 12 * 86_400_000).toISOString().slice(0, 10);
    setStart(startDate);
    setEnd(endDate);
    const bbox = geometryBbox(geometry);
    setFlyTo({ bbox, nonce: Date.now() });
    setSearchState("loading");
    setSearchError(null);
    // Search with explicit dates so the saved acquisitions can be resolved.
    (async () => {
      try {
        const items = (await searchObservations({ bbox, start: startDate, end: endDate, maxCloud: 100, limit: 80 }))
          .slice()
          .sort((a, b) => a.datetime.localeCompare(b.datetime));
        if (sequence !== searchSequence.current) return;
        setObservations(items);
        setSearchState("ready");
        setBefore(items.find(i => i.id === item.before) ?? items[0] ?? null);
        setAfter(items.find(i => i.id === item.after) ?? items[items.length - 1] ?? null);
      } catch (error) {
        if (sequence !== searchSequence.current) return;
        setSearchState("error");
        setSearchError(error instanceof Error ? error.message : "The saved analysis could not be reloaded.");
      }
    })();
  };

  const removeSaved = (id: string) => setSaved(deleteSaved(id));

  const resetWorkspace = () => {
    searchSequence.current++;
    exposureSequence.current++;
    setAoi(null);
    setAoiName("Custom area");
    setLoadedCase(null);
    setObservations([]);
    setBefore(null);
    setAfter(null);
    setSearchState("idle");
    setSearchError(null);
    setDrawMode("none");
    setInspect(false);
    setInspectPoint(null);
    setExposure(null);
    setExposureState("idle");
    engine.reset();
    setSavedOpen(false);
  };

  const openControls = (settingsSection = false) => {
    setLeftCollapsed(false);
    setControlsOpen(true);
    requestAnimationFrame(() => {
      const controls = controlsRef.current;
      if (!controls) return;
      const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      if (!settingsSection) {
        controls.scrollTo({ top: 0, behavior });
        return;
      }
      const target = settingsSectionRef.current;
      if (!target) return;
      const offset = window.matchMedia("(min-width: 1024px)").matches ? 12 : 56;
      controls.scrollTo({
        top: controls.scrollTop + target.getBoundingClientRect().top - controls.getBoundingClientRect().top - offset,
        behavior,
      });
      target.focus({ preventScroll: true });
    });
  };

  return (
    <div
      className={cn("workspace-shell flex min-h-[100svh] flex-col bg-[var(--bg)] text-[var(--text)] lg:h-[100svh] lg:overflow-hidden", theme === "light" ? "app-light" : "app-dark")}
    >
      <header className="workspace-header z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[var(--line)] bg-[var(--panel)] px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-4">
          <Link to="/" className="shrink-0" aria-label="SENTINEL home">
            <Logo />
          </Link>
          <span className="workspace-subtitle hidden text-[12px] text-[var(--faint)] lg:inline">Flood observation</span>
        </div>

        <nav aria-label="Workspace" className="workspace-nav hidden items-center gap-4 text-[12px] text-[var(--muted)] md:flex">
          <a href="#workspace-map" aria-current="page" className="hover:text-[var(--text)]">Workspace</a>
          <button type="button" onClick={() => openControls()} className="hover:text-[var(--text)]">Analysis</button>
          <Link to="/case-studies" className="hover:text-[var(--text)]">Case studies</Link>
          <Link to="/research" className="hover:text-[var(--text)]">Research</Link>
          <button type="button" onClick={() => openControls(true)} aria-controls="detection-settings" className="hover:text-[var(--text)]">Settings</button>
        </nav>

        <div className="flex items-center gap-1">
          <span className="workspace-sensor hidden text-[11px] text-[var(--muted)] xl:inline-flex">Sentinel-2 L2A</span>
          {aoi && <span className="workspace-area hidden max-w-32 truncate text-[11px] text-[var(--muted)] 2xl:inline-flex" title={aoiName}>{aoiName}</span>}
          <span className={cn("workspace-status hidden text-[11px] xl:inline-flex", engine.status === "done" ? "is-done" : engine.status === "error" ? "is-error" : "")}>{engine.status === "running" ? "Analyzing" : engine.status === "done" ? "Analysis complete" : engine.status === "error" ? "Analysis stopped" : "Ready to analyze"}</span>
          <button type="button" onClick={() => setLeftCollapsed(value => !value)} className="hidden h-8 items-center border border-[var(--line-strong)] px-2 text-[11px] text-[var(--muted)] hover:text-[var(--text)] lg:inline-flex" aria-label={leftCollapsed ? "Show analysis controls" : "Hide analysis controls"}>{leftCollapsed ? "Show controls" : "Hide controls"}</button>
          <button type="button" onClick={() => setRightCollapsed(value => !value)} className="hidden h-8 items-center border border-[var(--line-strong)] px-2 text-[11px] text-[var(--muted)] hover:text-[var(--text)] xl:inline-flex" aria-label={rightCollapsed ? "Show results panel" : "Hide results panel"}>{rightCollapsed ? "Show results" : "Hide results"}</button>
          {engine.result && (
            <button
              type="button"
              onClick={() => setResultsOpen(true)}
              className="inline-flex h-8 items-center gap-1.5 border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2.5 text-[11px] text-[var(--accent)] xl:hidden"
            >
              <Layers className="h-3 w-3" /> Result
            </button>
          )}
          <button
            type="button"
            onClick={() => setSavedOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 px-2 text-[11px] text-[var(--muted)] transition-colors hover:text-[var(--text)]"
            title="Saved analyses"
          >
            <Bookmark className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Saved</span>
            {saved.length > 0 && <span className="text-[var(--accent)]">{saved.length}</span>}
          </button>
          <button
            type="button"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="inline-flex h-8 w-8 items-center justify-center text-[var(--muted)] transition-colors hover:text-[var(--text)]"
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          >
            {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
          <Link
            to="/methodology"
            className="hidden h-8 w-8 items-center justify-center text-[var(--muted)] transition-colors hover:text-[var(--text)] sm:inline-flex"
            aria-label="Methodology and help"
          >
            <CircleHelp className="h-3.5 w-3.5" />
          </Link>
          <Link
            to="/"
            className="ml-1 hidden h-8 items-center gap-1.5 border border-[var(--line-strong)] px-2.5 text-[11px] text-[var(--muted)] transition-colors hover:text-[var(--text)] sm:inline-flex"
          >
            <LogOut className="h-3 w-3" /> Overview
          </Link>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* ── Controls ─────────────────────────────────────────────── */}
        <aside id="analysis-controls" ref={controlsRef} className={cn("workspace-controls fixed inset-x-0 bottom-0 z-40 max-h-[80svh] w-full overflow-y-auto rounded-t-lg border-t border-[var(--line)] bg-[var(--panel)] shadow-[0_-15px_45px_rgba(0,0,0,0.5)] scroll-thin lg:static lg:order-1 lg:max-h-none lg:w-[288px] lg:shrink-0 lg:rounded-none lg:border-t-0 lg:border-r lg:shadow-none xl:w-[300px]", controlsOpen ? "block" : "hidden lg:block", leftCollapsed && "lg:hidden") }>
          <div className="sticky top-0 z-20 flex items-center justify-between border-b border-[var(--line)] bg-[var(--panel)] px-4 py-3 lg:hidden">
            <strong className="mono text-[11px] tracking-[0.12em] uppercase">Analysis controls</strong>
            <button type="button" onClick={() => setControlsOpen(false)} aria-label="Close analysis controls" className="flex h-10 w-10 items-center justify-center"><X className="h-4 w-4" /></button>
          </div>
          {loadedCase && (
            <div className="flex items-start justify-between gap-3 border-b border-[var(--accent)]/25 bg-[var(--accent-soft)] px-4 py-3">
              <div>
                <p className="mono text-[11px] tracking-[0.14em] text-[var(--accent)] uppercase">Case study loaded</p>
                <p className="mt-1 text-[11px] leading-snug text-[var(--text)]">{aoiName}</p>
                <Link to="/case-studies" className="mono mt-1 inline-block text-[11px] tracking-[0.1em] text-[var(--muted)] uppercase underline decoration-[var(--line-strong)] underline-offset-2 hover:text-[var(--text)]">
                  Cached previews &amp; notes
                </Link>
              </div>
              <button type="button" onClick={() => setLoadedCase(null)} aria-label="Dismiss case note" className="text-[var(--faint)] hover:text-[var(--text)]">
                <X className="h-3 w-3" />
              </button>
            </div>
          )}

          <PanelSection title="Area of interest">
            <Field label="Search a place" hint="OpenStreetMap">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--faint)]" />
                <input
                  type="text"
                  value={placeQuery}
                  onChange={event => {
                    placeSequence.current++;
                    setPlaceQuery(event.target.value);
                    setPlaces([]);
                    setPlaceState("idle");
                    setPlacesOpen(false);
                  }}
                  onKeyDown={event => { if (event.key === "Enter") void findPlace(); }}
                  onFocus={() => setPlacesOpen(true)}
                  placeholder="City, district, river…"
                  className={cn(inputClass, "pr-8 pl-8")}
                  aria-label="Search for a place"
                  autoComplete="off"
                />
                {placeState === "loading" && <Spinner className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[var(--faint)]" />}
                {placeQuery && placeState !== "loading" && (
                  <button type="button" onClick={() => { placeSequence.current++; setPlaceQuery(""); setPlaces([]); setPlaceState("idle"); setPlacesOpen(false); }} aria-label="Clear place search" className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[var(--faint)] hover:text-[var(--text)]">
                    <X className="h-3 w-3" />
                  </button>
                )}
                {placesOpen && placeQuery.trim().length >= 3 && (
                  <div className="absolute top-full right-0 left-0 z-30 mt-1 max-h-64 overflow-y-auto border border-[var(--line-strong)] bg-[var(--panel)] shadow-[0_18px_40px_rgba(0,0,0,0.4)] scroll-thin">
                    {placeState === "error" && <p className="px-3 py-2.5 text-[11px] leading-relaxed text-[var(--danger)]">{placeError}</p>}
                    {placeState === "ready" && places.length === 0 && <p className="px-3 py-2.5 text-[11px] text-[var(--muted)]">No matching places. Draw the area directly on the map.</p>}
                    {places.map((place, index) => (
                      <button
                        key={`${place.name}-${index}`}
                        type="button"
                        onClick={() => choosePlace(place)}
                        className="block w-full border-b border-[var(--line)] px-3 py-2 text-left last:border-b-0 hover:bg-[var(--panel-2)]"
                      >
                        <span className="block text-[11px] text-[var(--text)]">{place.name}</span>
                        <span className="mt-0.5 block truncate text-[11px] text-[var(--faint)]">{place.detail}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button type="button" onClick={() => void findPlace()} disabled={placeQuery.trim().length < 3 || placeState === "loading"} className="mt-2 min-h-11 w-full border border-[var(--line-strong)] text-[12px] text-[var(--muted)] hover:text-[var(--text)] disabled:opacity-40">Find place</button>
            </Field>

            <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]">
              <Field label="Coordinates" hint="Latitude, longitude">
                <input type="text" value={coordinateInput} onChange={event => setCoordinateInput(event.target.value)} onKeyDown={event => { if (event.key === "Enter") chooseCoordinates(); }} placeholder="39.39, 22.03" className={inputClass} aria-label="Latitude and longitude" />
              </Field>
              <button type="button" onClick={chooseCoordinates} className="min-h-11 self-end border border-[var(--line-strong)] px-3 py-2 text-[11px] text-[var(--muted)] hover:text-[var(--text)]">Go to coordinates</button>
            </div>
            <input ref={regionInput} type="file" accept=".geojson,.json,application/geo+json,application/json" onChange={event => void importRegion(event.target.files?.[0])} className="sr-only" aria-label="Import GeoJSON polygon" />
            <button type="button" onClick={() => regionInput.current?.click()} className="mt-3 inline-flex min-h-11 items-center gap-2 border border-[var(--line-strong)] px-3 text-[11px] text-[var(--muted)] hover:text-[var(--text)]"><Upload className="h-3 w-3" /> Import GeoJSON region</button>
            {regionError && <p role="alert" className="mt-2 text-[11px] text-[var(--danger)]">{regionError}</p>}

            <div className="mt-3 grid grid-cols-3 gap-1">
              <DrawButton icon={<Square className="h-3.5 w-3.5" />} label="Rectangle" active={drawMode === "rect"} onClick={() => setDrawMode(drawMode === "rect" ? "none" : "rect")} />
              <DrawButton icon={<Hexagon className="h-3.5 w-3.5" />} label="Polygon" active={drawMode === "polygon"} onClick={() => setDrawMode(drawMode === "polygon" ? "none" : "polygon")} />
              <DrawButton
                icon={<Eraser className="h-3.5 w-3.5" />}
                label="Clear"
                onClick={() => {
                  searchSequence.current++;
                  exposureSequence.current++;
                  setAoi(null);
                  setAoiName("Custom area");
                  setLoadedCase(null);
                  setObservations([]);
                  setBefore(null);
                  setAfter(null);
                  setSearchState("idle");
                  engine.reset();
                }}
              />
            </div>

            {drawError && <p className="mt-2 text-[11px] leading-relaxed text-[var(--warn)]">{drawError}</p>}

            <div className="mt-3 border border-[var(--line)] bg-[var(--panel-2)] px-3 py-2.5">
              {aoi && aoiBbox ? (
                <>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="mono text-[11px] tracking-[0.12em] text-[var(--faint)] uppercase">Selected extent</span>
                    <span className="mono text-[11px] text-[var(--text)]">{formatArea(aoiArea)}</span>
                  </div>
                  <p className="mono mt-1.5 text-[11px] leading-relaxed text-[var(--faint)]">
                    {aoiBbox[1].toFixed(4)}, {aoiBbox[0].toFixed(4)} → {aoiBbox[3].toFixed(4)}, {aoiBbox[2].toFixed(4)}
                  </p>
                  {gridPreview && (
                    <p className="mono mt-1 text-[11px] leading-relaxed text-[var(--faint)]">
                      Analysis grid {gridPreview.width} × {gridPreview.height} px @ {gridPreview.pixelSize} m · EPSG:{gridPreview.epsg}
                    </p>
                  )}
                  {(areaTooLarge || extentTooWide) && (
                    <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-[var(--warn)]">
                      <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" /> Too large for a browser run. Zoom in and draw a smaller area.
                    </p>
                  )}
                  {mobile && <p className="mt-2 text-[11px] leading-relaxed text-[var(--faint)]">Mobile runs default to a 60 m grid and a 100 km² area limit to reduce memory use. Change the resolution below if your device can support it.</p>}
                </>
              ) : (
                <p className="text-[11px] leading-relaxed text-[var(--muted)]">
                  Search for a place, draw a rectangle, or trace a polygon. Keep the area under 10 × 10 km for fast processing.
                </p>
              )}
            </div>
          </PanelSection>

          <PanelSection title="Layers">
            <Toggle checked={imageryVisible} onChange={setImageryVisible} label="Satellite imagery" />
            <Toggle checked={maskVisible} onChange={setMaskVisible} label="Detected water" />
            <div className="mt-2 border-t border-[var(--line)] pt-3">
              <Field label="Water overlay opacity" hint={formatPercent(maskOpacity, 0)}>
                <input type="range" min={10} max={100} value={Math.round(maskOpacity * 100)} onChange={event => setMaskOpacity(Number(event.target.value) / 100)} className="sci-range" aria-label="Water extent overlay opacity" />
              </Field>
            </div>
            {engine.result && (
              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-[var(--line)] pt-3 text-[11px] text-[var(--muted)]">
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 bg-[#22d3ee]" /> New water</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 bg-[#1e40af]" /> Persistent</span>
              </div>
            )}
          </PanelSection>

          <PanelSection
            title="Observations"
            action={<span className="mono text-[11px] tracking-[0.1em] text-[var(--faint)] uppercase">Sentinel-2 L2A</span>}
          >
            <div className="grid grid-cols-2 gap-2">
              <Field label="From">
                <input type="date" value={start} max={end} onChange={event => setStart(event.target.value)} className={inputClass} />
              </Field>
              <Field label="To">
                <input type="date" value={end} min={start} onChange={event => setEnd(event.target.value)} className={inputClass} />
              </Field>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <Field label="Max cloud" hint={`${maxCloud}%`}>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={maxCloud}
                  onChange={event => setMaxCloud(Number(event.target.value))}
                  className="sci-range"
                  aria-label="Maximum scene cloud cover"
                />
              </Field>
              <button
                type="button"
                onClick={() => void runSearch()}
                disabled={!aoi || searchState === "loading"}
                className="mt-4 inline-flex min-h-11 shrink-0 items-center gap-1.5 bg-[var(--accent)] px-3 text-[12px] font-medium text-[var(--accent-ink)] transition-opacity hover:opacity-90 disabled:opacity-40"
              >
                {searchState === "loading" ? <Spinner /> : <Search className="h-3 w-3" />}
                Search
              </button>
            </div>
            <p className="mono mt-2 text-[11px] leading-relaxed text-[var(--faint)]">
              Metadata is searched first. Pixels are only fetched when you run the analysis.
            </p>

            <div className="mt-3">
              <ObservationPicker
                observations={observations}
                before={before}
                after={after}
                state={searchState}
                error={searchError}
                onSelect={selectObservation}
                onQuickSelect={quickSelect}
                onRetry={() => void runSearch()}
                searchRange={{ start, end }}
              />
            </div>
          </PanelSection>

          <PanelSection id="detection-settings" sectionRef={settingsSectionRef} title="Detection settings">
            <Field label="Index combination">
              <Segmented
                label="Water detection method"
                value={settings.method}
                onChange={method => setSettings(prev => ({ ...prev, method }))}
                options={[
                  { value: "combined", label: "NDWI ∧ MNDWI", title: "Both indices must exceed their thresholds" },
                  { value: "ndwi", label: "NDWI", title: "McFeeters (1996) green/NIR" },
                  { value: "mndwi", label: "MNDWI", title: "Xu (2006) green/SWIR" },
                ]}
              />
            </Field>

            <div className="mt-4">
              <Threshold
                label="NDWI threshold"
                value={settings.ndwiThreshold}
                onChange={value => setSettings(prev => ({ ...prev, ndwiThreshold: value }))}
              />
              <Threshold
                label="MNDWI threshold"
                value={settings.mndwiThreshold}
                onChange={value => setSettings(prev => ({ ...prev, mndwiThreshold: value }))}
              />
            </div>

            <div className="mt-4 border-t border-[var(--line)] pt-3">
              <Toggle
                checked={settings.denoise}
                onChange={denoise => setSettings(prev => ({ ...prev, denoise }))}
                label="3 × 3 majority filter"
                description="Reduces salt-and-pepper speckle; can smooth narrow channels."
              />
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <Field label="Grid resolution">
                <select
                  value={settings.pixelSize}
                  onChange={event => setSettings(prev => ({ ...prev, pixelSize: Number(event.target.value) }))}
                  className={inputClass}
                >
                  <option value={10}>10 m (upsampled)</option>
                  <option value={20}>20 m (native)</option>
                  <option value={60}>60 m</option>
                </select>
              </Field>
              <Field label="Max grid">
                <select
                  value={settings.maxGrid}
                  onChange={event => setSettings(prev => ({ ...prev, maxGrid: Number(event.target.value) }))}
                  className={inputClass}
                >
                  <option value={1000}>1000 px</option>
                  {!mobile && <option value={1400}>1400 px</option>}
                  {!mobile && <option value={2000}>2000 px</option>}
                </select>
              </Field>
            </div>
            {gridPreview && gridPreview.pixelSize > settings.pixelSize && (
              <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--warn)]">
                Effective resolution is {gridPreview.pixelSize} m to keep the grid under {settings.maxGrid} px.
              </p>
            )}

            <button
              type="button"
              onClick={() => setSettings(mobile ? { ...DEFAULT_SETTINGS, pixelSize: 60, maxGrid: 1000 } : DEFAULT_SETTINGS)}
              className="mono mt-4 inline-flex items-center gap-1.5 text-[11px] tracking-[0.12em] text-[var(--faint)] uppercase underline decoration-[var(--line-strong)] underline-offset-2 hover:text-[var(--text)]"
            >
              <RefreshCw className="h-2.5 w-2.5" /> Reset to defaults
            </button>
          </PanelSection>

          <PanelSection title="Map display">
            <div className="mb-3 grid grid-cols-2 gap-2">
              <Field label="Basemap">
                <select value={basemap} onChange={event => setBasemap(event.target.value as Basemap)} className={inputClass}>
                  <option value="dark">Dark streets</option>
                  <option value="street">Light streets</option>
                  <option value="terrain">Terrain</option>
                  <option value="satellite">NASA Blue Marble</option>
                </select>
              </Field>
              <Field label="Water layer">
                <select value={maskLayer} onChange={event => setMaskLayer(event.target.value as WaterLayer)} className={inputClass}>
                  <option value="all">All classes</option>
                  <option value="before">Before water</option>
                  <option value="after">After water</option>
                  <option value="new">New water</option>
                  <option value="persistent">Persistent water</option>
                  <option value="unknown">Insufficient</option>
                </select>
              </Field>
            </div>
            {basemap === "satellite" && <p className="mb-3 text-[11px] leading-relaxed text-[var(--faint)]">Blue Marble is a historical visual basemap. Analysis always uses the selected Sentinel-2 scenes.</p>}
            <Field label="Image mode">
              <Segmented
                label="Map image mode"
                value={mode}
                onChange={value => setMode(value)}
                options={[
                  { value: "before", label: "Before" },
                  { value: "after", label: "After" },
                  { value: "swipe", label: "Swipe" },
                ]}
              />
            </Field>
            <div className="mt-3 border-t border-[var(--line)] pt-2">
              <Toggle
                checked={inspect}
                onChange={value => {
                  setInspect(value);
                  if (!value) setInspectPoint(null);
                }}
                label="Pixel inspector"
                description="Click the map to read indices and reflectance."
              />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Field label="Imagery opacity" hint={formatPercent(imageryOpacity, 0)}>
                <input type="range" min={10} max={100} value={Math.round(imageryOpacity * 100)} onChange={event => setImageryOpacity(Number(event.target.value) / 100)} className="sci-range" aria-label="Satellite imagery opacity" />
              </Field>
              <Field label="Layer order">
                <select value={overlayAbove ? "overlay" : "imagery"} onChange={event => setOverlayAbove(event.target.value === "overlay")} className={inputClass}>
                  <option value="overlay">Water on top</option>
                  <option value="imagery">Imagery on top</option>
                </select>
              </Field>
            </div>
            {engine.result && mode === "swipe" && (
              <div className="mt-3">
                <Field label="Swipe position" hint={`${swipe}%`}>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={swipe}
                    onChange={event => setSwipe(Number(event.target.value))}
                    className="sci-range"
                    aria-label="Swipe position between before and after"
                  />
                </Field>
              </div>
            )}
          </PanelSection>

          <div className="workspace-run sticky bottom-0 z-10 border-t border-[var(--line)] bg-[var(--panel)]/97 p-4 backdrop-blur">
            {engine.error && (
              <div className="mb-3 border border-[var(--danger)]/40 bg-[var(--danger)]/[0.07] p-2.5">
                <p className="mono text-[11px] tracking-[0.12em] text-[var(--danger)] uppercase">{engine.error.code}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--text)]">{engine.error.message}</p>
                <button type="button" onClick={engine.reset} className="mono mt-2 text-[11px] tracking-[0.1em] text-[var(--muted)] uppercase underline underline-offset-2 hover:text-[var(--text)]">
                  Dismiss
                </button>
              </div>
            )}
            {runBlocked && engine.status !== "running" && !engine.error && (
              <p className="mb-2 text-[11px] leading-relaxed text-[var(--faint)]">{runBlocked}</p>
            )}
            {engine.status === "running" ? (
              <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="mono truncate text-[11px] tracking-[0.1em] text-[var(--accent)] uppercase">{engine.progress.stage || "Starting"}</span>
                    <span className="mono text-[11px] text-[var(--faint)] tabular-nums">{Math.round(engine.progress.fraction * 100)}%</span>
                  </div>
                  <div className="mt-1.5 h-0.5 w-full bg-[var(--line-strong)]">
                    <div className="h-full bg-[var(--accent)] transition-[width] duration-500" style={{ width: `${Math.max(2, engine.progress.fraction * 100)}%` }} />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={engine.cancel}
                  className="mono h-9 shrink-0 border border-[var(--line-strong)] px-2.5 text-[11px] tracking-[0.1em] text-[var(--muted)] uppercase hover:text-[var(--danger)]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={run}
                disabled={!canRun}
                className="flex min-h-11 w-full items-center justify-center gap-2 bg-[var(--accent)] text-[13px] font-medium text-[var(--accent-ink)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:bg-[var(--panel-3)] disabled:text-[var(--faint)]"
              >
                <Play className="h-3.5 w-3.5" /> Run flood analysis
              </button>
            )}
          </div>
        </aside>

        {/* ── Map ──────────────────────────────────────────────────── */}
        <main id="workspace-map" className="workspace-map relative order-1 h-[calc(100svh-3.5rem)] min-h-0 flex-1 bg-[#070a0e] lg:order-2 lg:h-auto">
          <Suspense fallback={<div className="mono flex h-full items-center justify-center text-[11px] tracking-[0.12em] text-[var(--muted)] uppercase">Loading map</div>}><MapView
            theme={theme}
            basemap={basemap}
            onBasemapChange={setBasemap}
            aoi={aoi}
            onAoiChange={geometry => {
              searchSequence.current++;
              exposureSequence.current++;
              setAoi(geometry);
              setAoiName("Custom area");
              setLoadedCase(null);
              setSearchState("idle");
              setObservations([]);
              setBefore(null);
              setAfter(null);
              setExposure(null);
              engine.reset();
            }}
            analysis={engine.result}
            before={before}
            after={after}
            mode={mode}
            swipe={swipe}
            onSwipeChange={setSwipe}
            imageryVisible={imageryVisible}
            maskVisible={maskVisible}
            maskOpacity={maskOpacity}
            maskLayer={maskLayer}
            imageryOpacity={imageryOpacity}
            overlayAbove={overlayAbove}
            exposure={exposure}
            inspect={inspect}
            onInspectChange={setInspect}
            onInspect={point => {
              if (!point) return;
              setInspectPoint({ lon: point.lon, lat: point.lat });
            }}
            onMapReady={setMap}
            flyTo={flyTo}
            drawMode={drawMode}
            onDrawModeChange={setDrawMode}
            onDrawError={setDrawError}
          /></Suspense>

          <button type="button" onClick={() => setControlsOpen(true)} aria-controls="analysis-controls" aria-expanded={controlsOpen} className="mono absolute bottom-4 left-1/2 z-30 flex h-11 -translate-x-1/2 items-center border border-[var(--accent)] bg-[var(--panel)] px-5 text-[11px] tracking-[0.12em] text-[var(--text)] uppercase shadow-lg lg:hidden">Analysis controls</button>

          {observations.length > 0 && (
            <div aria-label="Observation timeline" className="workspace-timeline absolute right-3 bottom-3 left-3 z-20 hidden h-16 items-center gap-2 overflow-x-auto border border-[var(--line)] bg-[var(--panel)]/95 px-3 backdrop-blur lg:flex">
              <span className="shrink-0 pr-2 text-[12px] font-medium text-[var(--muted)]">Acquisitions</span>
              {engine.result && (
                <div className="workspace-mode-switch flex shrink-0 items-center border border-[var(--line-strong)]" role="group" aria-label="Map image mode">
                  {(["before", "after", "swipe"] as MapMode[]).map(option => (
                    <button key={option} type="button" onClick={() => setMode(option)} aria-pressed={mode === option} className={cn("px-2 py-1 text-[11px] capitalize", mode === option ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "text-[var(--muted)] hover:text-[var(--text)]")}>{option === "swipe" ? "Compare" : option}</button>
                  ))}
                </div>
              )}
              {observations.map(item => (
                <div key={item.id} className="flex shrink-0 items-center gap-1 border-l border-[var(--line)] pl-2">
                  <span className="mono mr-1 text-[11px] text-[var(--muted)]">{formatDate(item.datetime)} · {item.cloud.toFixed(0)}% cloud</span>
                  <button type="button" onClick={() => selectObservation(item, "before")} aria-pressed={before?.id === item.id} aria-label={`Use ${formatDate(item.datetime)} as before acquisition`} className={cn("mono px-2 py-1 text-[11px]", before?.id === item.id ? "bg-[var(--accent)] text-[var(--accent-ink)]" : "border border-[var(--line)] text-[var(--muted)]")}>B</button>
                  <button type="button" onClick={() => selectObservation(item, "after")} aria-pressed={after?.id === item.id} aria-label={`Use ${formatDate(item.datetime)} as after acquisition`} className={cn("mono px-2 py-1 text-[11px]", after?.id === item.id ? "bg-[var(--accent)] text-[var(--accent-ink)]" : "border border-[var(--line)] text-[var(--muted)]")}>A</button>
                </div>
              ))}
            </div>
          )}

          {engine.status === "running" && (
            <div className="absolute top-3 left-1/2 z-20 w-[min(360px,calc(100%-8rem))] -translate-x-1/2 border border-[var(--line-strong)] bg-[var(--panel)]/95 px-3 py-2.5 shadow-[0_14px_40px_rgba(0,0,0,0.4)] backdrop-blur">
              <div className="flex items-center justify-between gap-3">
                <span className="mono text-[11px] tracking-[0.12em] text-[var(--accent)] uppercase">{engine.progress.stage || "Starting"}</span>
                <span className="mono text-[11px] text-[var(--faint)]">{Math.round(engine.progress.fraction * 100)}%</span>
              </div>
              <p className="mt-1 truncate text-[11px] text-[var(--muted)]">{engine.progress.detail || "Fetching satellite bands"}</p>
              <div className="mt-1.5 h-0.5 w-full bg-[var(--line-strong)]">
                <div className="h-full bg-[var(--accent)] transition-[width] duration-500" style={{ width: `${Math.max(2, engine.progress.fraction * 100)}%` }} />
              </div>
            </div>
          )}

          {engine.error && engine.status !== "running" && (
            <div className="absolute top-3 left-1/2 z-20 w-[min(400px,calc(100%-2rem))] -translate-x-1/2 border border-[var(--danger)]/45 bg-[var(--panel)]/97 p-3 shadow-[0_14px_40px_rgba(0,0,0,0.4)] backdrop-blur">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--danger)]" />
                  <div>
                    <p className="mono text-[11px] tracking-[0.12em] text-[var(--danger)] uppercase">{engine.error.code}</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--text)]">{engine.error.message}</p>
                  </div>
                </div>
                <button type="button" onClick={engine.reset} aria-label="Dismiss analysis error" className="text-[var(--faint)] hover:text-[var(--text)]">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              {engine.error.code !== "ABORTED" && (
                <button
                  type="button"
                  onClick={run}
                  disabled={!canRun}
                  className="mono mt-2.5 border border-[var(--line-strong)] px-2.5 py-1.5 text-[11px] tracking-[0.12em] text-[var(--muted)] uppercase hover:text-[var(--text)]"
                >
                  Retry analysis
                </button>
              )}
            </div>
          )}

          {engine.result && inspectPoint && inspect && (
            <PixelInspector result={engine.result} point={inspectPoint} onClose={() => { setInspectPoint(null); setInspect(false); }} />
          )}
        </main>

        {/* ── Results ──────────────────────────────────────────────── */}
        <aside className={cn("workspace-results order-3 hidden w-[320px] shrink-0 overflow-hidden border-l border-[var(--line)] bg-[var(--panel)] xl:block", rightCollapsed && "xl:hidden")}>
          {engine.result && before && after && aoi ? (
            <ResultsPanel
              result={engine.result}
              before={before}
              after={after}
              settings={settings}
              aoi={aoi}
              aoiName={aoiName}
              map={map}
              basemap={basemap}
              onSave={persist}
              exposure={exposure}
              exposureState={exposureState}
              exposureError={exposureError}
              onAssessExposure={() => void assess()}
            />
          ) : (
            <EmptyResults />
          )}
        </aside>
      </div>

      {/* Results drawer for narrow screens */}
      {resultsOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-end sm:items-stretch xl:hidden">
          <button type="button" className="absolute inset-0 bg-black/55 backdrop-blur-sm" aria-label="Close results" onClick={() => setResultsOpen(false)} />
          <div className="relative flex h-[85svh] w-full flex-col overflow-hidden rounded-t-lg border border-[var(--line-strong)] bg-[var(--panel)] shadow-[-20px_0_60px_rgba(0,0,0,0.5)] sm:h-full sm:max-w-[420px] sm:rounded-none">
            {engine.result && before && after && aoi ? (
              <ResultsPanel
                result={engine.result}
                before={before}
                after={after}
                settings={settings}
                aoi={aoi}
                aoiName={aoiName}
                map={map}
                basemap={basemap}
                onSave={persist}
                onClose={() => setResultsOpen(false)}
                exposure={exposure}
                exposureState={exposureState}
                exposureError={exposureError}
                onAssessExposure={() => void assess()}
              />
            ) : (
              <div className="p-4">
                <EmptyResults onClose={() => setResultsOpen(false)} />
              </div>
            )}
          </div>
        </div>
      )}

      {savedOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <button type="button" className="absolute inset-0 bg-black/60 backdrop-blur-sm" aria-label="Close saved analyses" onClick={() => setSavedOpen(false)} />
          <div className="relative max-h-[80svh] w-full max-w-[520px] overflow-hidden border border-[var(--line-strong)] bg-[var(--panel)] shadow-[0_30px_80px_rgba(0,0,0,0.5)]">
            <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
              <div>
                <p className="mono text-[11px] tracking-[0.16em] text-[var(--accent)] uppercase">Saved analyses</p>
                <p className="mt-0.5 text-[11px] text-[var(--faint)]">Stored in this browser only. Configurations, not result rasters.</p>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={resetWorkspace} className="mono text-[11px] tracking-[0.1em] text-[var(--faint)] uppercase hover:text-[var(--text)]">Reset</button>
                <button type="button" onClick={() => setSavedOpen(false)} aria-label="Close saved analyses" className="text-[var(--faint)] hover:text-[var(--text)]"><X className="h-4 w-4" /></button>
              </div>
            </div>
            <div className="max-h-[65svh] overflow-y-auto scroll-thin">
              {saved.length === 0 && <p className="px-4 py-8 text-center text-[11px] text-[var(--muted)]">No saved analyses yet. Run an analysis and choose “Save config”.</p>}
              {saved.map(item => (
                <div key={item.id} className="flex items-start gap-3 border-b border-[var(--line)] px-4 py-3 last:border-b-0">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11.5px] text-[var(--text)]">{item.name}</p>
                    <p className="mono mt-1 text-[11px] tracking-[0.06em] text-[var(--faint)]">
                      {formatDate(item.beforeDate)} → {formatDate(item.afterDate)}
                    </p>
                    {item.summary && (
                      <p className="mt-1 text-[11px] text-[var(--muted)]">
                        {formatArea(item.summary.newWaterKm2)} new water · {formatPercent(item.summary.validCoverage)} valid · {item.summary.reliability}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button type="button" onClick={() => openSaved(item)} className="mono border border-[var(--line-strong)] px-2 py-1 text-[11px] tracking-[0.1em] text-[var(--muted)] uppercase hover:text-[var(--text)]">Open</button>
                    <button type="button" onClick={() => removeSaved(item.id)} aria-label={`Delete ${item.name}`} className="p-1 text-[var(--faint)] hover:text-[var(--danger)]"><Trash2 className="h-3 w-3" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Threshold({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <div className="mb-3 last:mb-0">
      <div className="mono mb-1 flex items-baseline justify-between text-[11px] tracking-[0.1em] text-[var(--faint)] uppercase">
        <span>{label}</span>
        <span className="text-[var(--text)] tabular-nums">{value > 0 ? "+" : ""}{value.toFixed(2)}</span>
      </div>
      <input
        type="range"
        min={-0.5}
        max={0.5}
        step={0.01}
        value={value}
        onChange={event => onChange(clamp(Number(event.target.value), -0.5, 0.5))}
        className="sci-range"
        aria-label={label}
      />
      <div className="mono flex justify-between text-[11px] text-[var(--faint)] uppercase"><span>−0.50</span><span>0</span><span>+0.50</span></div>
    </div>
  );
}

function DrawButton({ icon, label, active, onClick }: { icon: React.ReactNode; label: string; active?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "mono flex h-9 items-center justify-center gap-1.5 border text-[11px] tracking-[0.08em] uppercase transition-colors",
        active ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]" : "border-[var(--line-strong)] text-[var(--muted)] hover:text-[var(--text)]",
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function EmptyResults({ onClose }: { onClose?: () => void }) {
  const sample = studies[0];
  return (
    <div className="flex h-full flex-col">
      {onClose && (
        <div className="flex justify-end border-b border-[var(--line)] px-4 py-3">
          <button type="button" onClick={onClose} aria-label="Close results" className="text-[var(--faint)] hover:text-[var(--text)]"><X className="h-4 w-4" /></button>
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 scroll-thin">
        <p className="text-[12px] font-medium text-[var(--accent)]">Ready for analysis</p>
        <h2 className="mt-2 text-[20px] font-semibold leading-tight text-[var(--text)]">Start with a place.</h2>
        <p className="mt-2 text-[13px] leading-relaxed text-[var(--muted)]">Draw an area, choose two Sentinel-2 acquisitions, and run the analysis. Or begin with a recorded flood window.</p>
        <div className="mt-6 border-t border-[var(--line)] pt-5">
          <p className="mb-3 text-[12px] font-semibold text-[var(--text)]">From the case archive</p>
          <img className="workspace-sample-image" src={sample.images.overlay} alt="Sentinel-2 flood analysis preview from Sindh, Pakistan" loading="lazy" decoding="async" />
          <p className="mt-3 text-[14px] font-medium text-[var(--text)]">{sample.shortTitle}</p>
          <p className="mt-1 text-[12px] text-[var(--muted)]">{sample.location} · {sample.eventDate}</p>
          <Link to={`/app?case=${sample.slug}`} className="mt-4 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-[5px] bg-[var(--accent)] px-3 text-[13px] font-medium text-[var(--accent-ink)] hover:opacity-90">Open this case <ArrowUpRight className="h-4 w-4" /></Link>
          <p className="mt-3 text-[11px] leading-relaxed text-[var(--faint)]">The preview is cached. Opening the case fetches its named scenes and recomputes the result.</p>
        </div>
        <p className="mt-6 border-t border-[var(--line)] pt-4 text-[11px] leading-relaxed text-[var(--faint)]">Experimental surface-water estimates. Follow official guidance during emergencies.</p>
      </div>
    </div>
  );
}
