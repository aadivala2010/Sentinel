import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Info, Layers } from "lucide-react";
import { EarthBlaze } from "@/components/ui/earth-blaze";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { CompareSlider } from "@/components/landing/CompareSlider";
import { ProcessFigure } from "@/components/landing/ProcessFigure";
import { Reveal } from "@/components/site/Reveal";
import { featuredStudy } from "@/content/caseStudies";
import { formatArea, formatDate, formatPercent } from "@/lib/utils";

const sources = [
  {
    tag: "Optical imagery",
    name: "Sentinel-2 L2A",
    body: "13-band multispectral surface reflectance at 10–60 m, acquired by ESA's Copernicus programme.",
    href: "https://dataspace.copernicus.eu/",
  },
  {
    tag: "Catalog",
    name: "Earth Search STAC",
    body: "Spatio-temporal search over Cloud-Optimized GeoTIFFs hosted on AWS Open Data.",
    href: "https://github.com/Element84/earth-search",
  },
  {
    tag: "Archive",
    name: "AWS Open Data",
    body: "Public Sentinel-2 L2A COGs queried with HTTP range requests — no full-scene downloads.",
    href: "https://registry.opendata.aws/sentinel-2-l2a-cogs/",
  },
  {
    tag: "Reference",
    name: "NASA OPERA DSWx",
    body: "Dynamic Surface Water eXtent products, used as an independent reference for validation work.",
    href: "https://www.jpl.nasa.gov/go/opera/products/dswx-product-suite/",
  },
  {
    tag: "Basemaps",
    name: "OpenStreetMap",
    body: "Open cartography and mapped infrastructure, under the ODbL licence and community attribution.",
    href: "https://www.openstreetmap.org/",
  },
  {
    tag: "Earth texture",
    name: "NASA Blue Marble",
    body: "Cloud-free global imagery used for the hero visualisation. Public-domain NASA Earth science imagery.",
    href: "https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/",
  },
];

