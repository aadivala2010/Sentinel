import { useState } from "react";
import {
  AlertTriangle,
  BookmarkPlus,
  Building2,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  ImageDown,
  Info,
  MapPinned,
  Route,
  School,
  Stethoscope,
  X,
} from "lucide-react";
import type { Map as MapLibreMap } from "maplibre-gl";
import type { AnalysisResult, AnalysisSettings, StacItem } from "@/lib/types";
import type { PolygonGeometry } from "@/lib/geo";
import type { ExposureResult } from "@/lib/infrastructure";
import type { Basemap } from "./MapView";
import {
  exportConfig,
  exportGeoJSON,
  exportGeoreferencedRaster,
  exportMapPng,
  exportStatisticsCsv,
  openReport,
} from "@/lib/export";
import { cn, formatArea, formatDateTime, formatPercent } from "@/lib/utils";
import { Badge, Metric, Spinner } from "./ui";

interface ResultsPanelProps {
  result: AnalysisResult;
  before: StacItem;
  after: StacItem;
  settings: AnalysisSettings;
  aoi: PolygonGeometry;
  aoiName: string;
  map: MapLibreMap | null;
  basemap: Basemap;
  onSave: () => void;
  onClose?: () => void;
  exposure: ExposureResult | null;
  exposureState: "idle" | "loading" | "done" | "error";
  exposureError: string | null;
  onAssessExposure: () => void;
}

const reliabilityTone = {
  good: "good",
  limited: "warn",
  insufficient: "danger",
} as const;

