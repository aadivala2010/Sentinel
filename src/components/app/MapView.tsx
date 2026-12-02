import { useEffect, useMemo, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import type { ImageSource, MapMouseEvent } from "maplibre-gl";
import mapWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import type { FeatureCollection, Geometry } from "geojson";
import { Crosshair, Eraser, Hexagon, Loader2, Maximize2, Scan, Square } from "lucide-react";
import { maskBounds } from "@/lib/geo";
import { maskForLayer, maskToDataUrl, type WaterLayer } from "@/lib/export";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { AnalysisResult, Bbox, StacItem } from "@/lib/types";
import type { PolygonGeometry } from "@/lib/geo";
import type { ExposureResult } from "@/lib/infrastructure";

// MapLibre v6 needs an explicit bundled worker URL when used through Vite.
maplibregl.setWorkerUrl(mapWorkerUrl);

export type Basemap = "dark" | "street" | "terrain" | "satellite";
export type DrawMode = "none" | "rect" | "polygon";
export type MapMode = "before" | "after" | "swipe";

interface MapViewProps {
  theme: "dark" | "light";
  basemap: Basemap;
  onBasemapChange: (basemap: Basemap) => void;
  aoi: PolygonGeometry | null;
  onAoiChange: (geometry: PolygonGeometry | null) => void;
  analysis: AnalysisResult | null;
  before: StacItem | null;
  after: StacItem | null;
  mode: MapMode;
  swipe: number;
  onSwipeChange: (value: number) => void;
  imageryVisible: boolean;
  maskVisible: boolean;
  maskOpacity: number;
  maskLayer: WaterLayer;
  imageryOpacity: number;
  overlayAbove: boolean;
  exposure: ExposureResult | null;
  inspect: boolean;
  onInspectChange: (value: boolean) => void;
  onInspect: (point: { lon: number; lat: number; x: number; y: number } | null) => void;
  onMapReady: (map: maplibregl.Map | null) => void;
  flyTo: { bbox: Bbox; nonce: number } | null;
  drawMode: DrawMode;
  onDrawModeChange: (mode: DrawMode) => void;
  onDrawError: (message: string | null) => void;
}

const STYLE_URLS: Record<Basemap, string | maplibregl.StyleSpecification> = {
  dark: "https://tiles.openfreemap.org/styles/dark",
  street: "https://tiles.openfreemap.org/styles/liberty",
  terrain: {
    version: 8,
    sources: {
      topo: {
        type: "raster",
        tiles: ["https://a.tile.opentopomap.org/{z}/{x}/{y}.png"],
        tileSize: 256,
        attribution: "© OpenStreetMap contributors, SRTM · © OpenTopoMap (CC-BY-SA)",
        maxzoom: 17,
      },
    },
    layers: [
      { id: "background", type: "background", paint: { "background-color": "#0b0f14" } },
      { id: "topo", type: "raster", source: "topo", paint: { "raster-opacity": 0.82, "raster-saturation": -0.35 } },
    ],
  },
  satellite: {
    version: 8,
    sources: {
      nasa: {
        type: "raster",
        tiles: ["https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_NextGeneration/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg"],
        tileSize: 256,
        maxzoom: 8,
        attribution: "NASA EOSDIS GIBS · Blue Marble Next Generation (historical composite)",
      },
    },
    layers: [
      { id: "background", type: "background", paint: { "background-color": "#0b0f14" } },
      { id: "nasa", type: "raster", source: "nasa", paint: { "raster-opacity": 1 } },
    ],
  },
};

function rgbaDataUrl(rgba: Uint8ClampedArray, width: number, height: number): string {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  context.putImageData(new ImageData(new Uint8ClampedArray(rgba), width, height), 0, 0);
  return canvas.toDataURL("image/jpeg", 0.9);
}

function compositeDataUrl(
  before: Uint8ClampedArray,
  after: Uint8ClampedArray,
  mask: Uint8Array,
  width: number,
  height: number,
  split: number,
  includeMask: boolean,
  maskAlpha: number,
): string {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  context.putImageData(new ImageData(new Uint8ClampedArray(before), width, height), 0, 0);
  const afterCanvas = document.createElement("canvas");
  afterCanvas.width = width;
  afterCanvas.height = height;
  const afterContext = afterCanvas.getContext("2d")!;
  const image = new ImageData(new Uint8ClampedArray(after), width, height);
  if (includeMask) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        const cls = mask[i];
        let color: [number, number, number, number] | null = null;
        if (cls === 1) color = [34, 211, 238, 235];
        else if (cls === 2) color = [30, 64, 175, 235];
        else if (cls === 3 && (x + y) % 8 < 2) color = [148, 163, 184, Math.round(70 * maskAlpha)];
        if (!color) continue;
        const a = (color[3] / 255) * maskAlpha;
        image.data[i * 4] = Math.round(color[0] * a + image.data[i * 4] * (1 - a));
        image.data[i * 4 + 1] = Math.round(color[1] * a + image.data[i * 4 + 1] * (1 - a));
        image.data[i * 4 + 2] = Math.round(color[2] * a + image.data[i * 4 + 2] * (1 - a));
      }
    }
  }
  afterContext.putImageData(image, 0, 0);
  const splitX = Math.round((split / 100) * width);
  context.drawImage(afterCanvas, splitX, 0, width - splitX, height, splitX, 0, width - splitX, height);
  context.fillStyle = "rgba(245,245,247,0.85)";
  context.fillRect(splitX, 0, Math.max(1, Math.round(width / 900)), height);
  return canvas.toDataURL("image/jpeg", 0.88);
}

