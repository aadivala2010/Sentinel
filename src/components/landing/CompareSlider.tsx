import { useState } from "react";
import { cn } from "@/lib/utils";

interface CompareSliderProps {
  before: string;
  after: string;
  overlay?: string;
  beforeLabel: string;
  afterLabel: string;
  overlayVisible?: boolean;
  className?: string;
  alt?: string;
  quality?: string;
}

export function CompareSlider({
  before,
  after,
  overlay,
  beforeLabel,
  afterLabel,
  overlayVisible = true,
  className,
  alt = "Satellite image comparison",
  quality,
}: CompareSliderProps) {
  const [position, setPosition] = useState(52);

  return (
    <div className={cn("relative overflow-hidden border border-white/[0.12] bg-[#0d1015] focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-[var(--accent)]", className)}>
      <div className="relative aspect-[4/3] w-full sm:aspect-[16/10]">
        <img src={before} alt={`${alt} — before`} className="absolute inset-0 h-full w-full select-none object-cover" draggable={false} />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${position}%)` }}>
          <img src={after} alt={`${alt} — after`} className="absolute inset-0 h-full w-full select-none object-cover" draggable={false} />
          {overlay && overlayVisible && (
            <img src={overlay} alt="Detected water extent overlay" className="absolute inset-0 h-full w-full select-none object-cover opacity-[0.92]" draggable={false} />
          )}
        </div>

        <div className="pointer-events-none absolute inset-y-0 z-10 w-px bg-white/85 shadow-[0_0_14px_rgba(0,0,0,0.55)]" style={{ left: `${position}%` }}>
          <span className="absolute top-1/2 left-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-[#050608]/70 backdrop-blur-md">
            <svg width="18" height="12" viewBox="0 0 18 12" fill="none" aria-hidden="true">
              <path d="M6 1 1 6l5 5M12 1l5 5-5 5" stroke="white" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>

        <div className="pointer-events-none absolute top-0 left-0 z-10 flex flex-wrap items-center gap-2 p-4 sm:p-5">
          <span className="mono bg-[#050608]/65 px-2.5 py-1.5 text-[8px] tracking-[0.18em] text-white/85 uppercase backdrop-blur-sm">{beforeLabel}</span>
        </div>
        <div className="pointer-events-none absolute top-0 right-0 z-10 flex flex-wrap justify-end gap-2 p-4 sm:p-5">
          <span className="mono bg-[#050608]/65 px-2.5 py-1.5 text-[8px] tracking-[0.18em] text-white/85 uppercase backdrop-blur-sm">{afterLabel}</span>
        </div>

        {overlayVisible && overlay && (
          <div className="pointer-events-none absolute right-4 bottom-4 z-10 hidden items-center gap-3 bg-[#050608]/70 px-3 py-2 backdrop-blur-sm sm:flex">
            <span className="flex items-center gap-1.5 mono text-[8px] tracking-[0.1em] text-white/75 uppercase">
              <span className="h-2 w-2 bg-[#22d3ee]" /> New water
            </span>
            <span className="flex items-center gap-1.5 mono text-[8px] tracking-[0.1em] text-white/75 uppercase">
              <span className="h-2 w-2 bg-[#1e40af]" /> Persistent
            </span>
          </div>
        )}

        <input
          type="range"
          min={0}
          max={100}
          value={position}
          onChange={event => setPosition(Number(event.target.value))}
          aria-label="Reveal the after-event image"
          aria-valuetext={`${position}% of the after image revealed`}
          className="absolute inset-0 z-20 h-full w-full cursor-ew-resize opacity-0"
        />

        {quality && (
          <div className="absolute bottom-0 left-0 z-10 p-4 sm:p-5">
            <span className="mono bg-[#050608]/65 px-2.5 py-1.5 text-[8px] tracking-[0.12em] text-white/60 uppercase backdrop-blur-sm">{quality}</span>
          </div>
        )}
      </div>
    </div>
  );
}