export function ResultsPanel({
  result,
  before,
  after,
  settings,
  aoi,
  aoiName,
  map,
  basemap,
  onSave,
  onClose,
  exposure,
  exposureState,
  exposureError,
  onAssessExposure,
}: ResultsPanelProps) {
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const stats = result.stats;
  const insufficient = result.reliability === "insufficient";

  const run = async (key: string, action: () => void | Promise<void>, message?: string) => {
    setBusy(key);
    setNotice(null);
    try {
      await action();
      if (message) setNotice(message);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The export failed.");
    } finally {
      setBusy(null);
    }
  };

  const report = () => void run("report", () => {
    const opened = openReport({
      result,
      before,
      after,
      settings,
      aoiName,
      aoi,
      mapSnapshot: map ? map.getCanvas().toDataURL("image/png") : undefined,
    });
    if (!opened) throw new Error("The report tab was blocked. Allow pop-ups for this site and try again.");
  });

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3 border-b border-[var(--line)] px-4 py-3">
        <div>
          <p className="mono text-[11px] tracking-[0.16em] text-[var(--accent)] uppercase">Analysis result</p>
          <p className="mt-1 text-[12px] leading-snug text-[var(--text)]">{aoiName}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={reliabilityTone[result.reliability]}>{result.reliability}</Badge>
          {onClose && (
            <button type="button" onClick={onClose} aria-label="Close results" className="text-[var(--faint)] hover:text-[var(--text)]">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto scroll-thin">
        {insufficient && (
          <div className="flex items-start gap-2 border-b border-[var(--danger)]/30 bg-[var(--danger)]/[0.07] px-4 py-3">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--danger)]" />
            <p className="text-[11px] leading-relaxed text-[var(--text)]">
              This comparison did not pass the minimum valid-observation threshold. Do not read the extent as a flood map.
            </p>
          </div>
        )}

        <div className="grid grid-cols-2">
          <Metric label="Newly inundated" value={formatArea(stats.newWaterAreaKm2)} sub={`${formatPercent(stats.newWaterFractionOfAoi)} of selected area`} accent />
          <Metric label="Persistent water" value={formatArea(stats.persistentAreaKm2)} sub="Wet in both scenes" />
          <Metric label="Valid coverage" value={formatPercent(stats.validCoverage)} sub={`${formatPercent(stats.cloudCoverage)} cloud-obscured`} />
          <Metric label="Index agreement" value={formatPercent(stats.agreement)} sub="NDWI vs MNDWI pixels" />
        </div>

        <div className="border-t border-[var(--line)] px-4 py-3">
          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-[var(--muted)]">
            <Info className="mt-0.5 h-3 w-3 shrink-0 text-[var(--accent)]" />
            {result.reliabilityNote} Areas are summed from {result.grid.pixelSize} m projected cells, not interpolated.
          </p>
        </div>

        <section className="border-t border-[var(--line)] px-4 py-4">
          <h3 className="mono text-[11px] tracking-[0.16em] text-[var(--faint)] uppercase">Detected extent</h3>
          <table className="mt-2.5 w-full text-[11px]">
            <tbody>
              {[
                ["Selected area", formatArea(stats.totalAreaKm2)],
                ["Valid analysed area", formatArea(stats.validAreaKm2)],
                ["Receded water", formatArea(stats.recededAreaKm2)],
                ["Cloud area (of insufficient)", formatArea(stats.cloudAreaKm2)],
                ["Insufficient / no pair", formatArea(stats.unknownAreaKm2)],
              ].map(([label, value]) => (
                <tr key={label} className="border-b border-[var(--line)] last:border-b-0">
                  <th className="py-1.5 text-left font-normal text-[var(--muted)]">{label}</th>
                  <td className="py-1.5 text-right text-[var(--text)] tabular-nums">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="border-t border-[var(--line)] px-4 py-4">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="mono text-[11px] tracking-[0.16em] text-[var(--faint)] uppercase">Threshold sensitivity</h3>
            <span className="mono text-[11px] text-[var(--faint)]">±0.2 offset</span>
          </div>
          <div className="mt-3 flex h-16 items-end gap-1.5">
            {result.sensitivity.map(point => {
              const max = Math.max(...result.sensitivity.map(p => p.newWaterAreaKm2), 0.0001);
              const height = Math.max(6, (point.newWaterAreaKm2 / max) * 100);
              return (
                <div key={point.offset} className="group flex h-full flex-1 flex-col justify-end">
                  <span className="mono mb-1 text-center text-[11px] text-[var(--faint)] tabular-nums">{(point.offset > 0 ? "+" : "") + point.offset}</span>
                  <span
                    title={`${formatArea(point.newWaterAreaKm2)} (${(point.deltaPct * 100).toFixed(1)}% vs baseline)`}
                    className={cn("w-full", point.offset === 0 ? "bg-[var(--accent)]" : "bg-[var(--accent)]/35")}
                    style={{ height: `${height}%` }}
                  />
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-[var(--faint)]">
            New water area moves between {formatArea(result.sensitivity[0].newWaterAreaKm2)} and {formatArea(result.sensitivity[4].newWaterAreaKm2)} across the sensitivity range.
          </p>
        </section>

        <section className="border-t border-[var(--line)] px-4 py-4">
          <h3 className="mono text-[11px] tracking-[0.16em] text-[var(--faint)] uppercase">Mapped infrastructure</h3>
          <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--faint)]">
            Intersects OpenStreetMap features with detected water. Indicates spatial overlap only — not damage.
          </p>
          {exposureState === "idle" && (
            <button
              type="button"
              onClick={onAssessExposure}
              className="mono mt-2.5 inline-flex w-full items-center justify-center gap-2 border border-[var(--line-strong)] px-3 py-2 text-[11px] tracking-[0.14em] text-[var(--muted)] uppercase transition-colors hover:border-[var(--accent)]/50 hover:text-[var(--text)]"
            >
              <MapPinned className="h-3 w-3" /> Assess mapped exposure
            </button>
          )}
          {exposureState === "loading" && (
            <div className="mono mt-2.5 flex items-center gap-2 text-[11px] tracking-[0.14em] text-[var(--faint)] uppercase">
              <Spinner /> Querying Overpass
            </div>
          )}
          {exposureState === "error" && (
            <p className="mt-2 border-l-2 border-[var(--danger)]/60 pl-2 text-[11px] leading-relaxed text-[var(--danger)]">{exposureError}</p>
          )}
          {exposure && (
            <div className="mt-2.5 grid grid-cols-2 gap-px border border-[var(--line)] bg-[var(--line)]">
              <ExposureCell icon={<Route className="h-3 w-3" />} value={`${exposure.roadKm.toFixed(1)} km`} label="Road overlap" />
              <ExposureCell icon={<Building2 className="h-3 w-3" />} value={exposure.buildings.toLocaleString()} label="Buildings" />
              <ExposureCell icon={<Stethoscope className="h-3 w-3" />} value={String(exposure.hospitals)} label="Health sites" />
              <ExposureCell icon={<School className="h-3 w-3" />} value={String(exposure.schools)} label="Schools" />
              <ExposureCell icon={<MapPinned className="h-3 w-3" />} value={String(exposure.bridges)} label="Bridges" />
            </div>
          )}
          {exposure && (
            <p className="mt-2 text-[11px] leading-relaxed text-[var(--faint)]">{exposure.note}</p>
          )}
        </section>

        <section className="border-t border-[var(--line)] px-4 py-4">
          <h3 className="mono text-[11px] tracking-[0.16em] text-[var(--faint)] uppercase">Method & provenance</h3>
          <dl className="mt-2.5 space-y-1.5 text-[11px]">
            <Row label="Thresholds" value={`NDWI > ${settings.ndwiThreshold.toFixed(2)} · MNDWI > ${settings.mndwiThreshold.toFixed(2)}`} />
            <Row label="Detection" value={settings.method === "combined" ? "NDWI ∧ MNDWI" : settings.method.toUpperCase()} />
            <Row label="Filter" value={settings.denoise ? "3×3 majority" : "None"} />
            <Row label="Grid" value={`${result.width} × ${result.height} px · EPSG:${result.grid.epsg}`} />
            <Row label="Runtime" value={`${(result.durationMs / 1000).toFixed(1)} s`} />
            <Row label="Before" value={`${before.id} · ${formatDateTime(before.datetime)}`} />
            <Row label="After" value={`${after.id} · ${formatDateTime(after.datetime)}`} />
          </dl>
        </section>

        <section className="border-t border-[var(--line)] px-4 py-4">
          <h3 className="mono text-[11px] tracking-[0.16em] text-[var(--faint)] uppercase">Export</h3>
          <div className="mt-2.5 grid grid-cols-2 gap-1.5">
            <ExportButton icon={<FileJson className="h-3 w-3" />} label="GeoJSON" busy={busy === "geojson"} onClick={() => run("geojson", () => { exportGeoJSON(result, before, after, settings); }, "GeoJSON downloaded.")} />
            <ExportButton icon={<FileSpreadsheet className="h-3 w-3" />} label="Statistics CSV" busy={busy === "csv"} onClick={() => run("csv", () => exportStatisticsCsv(result, before, after, settings), "Statistics CSV downloaded.")} />
            <ExportButton icon={<ImageDown className="h-3 w-3" />} label="Georef. raster" busy={busy === "zip"} onClick={() => run("zip", () => exportGeoreferencedRaster(result, before, after), "Georeferenced raster archive downloaded.")} />
            <ExportButton icon={<Download className="h-3 w-3" />} label="Map PNG" busy={busy === "png"} onClick={() => run("png", () => { if (!map) throw new Error("The map is not ready yet."); exportMapPng(map, result, before, after, basemap); })} />
            <ExportButton icon={<FileText className="h-3 w-3" />} label="Printable report" busy={busy === "report"} onClick={report} />
            <ExportButton icon={<BookmarkPlus className="h-3 w-3" />} label="Save config" busy={false} onClick={() => run("config", () => { exportConfig(aoi, before, after, settings, result); onSave(); }, "Configuration saved locally and downloaded.")} />
          </div>
          {notice && <p className="mt-2 text-[11px] leading-relaxed text-[var(--accent)]">{notice}</p>}
        </section>

        <div className="border-t border-[var(--line)] px-4 py-4">
          <p className="text-[11px] leading-relaxed text-[var(--faint)]">
            SENTINEL is an experimental Earth observation and research platform. Its outputs are preliminary estimates and should not replace official emergency guidance, professional assessments or evacuation instructions. This result has not been validated against ground observations or an independent reference mask. Wet soil, sediment-laden water and mixed pixels can be misclassified.
          </p>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 border-b border-[var(--line)] pb-1.5 last:border-b-0">
      <dt className="shrink-0 text-[var(--faint)]">{label}</dt>
      <dd className="text-right break-words text-[var(--muted)]">{value}</dd>
    </div>
  );
}

function ExposureCell({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="bg-[var(--panel-2)] px-2.5 py-2">
      <span className="text-[var(--exposed)]">{icon}</span>
      <p className="mt-1 text-[13px] leading-none text-[var(--text)] tabular-nums">{value}</p>
      <p className="mono mt-1 text-[11px] tracking-[0.08em] text-[var(--faint)] uppercase">{label}</p>
    </div>
  );
}

function ExportButton({ icon, label, onClick, busy }: { icon: React.ReactNode; label: string; onClick: () => void; busy: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="mono flex items-center gap-1.5 border border-[var(--line-strong)] px-2 py-2 text-[11px] tracking-[0.08em] text-[var(--muted)] uppercase transition-colors hover:border-[var(--accent)]/45 hover:text-[var(--text)] disabled:opacity-60"
    >
      {busy ? <Spinner className="h-3 w-3" /> : icon}
      {label}
    </button>
  );
}
