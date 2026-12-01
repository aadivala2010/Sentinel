export function ProcessFigure() {
  return (
    <div className="relative border border-white/[0.08] bg-[#080b0f]">
      <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
        <span className="mono text-[8px] tracking-[0.2em] text-[#6b7280] uppercase">Observation → Information</span>
        <span className="mono text-[8px] tracking-[0.2em] text-[#6b7280] uppercase">Fig. 01</span>
      </div>
      <div className="grid sm:grid-cols-3">
        <Panel index="01" title="Observe" caption="Sun-synchronous orbit, 786 km">
          <svg viewBox="0 0 160 110" className="h-full w-full" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="pf-a" x1="0" x2="1">
                <stop offset="0" stopColor="#64c8e7" stopOpacity="0.1" />
                <stop offset="1" stopColor="#64c8e7" stopOpacity="0.55" />
              </linearGradient>
            </defs>
            <ellipse cx="80" cy="55" rx="58" ry="24" stroke="#3f4a55" strokeWidth=".6" strokeDasharray="2 3" />
            <ellipse cx="80" cy="55" rx="34" ry="38" stroke="#3f4a55" strokeWidth=".6" />
            <circle cx="80" cy="55" r="20" stroke="#8593a2" strokeWidth=".7" />
            <path d="M60 55h40M80 35c7 6 11 12 11 20s-4 14-11 20M80 35c-7 6-11 12-11 20s4 14 11 20" stroke="#3f4a55" strokeWidth=".5" />
            <path d="M103 18l17 5-5 17-5-1 2-7-9-3z" fill="url(#pf-a)" stroke="#64c8e7" strokeWidth=".6" />
            <path d="M115 24l-33 24" stroke="#64c8e7" strokeWidth=".45" strokeDasharray="2 3" opacity=".7" />
            <path d="M80 78v18h34" stroke="#3f4a55" strokeWidth=".5" strokeDasharray="2 2" />
            <rect x="104" y="89" width="26" height="14" stroke="#64c8e7" strokeWidth=".5" opacity=".5" />
            <text x="106" y="98" fill="#64c8e7" fontSize="4.6" fontFamily="monospace">B03/B08/B11</text>
          </svg>
        </Panel>
        <Panel index="02" title="Analyze" caption="Spectral indices, per pixel">
          <svg viewBox="0 0 160 110" className="h-full w-full" fill="none" aria-hidden="true">
            <path d="M18 90h126M18 90V18" stroke="#3f4a55" strokeWidth=".6" />
            {[0, 1, 2, 3].map(i => <path key={i} d={`M18 ${30 + i * 18}h126`} stroke="#1b232d" strokeWidth=".5" />)}
            <path d="M22 82c15-4 20-48 33-46 12 2 12 42 26 44 16 2 24-24 36-26 10-1 18 8 27 10" stroke="#64c8e7" strokeWidth="1.1" />
            <path d="M22 88c14 0 21-18 34-19 14-1 17 15 27 14 15-1 21-14 33-14 11 0 17 5 26 7" stroke="#6b7280" strokeWidth=".8" strokeDasharray="3 2" />
            <path d="M60 90V52M96 90V64" stroke="#64c8e7" strokeWidth=".3" strokeDasharray="1 2" opacity=".6" />
            <text x="64" y="24" fill="#9ca3af" fontSize="4.6" fontFamily="monospace">NDWI = (B03−B08)/(B03+B08)</text>
            <text x="64" y="31" fill="#6b7280" fontSize="4.2" fontFamily="monospace">MNDWI = (B03−B11)/(B03+B11)</text>
            <text x="24" y="101" fill="#6b7280" fontSize="4.4" fontFamily="monospace">0.4</text>
            <text x="134" y="101" fill="#6b7280" fontSize="4.4" fontFamily="monospace">2.0 µm</text>
          </svg>
        </Panel>
        <Panel index="03" title="Understand" caption="Area, exposure, uncertainty">
          <svg viewBox="0 0 160 110" className="h-full w-full" fill="none" aria-hidden="true">
            {Array.from({ length: 12 }).map((_, i) => {
              const x = 24 + (i % 6) * 17;
              const y = 24 + Math.floor(i / 6) * 17;
              const wet = [1, 2, 7, 8, 9, 13].includes(i) ? "new" : [0, 6].includes(i) ? "persistent" : null;
              return <rect key={i} x={x} y={y} width="16" height="16" fill={wet === "new" ? "#22d3ee" : wet === "persistent" ? "#1e40af" : "#141a20"} stroke={wet ? "none" : "#232c35"} strokeWidth=".5" opacity={wet ? 0.9 : 1} />;
            })}
            <path d="M24 70h16M24 75h16M24 80h16" stroke="#fb923c" strokeWidth=".8" />
            <rect x="118" y="24" width="18" height="18" stroke="#fb923c" strokeWidth=".8" strokeDasharray="2 2" />
            <text x="118" y="51" fill="#fb923c" fontSize="4.2" fontFamily="monospace">EXPOSURE</text>
            <text x="24" y="95" fill="#6b7280" fontSize="4.4" fontFamily="monospace">20 m GRID · UTM</text>
            <text x="24" y="103" fill="#6b7280" fontSize="4.4" fontFamily="monospace">98.1% VALID</text>
          </svg>
        </Panel>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] px-4 py-3">
        <span className="mono text-[8px] tracking-[0.16em] text-[#6b7280] uppercase">Sentinel-2 L2A surface reflectance</span>
        <span className="mono text-[8px] tracking-[0.16em] text-[#6b7280] uppercase">No interpolation of missing data</span>
      </div>
    </div>
  );
}

function Panel({ index, title, caption, children }: { index: string; title: string; caption: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-white/[0.07] p-4 last:border-b-0 sm:border-r sm:border-b-0 sm:last:border-r-0">
      <div className="mb-2 flex items-baseline justify-between">
        <span className="mono text-[8px] tracking-[0.16em] text-[#64c8e7]">{index}</span>
        <span className="text-[12px] tracking-[-0.01em] text-[#f5f5f7]">{title}</span>
      </div>
      <div className="h-[110px]">{children}</div>
      <p className="mono mt-1 text-[7.5px] tracking-[0.08em] text-[#6b7280] uppercase">{caption}</p>
    </div>
  );
}