function polygonFromBounds(bounds: maplibregl.LngLatBounds): PolygonGeometry {
  const west = bounds.getWest(), south = bounds.getSouth(), east = bounds.getEast(), north = bounds.getNorth();
  return { type: "Polygon", coordinates: [[[west, south], [east, south], [east, north], [west, north], [west, south]]] };
}

function featureCollection(geometry: PolygonGeometry | null): FeatureCollection {
  return {
    type: "FeatureCollection",
    features: geometry ? [{ type: "Feature", properties: {}, geometry: geometry as unknown as Geometry }] : [],
  };
}

export function MapView({
  theme, basemap, onBasemapChange, aoi, onAoiChange, analysis, before, after,
  mode, swipe, onSwipeChange, imageryVisible, maskVisible, maskOpacity, maskLayer, imageryOpacity, overlayAbove, exposure, inspect, onInspectChange,
  onInspect, onMapReady, flyTo, drawMode, onDrawModeChange, onDrawError,
}: MapViewProps) {
  const container = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const [coords, setCoords] = useState<{ lon: number; lat: number } | null>(null);
  const [polyCount, setPolyCount] = useState(0);
  const [styleFailed, setStyleFailed] = useState(false);
  const latest = useRef({ onAoiChange, drawMode, analysis, inspect, onInspect, mode, maskVisible, imageryVisible, maskOpacity, swipe });
  latest.current = { onAoiChange, drawMode, analysis, inspect, onInspect, mode, maskVisible, imageryVisible, maskOpacity, swipe };
  const currentBasemap = useRef<Basemap>(basemap);
  const drawPoints = useRef<[number, number][]>([]);
  const rectStart = useRef<[number, number] | null>(null);
  const dragging = useRef(false);

  const beforeUrl = useMemo(() => analysis ? rgbaDataUrl(analysis.beforeRgb, analysis.width, analysis.height) : null, [analysis]);
  const afterUrl = useMemo(() => analysis ? rgbaDataUrl(analysis.afterRgb, analysis.width, analysis.height) : null, [analysis]);
  const selectedMask = useMemo(() => analysis ? maskForLayer(analysis, maskLayer) : null, [analysis, maskLayer]);
  const maskUrl = useMemo(() => analysis ? maskToDataUrl(analysis, { alpha: 225, layer: maskLayer }) : null, [analysis, maskLayer]);
  const compositeUrl = useMemo(
    () => analysis && mode === "swipe"
      ? compositeDataUrl(analysis.beforeRgb, analysis.afterRgb, selectedMask!, analysis.width, analysis.height, swipe, maskVisible, maskOpacity)
      : null,
    [analysis, selectedMask, mode, swipe, maskVisible, maskOpacity],
  );

  useEffect(() => {
    if (!container.current) return;
    const map = new maplibregl.Map({
      container: container.current,
      style: STYLE_URLS[basemap],
      center: [18, 20],
      zoom: 2.3,
      minZoom: 2,
      maxZoom: 17,
      attributionControl: false,
      canvasContextAttributes: { preserveDrawingBuffer: true },
      renderWorldCopies: true,
    });
    mapRef.current = map;
    const resizeObserver = new ResizeObserver(() => map.resize());
    resizeObserver.observe(container.current);
    map.addControl(new maplibregl.NavigationControl({ showCompass: true, visualizePitch: false }), "top-right");
    map.addControl(new maplibregl.ScaleControl({ unit: "metric", maxWidth: 110 }), "bottom-right");
    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");

    map.on("load", () => {
      setReady(true);
      setLoadError(false);
      onMapReady(map);
    });
    map.on("style.load", () => {
      setEpoch(value => value + 1);
      setStyleFailed(false);
    });
    map.on("error", event => {
      const message = String((event as unknown as { error?: { message?: string } }).error?.message ?? "");
      if (/worker failed to load/i.test(message)) setLoadError(true);
      if (/style|sprite|glyphs/i.test(message)) setStyleFailed(true);
    });
    map.on("mousemove", event => setCoords({ lon: event.lngLat.lng, lat: event.lngLat.lat }));
    map.getContainer().addEventListener("mouseleave", () => setCoords(null));

    return () => {
      resizeObserver.disconnect();
      onMapReady(null);
      map.remove();
      mapRef.current = null;
      setReady(false);
    };
    // The map is created once; basemap changes are applied below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const resize = () => mapRef.current?.resize();
    document.addEventListener("fullscreenchange", resize);
    return () => document.removeEventListener("fullscreenchange", resize);
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || currentBasemap.current === basemap) return;
    currentBasemap.current = basemap;
    map.setStyle(STYLE_URLS[basemap]);
  }, [basemap]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!flyTo) return;
    map.fitBounds([[flyTo.bbox[0], flyTo.bbox[1]], [flyTo.bbox[2], flyTo.bbox[3]]], { padding: 70, duration: 1400, maxZoom: 13 });
  }, [flyTo]);

  // Install data sources and layers after style load / analysis change.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !map.isStyleLoaded()) return;

    const ids = ["sentinel-before", "sentinel-after", "sentinel-swipe", "sentinel-mask"];
    const layerIds = ids.map(id => `${id}-layer`).concat(["sentinel-aoi-fill", "sentinel-aoi-line", "sentinel-aoi-points", "sentinel-draft-fill", "sentinel-draft-line", "sentinel-draft-points"]);
    for (const layer of layerIds) if (map.getLayer(layer)) map.removeLayer(layer);
    for (const source of [...ids, "sentinel-aoi", "sentinel-draft"]) if (map.getSource(source)) map.removeSource(source);

    if (analysis && beforeUrl && afterUrl && maskUrl) {
      const coordinates = maskBounds(analysis.grid);
      const addImage = (id: string, url: string) => {
        map.addSource(id, { type: "image", url, coordinates });
        map.addLayer({ id: `${id}-layer`, type: "raster", source: id, paint: { "raster-opacity": 1, "raster-fade-duration": 0 } });
      };
      addImage("sentinel-before", beforeUrl);
      addImage("sentinel-after", afterUrl);
      addImage("sentinel-mask", maskUrl);
    }

    map.addSource("sentinel-aoi", { type: "geojson", data: featureCollection(aoi) });
    map.addLayer({ id: "sentinel-aoi-fill", type: "fill", source: "sentinel-aoi", paint: { "fill-color": "#64c8e7", "fill-opacity": 0.055 } });
    map.addLayer({ id: "sentinel-aoi-line", type: "line", source: "sentinel-aoi", paint: { "line-color": "#8fdcef", "line-width": 1.4, "line-dasharray": [4, 3] } });
    map.addLayer({
      id: "sentinel-aoi-points", type: "circle", source: "sentinel-aoi",
      filter: ["==", ["geometry-type"], "Polygon"],
      paint: { "circle-radius": 2.2, "circle-color": "#f5f5f7", "circle-stroke-color": "#64c8e7", "circle-stroke-width": 1 },
    });

    map.addSource("sentinel-draft", { type: "geojson", data: featureCollection(null) });
    map.addLayer({ id: "sentinel-draft-fill", type: "fill", source: "sentinel-draft", paint: { "fill-color": "#64c8e7", "fill-opacity": 0.12 } });
    map.addLayer({ id: "sentinel-draft-line", type: "line", source: "sentinel-draft", paint: { "line-color": "#64c8e7", "line-width": 1.6 } });
    if (map.getLayer("sentinel-exposure-points")) map.moveLayer("sentinel-exposure-points");

  }, [ready, analysis, beforeUrl, afterUrl, maskUrl, aoi, epoch]);

  // Create or update the swipe composite independently of the other rasters.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !analysis || !map.isStyleLoaded()) return;
    if (!compositeUrl) {
      if (map.getLayer("sentinel-swipe-layer")) map.removeLayer("sentinel-swipe-layer");
      if (map.getSource("sentinel-swipe")) map.removeSource("sentinel-swipe");
      return;
    }
    const coordinates = maskBounds(analysis.grid);
    const source = map.getSource("sentinel-swipe") as ImageSource | undefined;
    if (source) {
      try {
        source.updateImage({ url: compositeUrl });
      } catch {
        // Style reload may have removed the source between renders.
      }
    } else {
      map.addSource("sentinel-swipe", { type: "image", url: compositeUrl, coordinates });
      map.addLayer({ id: "sentinel-swipe-layer", type: "raster", source: "sentinel-swipe", paint: { "raster-opacity": 1, "raster-fade-duration": 0 } }, "sentinel-aoi-fill");
    }
  }, [compositeUrl, analysis, ready, epoch]);

  // Layer visibility and opacity without rebuilding sources.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    const setVisible = (id: string, visible: boolean) => {
      if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", visible ? "visible" : "none");
    };
    setVisible("sentinel-before-layer", Boolean(analysis) && imageryVisible && mode === "before");
    setVisible("sentinel-after-layer", Boolean(analysis) && imageryVisible && mode === "after");
    setVisible("sentinel-swipe-layer", Boolean(analysis) && imageryVisible && mode === "swipe");
    setVisible("sentinel-mask-layer", Boolean(analysis) && maskVisible && mode !== "swipe");
    if (map.getLayer("sentinel-mask-layer")) map.setPaintProperty("sentinel-mask-layer", "raster-opacity", maskOpacity);
    for (const id of ["sentinel-before-layer", "sentinel-after-layer", "sentinel-swipe-layer"]) {
      if (map.getLayer(id)) map.setPaintProperty(id, "raster-opacity", imageryOpacity);
    }
    if (map.getLayer("sentinel-mask-layer") && map.getLayer("sentinel-before-layer")) {
      if (overlayAbove) map.moveLayer("sentinel-mask-layer", "sentinel-aoi-fill");
      else map.moveLayer("sentinel-mask-layer", "sentinel-before-layer");
    }
  }, [analysis, mode, imageryVisible, maskVisible, maskOpacity, imageryOpacity, overlayAbove, epoch, compositeUrl, maskUrl]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !map.isStyleLoaded()) return;
    const data: FeatureCollection = {
      type: "FeatureCollection",
      features: (exposure?.points ?? []).map(point => ({
        type: "Feature" as const,
        properties: { kind: point.kind },
        geometry: { type: "Point" as const, coordinates: [point.lon, point.lat] },
      })),
    };
    const source = map.getSource("sentinel-exposure") as maplibregl.GeoJSONSource | undefined;
    if (source) source.setData(data);
    else {
      map.addSource("sentinel-exposure", { type: "geojson", data });
      map.addLayer({ id: "sentinel-exposure-points", type: "circle", source: "sentinel-exposure", paint: {
        "circle-radius": ["match", ["get", "kind"], "hospital", 7, "school", 7, 5],
        "circle-color": "#fb923c",
        "circle-stroke-color": "#050608",
        "circle-stroke-width": 1.5,
      } });
    }
  }, [exposure, ready, epoch]);

  // Drawing + inspection interactions.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const canvas = map.getCanvasContainer();
    setPolyCount(0);
    drawPoints.current = [];
    setRectSource(map, null);

    if (drawMode === "none") {
      map.dragPan.enable();
      map.doubleClickZoom.enable();
      canvas.style.cursor = inspect ? "crosshair" : "";
      return;
    }

    map.dragPan.disable();
    map.doubleClickZoom.disable();
    canvas.style.cursor = "crosshair";
    onDrawError(null);

    const toLngLat = (event: PointerEvent): [number, number] => {
      const rect = canvas.getBoundingClientRect();
      const point = map.unproject([event.clientX - rect.left, event.clientY - rect.top]);
      return [point.lng, point.lat];
    };

    let downPoint: [number, number] | null = null;

    const onPointerDown = (event: PointerEvent) => {
      if (latest.current.drawMode !== "rect" || event.button !== 0) return;
      downPoint = toLngLat(event);
      rectStart.current = downPoint;
      dragging.current = false;
      canvas.setPointerCapture(event.pointerId);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (latest.current.drawMode !== "rect" || !rectStart.current) return;
      const current = toLngLat(event);
      const [w, s] = rectStart.current;
      if (Math.abs(current[0] - w) < 1e-7 && Math.abs(current[1] - s) < 1e-7) return;
      dragging.current = true;
      const west = Math.min(w, current[0]), east = Math.max(w, current[0]);
      const south = Math.min(s, current[1]), north = Math.max(s, current[1]);
      setRectSource(map, { type: "Polygon", coordinates: [[[west, south], [east, south], [east, north], [west, north], [west, south]]] });
    };
    const onPointerUp = (event: PointerEvent) => {
      if (latest.current.drawMode !== "rect" || !rectStart.current) return;
      const current = toLngLat(event);
      const [w, s] = rectStart.current;
      const west = Math.min(w, current[0]), east = Math.max(w, current[0]);
      const south = Math.min(s, current[1]), north = Math.max(s, current[1]);
      rectStart.current = null;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
      if (!dragging.current || east - west < 1e-5 || north - south < 1e-5) {
        onDrawError("Drag a rectangle at least a few hundred metres across.");
        return;
      }
      onAoiChange({ type: "Polygon", coordinates: [[[west, south], [east, south], [east, north], [west, north], [west, south]]] });
      setRectSource(map, null);
      onDrawModeChange("none");
    };

    const onClick = (event: MapMouseEvent) => {
      if (latest.current.drawMode !== "polygon") return;
      const point: [number, number] = [event.lngLat.lng, event.lngLat.lat];
      const points = drawPoints.current;
      if (points.length >= 3) {
        const first = map.project(points[0]);
        if (Math.hypot(first.x - event.point.x, first.y - event.point.y) < 12) {
          finishPolygon();
          return;
        }
      }
      const last = points[points.length - 1];
      if (last && Math.hypot(map.project(last).x - event.point.x, map.project(last).y - event.point.y) < 5) return;
      points.push(point);
      setPolyCount(points.length);
      setDraft(map, points, false);
    };

    const finishPolygon = () => {
      if (drawPoints.current.length < 3) {
        onDrawError("Place at least three points to define a polygon.");
        return;
      }
      const ring = [...drawPoints.current, drawPoints.current[0]];
      onAoiChange({ type: "Polygon", coordinates: [ring] });
      drawPoints.current = [];
      setPolyCount(0);
      setRectSource(map, null);
      onDrawModeChange("none");
    };

    const onDoubleClick = () => {
      if (latest.current.drawMode === "polygon") finishPolygon();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        drawPoints.current = [];
        setPolyCount(0);
        setRectSource(map, null);
        onDrawModeChange("none");
      }
      if (event.key === "Enter" && latest.current.drawMode === "polygon") finishPolygon();
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    map.on("click", onClick);
    map.on("dblclick", onDoubleClick);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      map.off("click", onClick);
      map.off("dblclick", onDoubleClick);
      window.removeEventListener("keydown", onKeyDown);
      map.dragPan.enable();
      map.doubleClickZoom.enable();
      canvas.style.cursor = "";
    };
  }, [drawMode, ready, onAoiChange, onDrawModeChange, onDrawError, inspect]);

  // Inspect clicks
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !inspect || drawMode !== "none") return;
    const onClick = (event: MapMouseEvent) => {
      if (!latest.current.analysis) return;
      onInspect({ lon: event.lngLat.lng, lat: event.lngLat.lat, x: event.point.x, y: event.point.y });
    };
    map.on("click", onClick);
    map.getCanvasContainer().style.cursor = "crosshair";
    return () => {
      map.off("click", onClick);
      map.getCanvasContainer().style.cursor = "";
    };
  }, [inspect, ready, drawMode, onInspect]);

  // Fit to a case study AOI when it is current and analysis is absent.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !aoi || analysis) return;
    const coords: number[][] = [];
    const visit = (value: unknown) => {
      if (Array.isArray(value) && typeof value[0] === "number") coords.push(value as number[]);
      else if (Array.isArray(value)) value.forEach(visit);
    };
    visit(aoi.coordinates);
    if (!coords.length) return;
    const xs = coords.map(c => c[0]);
    const ys = coords.map(c => c[1]);
    map.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { padding: 80, duration: 1200, maxZoom: 13 });
    // Only when a new AOI arrives without results.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aoi, ready]);

  return (
    <div ref={root} className="absolute inset-0 overflow-hidden bg-[#070a0e]" data-map-theme={theme}>
      <div ref={container} className="h-full w-full" aria-label="Interactive satellite analysis map" />

      {/* Drawing tools */}
      <div className="absolute top-3 left-3 z-20 flex flex-col gap-1 border border-[var(--line)] bg-[var(--panel)]/95 p-1 shadow-[0_10px_30px_rgba(0,0,0,0.25)] backdrop-blur">
        <MapTool label="Draw rectangle" active={drawMode === "rect"} onClick={() => onDrawModeChange(drawMode === "rect" ? "none" : "rect")}>
          <Square className="h-3.5 w-3.5" />
        </MapTool>
        <MapTool label="Draw polygon" active={drawMode === "polygon"} onClick={() => onDrawModeChange(drawMode === "polygon" ? "none" : "polygon")}>
          <Hexagon className="h-3.5 w-3.5" />
        </MapTool>
        <MapTool label="Use current viewport as area" onClick={() => {
          const map = mapRef.current;
          if (!map) return;
          const bounds = map.getBounds();
          if ((bounds.getEast() - bounds.getWest()) > 0.35 || (bounds.getNorth() - bounds.getSouth()) > 0.35) {
            onDrawError("That viewport is too large. Zoom in or draw a smaller area.");
            return;
          }
          onAoiChange(polygonFromBounds(bounds));
        }}>
          <Scan className="h-3.5 w-3.5" />
        </MapTool>
        <MapTool label="Clear area of interest" onClick={() => onAoiChange(null)}>
          <Eraser className="h-3.5 w-3.5" />
        </MapTool>
        <div className="my-0.5 h-px bg-[var(--line)]" />
        <MapTool label="Inspect pixel values" active={inspect} onClick={() => onInspectChange(!inspect)}>
          <Crosshair className="h-3.5 w-3.5" />
        </MapTool>
        <MapTool label="Toggle fullscreen map" onClick={() => {
          if (document.fullscreenElement) void document.exitFullscreen();
          else if (root.current) void root.current.requestFullscreen();
        }}>
          <Maximize2 className="h-3.5 w-3.5" />
        </MapTool>
        {drawMode === "polygon" && polyCount >= 3 && (
          <button
            type="button"
            onClick={() => {
              const map = mapRef.current;
              if (!map) return;
              const points = drawPoints.current;
              if (points.length < 3) return;
              const ring = [...points, points[0]];
              onAoiChange({ type: "Polygon", coordinates: [ring] });
              drawPoints.current = [];
              setPolyCount(0);
              setRectSource(map, null);
              onDrawModeChange("none");
            }}
            className="mono px-1.5 py-2 text-[11px] tracking-[0.1em] text-[var(--accent)] uppercase"
          >
            Finish
          </button>
        )}
      </div>

      {drawMode !== "none" && (
        <div className="absolute top-3 left-16 z-20 max-w-[260px] border border-[var(--line)] bg-[var(--panel)]/95 px-3 py-2 backdrop-blur">
          <p className="text-[11px] leading-relaxed text-[var(--muted)]">
            {drawMode === "rect" ? "Drag on the map to define a rectangle." : "Click to place vertices. Double-click or press Enter to close. Esc cancels."}
          </p>
        </div>
      )}

      {/* Basemap selector */}
      <div className="absolute top-3 right-14 z-20 hidden flex-col border border-[var(--line)] bg-[var(--panel)]/92 backdrop-blur sm:flex">
        {(["dark", "street", "terrain", "satellite"] as Basemap[]).map(option => (
          <button
            key={option}
            type="button"
            onClick={() => onBasemapChange(option)}
            className={cn(
              "mono px-2.5 py-2 text-[11px] tracking-[0.14em] uppercase transition-colors",
              basemap === option ? "bg-[var(--accent)]/15 text-[var(--accent)]" : "text-[var(--muted)] hover:text-[var(--text)]",
            )}
            aria-pressed={basemap === option}
            title={option === "satellite" ? "NASA Blue Marble historical composite · map context only" : `${option} basemap`}
          >
            {option}
          </button>
        ))}
      </div>
      {basemap === "satellite" && <p className="pointer-events-none absolute top-3 right-3 z-20 mt-40 max-w-48 bg-[#050608]/80 px-2 py-1 text-[11px] text-white">NASA Blue Marble · historical map context, not analysis data</p>}

      {/* Coordinates */}
      {coords && (
        <div className="pointer-events-none absolute bottom-6 left-1/2 z-20 -translate-x-1/2 border border-[var(--line)] bg-[#050608]/72 px-4 py-1.5 backdrop-blur">
          <span className="mono text-[11px] tracking-[0.08em] text-[#cbd5e1]">
            {Math.abs(coords.lat).toFixed(5)}° {coords.lat < 0 ? "S" : "N"} · {Math.abs(coords.lon).toFixed(5)}° {coords.lon < 0 ? "W" : "E"}
          </span>
        </div>
      )}

      {/* Swipe control */}
      {analysis && mode === "swipe" && (
        <div className="absolute bottom-16 left-1/2 z-20 w-[min(440px,calc(100%-120px))] -translate-x-1/2 border border-[var(--line)] bg-[var(--panel)]/92 px-4 py-3 backdrop-blur">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="mono text-[11px] tracking-[0.12em] text-[var(--muted)] uppercase">{before ? formatDate(before.datetime) : "Before"}</span>
            <span className="mono text-[11px] tracking-[0.12em] text-[var(--muted)] uppercase">{after ? formatDate(after.datetime) : "After"}</span>
          </div>
          <input type="range" min={0} max={100} value={swipe} onChange={event => onSwipeChange(Number(event.target.value))} className="sci-range" aria-label="Swipe between before and after imagery" />
        </div>
      )}

      {/* Image date badges */}
      {analysis && before && after && (
        <div className="pointer-events-none absolute top-3 left-1/2 z-20 hidden -translate-x-1/2 items-center gap-3 border border-[var(--line)] bg-[var(--panel)]/90 px-3 py-1.5 backdrop-blur md:flex">
          <span className="mono text-[11px] tracking-[0.1em] text-[var(--muted)] uppercase">
            {mode === "before" ? "Before" : mode === "after" ? "After" : "Compare"} · {mode === "before" ? formatDate(before.datetime) : formatDate(after.datetime)}
          </span>
        </div>
      )}

      {styleFailed && (
        <div className="absolute bottom-24 left-1/2 z-10 -translate-x-1/2 border border-[#fb923c]/40 bg-[#1a1208]/92 px-3 py-2">
          <p className="mono text-[11px] tracking-[0.1em] text-[#fbbf24] uppercase">Basemap unavailable · scientific layers remain active</p>
        </div>
      )}

      {!ready && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#070a0e]">
          {loadError ? (
            <div className="flex flex-col items-center gap-3 text-center">
              <p className="mono text-[11px] tracking-[0.08em] text-[var(--muted)]">The map could not start.</p>
              <button type="button" className="mono border border-[var(--line-strong)] px-4 py-2 text-[11px] tracking-[0.08em] text-[var(--text)]" onClick={() => window.location.reload()}>Reload page</button>
            </div>
          ) : (
            <span className="mono flex items-center gap-2 text-[11px] tracking-[0.18em] text-[var(--muted)] uppercase">
              <Loader2 className="h-3 w-3 animate-spin" /> Loading map
            </span>
          )}
        </div>
      )}
      <MapLegend />
    </div>
  );
}