export default function Landing() {
  const [showMask, setShowMask] = useState(true);
  const study = featuredStudy;
  const stats = study.record.stats;

  return (
    <div className="min-h-screen bg-[#050608] text-[#f5f5f7]">
      <SiteNav />

      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative min-h-[100svh] w-full overflow-hidden bg-black" aria-label="SENTINEL — See Earth differently">
        <div className="absolute inset-0">
          <EarthBlaze
            className="!absolute inset-0 h-full w-full"
            style={{ position: "absolute", inset: 0, height: "100%", width: "100%", aspectRatio: "auto" }}
            starCount={1800}
            galaxyBrightness={0.8}
            surfaceBrightness={3}
            illumination={2.2}
            auroraEnabled
            auroraPreview={false}
            interactive
          />
        </div>
        <div className="hero-mask pointer-events-none absolute inset-0 z-[1]" />
        <div className="pointer-events-none absolute inset-0 z-[2] opacity-[0.18] [background:repeating-linear-gradient(0deg,transparent_0,transparent_3px,rgba(0,0,0,.35)_4px)]" />

        <div className="relative z-10 flex min-h-[100svh] flex-col">
          <div className="flex-1" />

          <div className="pointer-events-none px-6 pb-10 md:px-10 md:pb-14">
            <div className="max-w-[780px]">
              <p className="eyebrow reveal delay-2 flex items-center gap-2.5 text-[#c7d0d9]">
                <span className="inline-block h-[3px] w-[3px] rounded-full bg-[var(--accent)]" />
                Earth Observation System
              </p>

              <h1 className="hero-title reveal delay-3 mt-5">
                See Earth
                <br />
                <span className="text-[#f5f5f7]/92">differently.</span>
              </h1>

              <div className="mt-7 max-w-[460px] border-l border-[#64c8e7]/35 pl-4 md:mt-8 md:pl-5">
                <p className="reveal delay-4 text-[15px] leading-relaxed text-[#e5e7eb] md:text-[16px]">
                  Transforming satellite observations into actionable disaster intelligence.
                </p>
                <p className="reveal delay-5 mt-2.5 text-[12.5px] leading-relaxed text-[#9ca3af] md:text-[13px]">
                  SENTINEL analyzes open satellite data to detect environmental changes, map natural disasters and estimate their potential impact.
                </p>
              </div>

              <div className="reveal delay-6 pointer-events-auto mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
                <Link
                  to="/app"
                  className="group inline-flex h-12 items-center justify-between gap-8 bg-[#f5f5f7] px-5 text-[11px] font-medium tracking-[0.14em] text-[#050608] uppercase transition-colors duration-300 hover:bg-[var(--accent)]"
                >
                  Launch SENTINEL
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
                <a href="#science" className="link-underline inline-flex items-center gap-2 py-2 text-[11px] tracking-[0.14em] text-[#d1d5db] uppercase transition-colors hover:text-white">
                  Explore the science
                  <ArrowDown className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>

          <div className="relative z-10 border-t border-white/[0.1] bg-[#050608]/25 backdrop-blur-[2px]">
            <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 px-6 py-4 md:px-10">
              <span className="mono text-[8px] tracking-[0.2em] text-[#9ca3af] uppercase">Open satellite data / Remote sensing</span>
              <span className="mono hidden text-[8px] tracking-[0.2em] text-[#6b7280] uppercase md:block">Sentinel-2 MSI · 10–20 m</span>
              <span className="mono hidden text-[8px] tracking-[0.2em] text-[#6b7280] uppercase lg:block">Free · No account required</span>
              <span className="mono text-[8px] tracking-[0.2em] text-[#9ca3af] uppercase">Earth imagery: NASA Blue Marble</span>
            </div>
          </div>
        </div>

        <a
          href="#science"
          className="absolute bottom-[78px] left-1/2 z-10 hidden -translate-x-1/2 items-center gap-3 text-[#9ca3af] transition-colors hover:text-white md:flex"
          aria-label="Scroll to the science"
        >
          <span className="mono text-[8px] tracking-[0.22em] uppercase">Scroll</span>
          <span className="relative h-10 w-px overflow-hidden bg-white/15">
            <span className="absolute inset-x-0 top-0 h-4 animate-[scroll-line_2.4s_ease-in-out_infinite] bg-[var(--accent)]" />
          </span>
        </a>
      </section>

      {/* ── 01 / From orbit to insight ────────────────────────────────── */}
      <section id="science" className="relative border-t border-white/[0.07] bg-[#050608]">
        <div className="landing-section py-20 md:py-32">
          <div className="grid gap-14 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
            <Reveal>
              <p className="eyebrow">01 / From orbit to insight</p>
              <h2 className="landing-h2 mt-6 max-w-[480px]">
                A changing planet.
                <br />
                A clearer perspective.
              </h2>
              <p className="mt-7 max-w-[420px] text-[14px] leading-[1.8] text-[#9ca3af]">
                SENTINEL connects raw spacecraft observations to a transparent scientific workflow: retrieve the measurement, apply the physics, and report what remains uncertain.
              </p>
              <div className="mt-8 space-y-4">
                {[
                  ["01", "Observe", "Retrieve genuine Earth observation data from satellites."],
                  ["02", "Analyze", "Apply mathematical remote sensing algorithms to identify environmental changes."],
                  ["03", "Understand", "Map potentially affected areas and transform observations into interpretable research outputs."],
                ].map(([n, title, body]) => (
                  <div key={n} className="grid grid-cols-[28px_1fr] gap-3 border-t border-white/[0.07] pt-4">
                    <span className="mono pt-0.5 text-[9px] text-[#64c8e7]">{n}</span>
                    <div>
                      <h3 className="text-[13px] text-[#f5f5f7]">{title}</h3>
                      <p className="mt-1 text-[12px] leading-relaxed text-[#7f8a97]">{body}</p>
                    </div>
                  </div>
                ))}
              </div>
              <Link to="/methodology" className="link-underline mono mt-8 inline-flex items-center gap-2 text-[9px] tracking-[0.18em] text-[#f5f5f7] uppercase">
                Read the methodology <ArrowUpRight className="h-3 w-3" />
              </Link>
            </Reveal>

            <Reveal delay={120} className="self-center">
              <ProcessFigure />
              <p className="mt-4 max-w-[560px] text-[11px] leading-relaxed text-[#6b7280]">
                Reflectance from Sentinel-2 bands B03, B08 and B11 is combined at the native 20 m analysis grid. Clouds, shadows and missing observations are excluded — never inferred as dry land.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── 02 / Benchmark analysis ───────────────────────────────────── */}
      <section className="border-t border-white/[0.07] bg-[#080b0f]">
        <div className="landing-section py-20 md:py-28">
          <Reveal className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <div>
              <p className="eyebrow">02 / Reproducible historical analysis</p>
              <h2 className="landing-h2 mt-6 max-w-[620px]">
                One floodplain.
                <br />
                Two dates. Measured change.
              </h2>
            </div>
            <p className="max-w-[330px] text-[12px] leading-relaxed text-[#9ca3af]">
              Every layer below was calculated from Sentinel-2 surface reflectance by the same flood engine that runs in the workspace. No hand-drawn masks, no synthetic fills.
            </p>
          </Reveal>

          <Reveal delay={100} className="mt-10">
            <CompareSlider
              before={study.images.before}
              after={study.images.after}
              overlay={study.images.mask}
              overlayVisible={showMask}
              beforeLabel={`Before · ${formatDate(study.record.before.datetime)}`}
              afterLabel={`After · ${formatDate(study.record.after.datetime)}`}
              alt="Sindh flood comparison"
              quality={`${study.record.before.id} / ${study.record.after.id}`}
            />
            <div className="mt-4 flex flex-col justify-between gap-4 border-b border-white/[0.09] pb-8 sm:flex-row sm:items-start">
              <div className="flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={() => setShowMask(v => !v)}
                  aria-pressed={showMask}
                  className="mono inline-flex items-center gap-2 border border-white/15 px-3 py-2 text-[8px] tracking-[0.16em] text-[#d1d5db] uppercase transition-colors hover:border-white/35 hover:text-white"
                >
                  <Layers className="h-3 w-3" />
                  Flood extent
                  <span className={`ml-1 h-1.5 w-1.5 rounded-full ${showMask ? "bg-[#22d3ee]" : "bg-[#4b5563]"}`} />
                </button>
                <span className="mono flex items-center gap-1.5 text-[8px] tracking-[0.1em] text-[#6b7280] uppercase">
                  <span className="h-2 w-2 bg-[#22d3ee]" /> New water
                </span>
                <span className="mono flex items-center gap-1.5 text-[8px] tracking-[0.1em] text-[#6b7280] uppercase">
                  <span className="h-2 w-2 bg-[#1e40af]" /> Persistent
                </span>
                <span className="mono flex items-center gap-1.5 text-[8px] tracking-[0.1em] text-[#6b7280] uppercase">
                  <span className="h-2 w-2 bg-[#94a3b8]/50" /> No valid pair
                </span>
              </div>
              <p className="mono text-[8px] tracking-[0.08em] text-[#6b7280] uppercase">Drag the divider · keyboard arrows supported</p>
            </div>
          </Reveal>

          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
            <Reveal>
              <p className="mono text-[8px] tracking-[0.18em] text-[#6b7280] uppercase">Sindh, Pakistan · Manchar Lake margin</p>
              <p className="mt-4 max-w-[460px] text-[13px] leading-[1.8] text-[#9ca3af]">
                The September acquisition captures an irrigation plain that has become continuous surface water. Newly detected water covers roughly half of the 212 km² window; the unflooded desert margin and several raised settlements remain classified as land.
              </p>
              <div className="mt-6 flex items-start gap-2.5 border-l border-[#fb923c]/40 pl-3">
                <Info className="mt-0.5 h-3 w-3 shrink-0 text-[#fb923c]" />
                <p className="text-[10.5px] leading-relaxed text-[#8b96a3]">
                  Sediment-laden shallow water can resemble wet soil. Read the sensitivity range and quality indicators before using any extent figure.
                </p>
              </div>
              <Link
                to={`/app?case=${study.slug}`}
                className="group mt-7 inline-flex h-11 items-center gap-4 border border-white/20 px-4 text-[10px] tracking-[0.16em] uppercase transition-colors hover:border-[var(--accent)]/60 hover:bg-[var(--accent)]/10"
              >
                Explore this analysis
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </Reveal>

            <Reveal delay={120}>
              <div className="grid grid-cols-2 border-t border-l border-white/[0.09]">
                <Stat label="Newly detected water" value={formatArea(stats.newWaterAreaKm2)} sub={`${formatPercent(stats.newWaterFractionOfAoi)} of selected area`} accent />
                <Stat label="Persistent water" value={formatArea(stats.persistentAreaKm2)} sub="Water in both acquisitions" />
                <Stat label="Valid observation coverage" value={formatPercent(stats.validCoverage)} sub={`${formatPercent(stats.cloudCoverage)} cloud-obscured`} />
                <Stat label="Analysis resolution" value={`${study.record.grid.pixelSize} m`} sub="UTM projected grid" />
              </div>
              <div className="flex flex-col gap-2 border border-t-0 border-white/[0.09] px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="mono text-[8px] tracking-[0.12em] text-[#6b7280] uppercase">Threshold sensitivity</span>
                  <span className="mono text-[8px] text-[#9ca3af]">{formatArea(study.record.sensitivity[0].newWaterAreaKm2)} – {formatArea(study.record.sensitivity[4].newWaterAreaKm2)}</span>
                </div>
                <div className="flex h-6 items-end gap-1">
                  {study.record.sensitivity.map(point => {
                    const max = Math.max(...study.record.sensitivity.map(p => p.newWaterAreaKm2));
                    const height = Math.max(8, (point.newWaterAreaKm2 / max) * 100);
                    return <span key={point.offset} title={`${point.offset > 0 ? "+" : ""}${point.offset} threshold — ${formatArea(point.newWaterAreaKm2)}`} className="flex-1 bg-[#64c8e7]/45" style={{ height: `${height}%` }} />;
                  })}
                </div>
                <div className="mono flex justify-between text-[7px] text-[#4b5563] uppercase"><span>−0.2</span><span>Threshold offset</span><span>+0.2</span></div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── 03 / Built on open science ────────────────────────────────── */}
      <section className="border-t border-white/[0.07] bg-[#050608]">
        <div className="landing-section py-20 md:py-32">
          <div className="grid gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-20">
            <Reveal>
              <p className="eyebrow">03 / Built on open science</p>
              <h2 className="landing-h2 mt-6">
                Transparent
                <br />
                by construction.
              </h2>
              <p className="mt-7 max-w-[360px] text-[13px] leading-[1.8] text-[#9ca3af]">
                Public data, published equations, visible uncertainty. SENTINEL is an independent research project — not an official NASA, ESA or Copernicus service, and not affiliated with any emergency authority.
              </p>
              <div className="mt-8 border border-white/[0.09] p-4">
                <p className="mono text-[8px] tracking-[0.16em] text-[#64c8e7] uppercase">Spectral water indices</p>
                <pre className="mono mt-3 overflow-x-auto text-[10px] leading-[1.9] text-[#c7d0d9]">{`NDWI  = (B03 − B08) / (B03 + B08)
MNDWI = (B03 − B11) / (B03 + B11)
water = NDWI > t₁  ∧  MNDWI > t₂`}</pre>
                <p className="mt-3 text-[10px] leading-relaxed text-[#6b7280]">McFeeters (1996); Xu (2006). Surface reflectance, 20 m grid, clouds and shadows excluded.</p>
              </div>
            </Reveal>

            <div className="grid gap-px border border-white/[0.08] bg-white/[0.08] sm:grid-cols-2">
              {sources.map((source, i) => (
                <Reveal key={source.name} delay={i * 60}>
                  <a href={source.href} target="_blank" rel="noreferrer" className="group flex h-full flex-col justify-between gap-6 bg-[#050608] p-5 transition-colors hover:bg-[#0a0d12]">
                    <div className="flex items-start justify-between gap-3">
                      <span className="mono text-[7.5px] tracking-[0.16em] text-[#6b7280] uppercase">{source.tag}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[#4b5563] transition-colors group-hover:text-[#64c8e7]" />
                    </div>
                    <div>
                      <h3 className="text-[13px] text-[#f5f5f7]">{source.name}</h3>
                      <p className="mt-2 text-[11px] leading-relaxed text-[#7f8a97]">{source.body}</p>
                    </div>
                  </a>
                </Reveal>
              ))}
            </div>
          </div>

          <div className="mt-14 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-white/[0.07] pt-6">
            {["No paid APIs", "No AI models", "No fabricated statistics", "Reproducible configuration"].map(item => (
              <span key={item} className="mono flex items-center gap-2 text-[8px] tracking-[0.14em] text-[#6b7280] uppercase">
                <Check className="h-3 w-3 text-[#64c8e7]" /> {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── 04 / Final CTA ───────────────────────────────────────────── */}
      <section className="relative isolate overflow-hidden border-t border-white/[0.07]">
        <img src={study.images.overlay} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-105 object-cover opacity-55" loading="lazy" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#050608_0%,rgba(5,6,8,0.94)_38%,rgba(5,6,8,0.55)_70%,rgba(5,6,8,0.82)_100%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,6,8,0.6),transparent_40%,rgba(5,6,8,0.85))]" />
        <div className="relative mx-auto max-w-[1440px] px-6 py-28 md:px-10 md:py-40">
          <Reveal className="max-w-[680px]">
            <p className="eyebrow">Free · Open data · No account</p>
            <h2 className="landing-h2 mt-6 text-[clamp(2.4rem,5.4vw,4.6rem)]">
              Earth is constantly
              <br />
              changing. Understand how.
            </h2>
            <p className="mt-6 max-w-[420px] text-[13px] leading-relaxed text-[#9ca3af]">
              Draw an area, choose two dates, and run a real multispectral analysis in your browser. Inspect every number and export the result.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-5">
              <Link
                to="/app"
                className="group inline-flex h-12 items-center gap-8 bg-[#f5f5f7] px-5 text-[11px] font-medium tracking-[0.14em] text-[#050608] uppercase transition-colors hover:bg-[var(--accent)]"
              >
                Launch SENTINEL
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link to="/case-studies" className="link-underline mono inline-flex items-center gap-2 text-[9px] tracking-[0.18em] text-[#d1d5db] uppercase">
                View all case studies <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

function Stat({ label, value, sub, accent }: { label: string; value: string; sub: string; accent?: boolean }) {
  return (
    <div className="border-r border-b border-white/[0.09] p-4 sm:p-5">
      <p className="mono text-[7.5px] tracking-[0.14em] text-[#6b7280] uppercase">{label}</p>
      <p className={`mt-3 text-[clamp(1.4rem,2.6vw,2rem)] leading-none tracking-[-0.04em] ${accent ? "text-[#22d3ee]" : "text-[#f5f5f7]"}`}>{value}</p>
      <p className="mt-2 text-[10px] leading-relaxed text-[#6b7280]">{sub}</p>
    </div>
  );
}
