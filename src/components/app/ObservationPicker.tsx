import { ArrowDownUp, CalendarClock, Check, CloudSun, RefreshCw, Satellite } from "lucide-react";
import type { StacItem } from "@/lib/types";
import { formatDate, cn } from "@/lib/utils";
import { Badge, Spinner } from "./ui";

export type SearchState = "idle" | "loading" | "ready" | "error";

interface ObservationPickerProps {
  observations: StacItem[];
  before: StacItem | null;
  after: StacItem | null;
  state: SearchState;
  error: string | null;
  onSelect: (item: StacItem, role: "before" | "after") => void;
  onQuickSelect: (mode: "earliest-latest" | "closest-pair") => void;
  onRetry: () => void;
  searchRange: { start: string; end: string };
}

export function ObservationPicker({ observations, before, after, state, error, onSelect, onQuickSelect, onRetry, searchRange }: ObservationPickerProps) {
  if (state === "loading") {
    return (
      <div className="flex items-center gap-2 border border-[var(--line)] bg-[var(--panel-2)] px-3 py-6">
        <Spinner className="text-[var(--accent)]" />
        <span className="mono text-[11px] tracking-[0.14em] text-[var(--muted)] uppercase">Searching Earth Search</span>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="border border-[var(--danger)]/35 bg-[var(--danger)]/[0.06] p-3">
        <p className="text-[11px] leading-relaxed text-[var(--text)]">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mono mt-2.5 inline-flex items-center gap-1.5 border border-[var(--line-strong)] px-2 py-1.5 text-[11px] tracking-[0.12em] text-[var(--muted)] uppercase transition-colors hover:text-[var(--text)]"
        >
          <RefreshCw className="h-2.5 w-2.5" /> Retry search
        </button>
      </div>
    );
  }

  if (state === "idle") {
    return (
      <div className="flex items-start gap-2.5 border border-dashed border-[var(--line-strong)] px-3 py-4">
        <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--faint)]" />
        <p className="text-[11px] leading-relaxed text-[var(--muted)]">
          Choose a window and search the Sentinel-2 archive. Results are constrained to the selected area.
        </p>
      </div>
    );
  }

  if (!observations.length) {
    return (
      <div className="border border-[var(--warn)]/35 bg-[var(--warn)]/[0.06] p-3">
        <p className="text-[11px] leading-relaxed text-[var(--text)]">
          No Sentinel-2 L2A acquisitions matched {formatDate(searchRange.start)} – {formatDate(searchRange.end)} under {""}
          the cloud limit. Widen the date range or raise the cloud threshold.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="mono text-[11px] tracking-[0.12em] text-[var(--faint)] uppercase">{observations.length} acquisitions</span>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => onQuickSelect("closest-pair")}
            className="mono inline-flex items-center gap-1 border border-[var(--line-strong)] px-1.5 py-1 text-[11px] tracking-[0.08em] text-[var(--muted)] uppercase hover:text-[var(--text)]"
            title="Pick the clearest early and late acquisition"
          >
            <ArrowDownUp className="h-2.5 w-2.5" /> Pair
          </button>
          <button
            type="button"
            onClick={() => onQuickSelect("earliest-latest")}
            className="mono border border-[var(--line-strong)] px-1.5 py-1 text-[11px] tracking-[0.08em] text-[var(--muted)] uppercase hover:text-[var(--text)]"
            title="Use the first and last acquisition in the result set"
          >
            First / last
          </button>
        </div>
      </div>

      <div className="max-h-[290px] overflow-y-auto border border-[var(--line)] scroll-thin">
        {observations.map(item => {
          const isBefore = before?.id === item.id;
          const isAfter = after?.id === item.id;
          return (
            <div
              key={item.id}
              className={cn(
                "flex items-center gap-2 border-b border-[var(--line)] px-2.5 py-2 last:border-b-0",
                (isBefore || isAfter) && "bg-[var(--accent-soft)]",
              )}
            >
              <Satellite className={cn("h-3 w-3 shrink-0", isBefore || isAfter ? "text-[var(--accent)]" : "text-[var(--faint)]")} />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 truncate text-[11px] text-[var(--text)]">
                  {formatDate(item.datetime)}
                  {item.sunElevation != null && item.sunElevation < 10 && <span className="mono text-[11px] text-[var(--warn)]">LOW SUN</span>}
                </p>
                <p className="mono mt-0.5 flex items-center gap-1.5 text-[11px] tracking-[0.06em] text-[var(--faint)] uppercase">
                  {item.tile || "tile"} · <CloudSun className="h-2.5 w-2.5" /> {item.cloud.toFixed(1)}%
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={() => onSelect(item, "before")}
                  aria-pressed={isBefore}
                  title="Use as the before acquisition"
                  className={cn(
                    "mono flex h-5 items-center gap-0.5 border px-1.5 text-[11px] tracking-[0.08em] uppercase",
                    isBefore ? "border-[var(--accent)] text-[var(--accent)]" : "border-[var(--line-strong)] text-[var(--faint)] hover:text-[var(--text)]",
                  )}
                >
                  {isBefore && <Check className="h-2 w-2" />} B
                </button>
                <button
                  type="button"
                  onClick={() => onSelect(item, "after")}
                  aria-pressed={isAfter}
                  title="Use as the after acquisition"
                  className={cn(
                    "mono flex h-5 items-center gap-0.5 border px-1.5 text-[11px] tracking-[0.08em] uppercase",
                    isAfter ? "border-[var(--accent)] text-[var(--accent)]" : "border-[var(--line-strong)] text-[var(--faint)] hover:text-[var(--text)]",
                  )}
                >
                  {isAfter && <Check className="h-2 w-2" />} A
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        {before && <Badge tone="accent">Before · {formatDate(before.datetime)}</Badge>}
        {after && <Badge tone="accent">After · {formatDate(after.datetime)}</Badge>}
        {before && after && new Date(after.datetime) <= new Date(before.datetime) && (
          <Badge tone="danger">After must follow before</Badge>
        )}
      </div>
    </div>
  );
}