function MapTool({ label, active, onClick, children }: { label: string; active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        "flex h-11 w-11 items-center justify-center transition-colors sm:h-8 sm:w-8",
        active ? "bg-[var(--accent)]/20 text-[var(--accent)]" : "text-[var(--muted)] hover:bg-[var(--panel-3)] hover:text-[var(--text)]",
      )}
    >
      {children}
    </button>
  );
}

function setRectSource(map: maplibregl.Map, geometry: PolygonGeometry | null) {
  const source = map.getSource("sentinel-draft") as maplibregl.GeoJSONSource | undefined;
  if (!source) return;
  source.setData(featureCollection(geometry));
}

function setDraft(map: maplibregl.Map, points: [number, number][], closed: boolean) {
  const source = map.getSource("sentinel-draft") as maplibregl.GeoJSONSource | undefined;
  if (!source) return;
  const ring = closed ? [...points, points[0]] : points;
  source.setData({
    type: "FeatureCollection",
    features: [
      ...(points.length >= 2 ? [{
        type: "Feature" as const,
        properties: { kind: "draft" },
        geometry: { type: "LineString" as const, coordinates: ring },
      }] : []),
      ...(points.length >= 3 ? [{
        type: "Feature" as const,
        properties: { kind: "draft-fill" },
        geometry: { type: "Polygon" as const, coordinates: [[...points, points[0]]] },
      }] : []),
      ...points.map(point => ({
        type: "Feature" as const,
        properties: { kind: "vertex" },
        geometry: { type: "Point" as const, coordinates: point },
      })),
    ],
  });
}

