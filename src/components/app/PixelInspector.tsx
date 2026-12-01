import { X } from "lucide-react";
import type { AnalysisResult } from "@/lib/types";
import { lonLatToGridPixel } from "@/lib/geo";
import { cn } from "@/lib/utils";
import { Badge } from "./ui";

interface PixelInspectorProps {
  result: AnalysisResult;
  point: { lon: number; lat: number };
  onClose: () => void;
}

const SCL_LABELS: Record<number, string> = {
  0: "No data",
  1: "Saturated",
  2: "Dark / cast shadow",
  3: "Cloud shadow",
  4: "Vegetation",
  5: "Not-vegetated",
  6: "Water",
  7: "Unclassified",
  8: "Cloud (medium)",
  9: "Cloud (high)",
  10: "Thin cirrus",
  11: "Snow / ice",
};

const CLASS_LABELS: Record<number, { label: string; tone: "accent" | "neutral" | "warn" | "danger" }> = {
  0: { label: "Land / no change", tone: "neutral" },
  1: { label: "New water", tone: "accent" },
  2: { label: "Persistent water", tone: "neutral" },
  3: { label: "Insufficient observation", tone: "warn" },
};

function indexValue(value: number): string {
  if (value === -32768) return "nodata";
  return (value / 10000).toFixed(3);
}

function reflectance(value: number): string {
  if (!value) return "nodata";
  return (value / 10000).toFixed(3);
}

export function PixelInspector({ result, point, onClose }: PixelInspectorProps) {
  const pixel = lonLatToGridPixel(result.grid, point.lon, point.lat);
  if (!pixel) {
    return (
      <div className="absolute right-3 bottom-3 z-30 w-[248px] border border-[var(--line-strong)] bg-[var(--panel)]/97 p-3 shadow-[0_16px_50px_rgba(0,0,0,0.45)] backdrop-blur">
        <div className="flex items-start justify-between gap-2">
          <p className="mono text-[8px] tracking-[0.14em] text-[var(--warn)] uppercase">Outside analysis grid</p>
          <button type="button" onClick={onClose} aria-label="Close pixel inspector" className="text-[var(--faint)] hover:text-[var(--text)]">
            <X className="h-3 w-3" />
          </button>
        </div>
        <p className="mt-2 text-[10.5px] leading-relaxed text-[var(--muted)]">
          This point falls outside the analysed window. Move the crosshair inside the raster extent.
        </p>
      </div>
    );
  }

  const [x, y] = pixel;
  const i = y * result.width + x;
  const cls = result.mask[i];
  const info = CLASS_LABELS[cls] ?? CLASS_LABELS[0];
  const sclBefore = result.sclBefore[i];
  const sclAfter = result.sclAfter[i];

  const rows: [string, string, string][] = [
    ["NDWI", indexValue(result.ndwiBefore[i]), indexValue(result.ndwiAfter[i])],
    ["MNDWI", indexValue(result.mndwiBefore[i]), indexValue(result.mndwiAfter[i])],
    ["Green B03", reflectance(result.greenBefore[i]), reflectance(result.greenAfter[i])],
    ["NIR B08", reflectance(result.nirBefore[i]), reflectance(result.nirAfter[i])],
    ["SWIR B11", reflectance(result.swirBefore[i]), reflectance(result.swirAfter[i])],
    ["SCL class", `${sclBefore} ${SCL_LABELS[sclBefore] ?? ""}`, `${sclAfter} ${SCL_LABELS[sclAfter] ?? ""}`],
  ];

  return (
    <div className="absolute right-3 bottom-3 z-30 w-[270px] border border-[var(--line-strong)] bg-[var(--panel)]/97 shadow-[0_16px_50px_rgba(0,0,0,0.45)] backdrop-blur">
      <div className="flex items-start justify-between gap-2 border-b border-[var(--line)] px-3 py-2.5">
        <div>
          <p className="mono text-[7.5px] tracking-[0.14em] text-[var(--faint)] uppercase">Pixel inspector</p>
          <p className="mono mt-0.5 text-[8.5px] text-[var(--muted)]">
            col {x} · row {y} · {point.lat.toFixed(5)}, {point.lon.toFixed(5)}
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close pixel inspector" className="text-[var(--faint)] hover:text-[var(--text)]">
          <X className="h-3 w-3" />
        </button>
      </div>

      <div className="flex items-center justify-between gap-2 border-b border-[var(--line)] px-3 py-2">
        <Badge tone={info.tone}>{info.label}</Badge>
        <span className="mono text-[7.5px] text-[var(--faint)] uppercase">{result.grid.pixelSize} m cell</span>
      </div>

      <table className="w-full px-1 text-[9.5px]">
        <thead>
          <tr className="mono text-[7px] tracking-[0.1em] text-[var(--faint)] uppercase">
            <th className="py-1.5 pl-3 text-left font-normal">Band / index</th>
            <th className="py-1.5 text-right font-normal">Before</th>
            <th className="py-1.5 pr-3 text-right font-normal">After</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, b, a], row) => (
            <tr key={label} className={cn(row % 2 === 0 && "bg-[var(--panel-2)]")}>
              <td className="py-1 pl-3 text-[var(--muted)]">{label}</td>
              <td className="py-1 text-right text-[var(--text)] tabular-nums">{b}</td>
              <td className="py-1 pr-3 text-right text-[var(--text)] tabular-nums">{a}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="border-t border-[var(--line)] px-3 py-2 text-[8.5px] leading-relaxed text-[var(--faint)]">
        Indices and reflectance are read from the same {result.grid.pixelSize} m grid used for classification. SCL is the Sentinel-2 scene class.
      </p>
    </div>
  );
}