export function useLayerBadge(analysis: AnalysisResult | null, before: StacItem | null, after: StacItem | null) {
  return useMemo(() => ({ analysis, before, after }), [analysis, before, after]);
}

export function MapLegend() {
  return (
    <div aria-label="Analysis map legend" className="pointer-events-none absolute bottom-20 left-3 z-20 border border-[var(--line)] bg-[var(--panel)]/90 px-3 py-2.5 backdrop-blur sm:bottom-3 lg:bottom-20">
      <p className="mono mb-2 text-[11px] tracking-[0.16em] text-[var(--muted)] uppercase">Legend</p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
        <LegendItem color="#22d3ee" label="New water" />
        <LegendItem color="#1e40af" label="Persistent" />
        <LegendItem color="#94a3b8" label="Insufficient" hatch />
        <LegendItem color="#fb923c" label="Exposure" outline />
      </div>
    </div>
  );
}

function LegendItem({ color, label, hatch, outline }: { color: string; label: string; hatch?: boolean; outline?: boolean }) {
  return (
    <span className="flex items-center gap-1.5">
      <span
        className="h-2 w-2 shrink-0"
        style={{
          backgroundColor: outline ? "transparent" : hatch ? "transparent" : color,
          border: outline ? `1px dashed ${color}` : hatch ? `1px solid ${color}55` : undefined,
          backgroundImage: hatch ? `repeating-linear-gradient(45deg, ${color}88 0 1px, transparent 1px 3px)` : undefined,
        }}
      />
      <span className="mono text-[11px] tracking-[0.08em] text-[var(--muted)] uppercase">{label}</span>
    </span>
  );
}


