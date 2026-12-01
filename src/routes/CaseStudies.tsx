import { Link } from "react-router-dom";
import { ArrowUpRight, ExternalLink, Info } from "lucide-react";
import { PageShell } from "@/components/site/PageShell";
import { CompareSlider } from "@/components/landing/CompareSlider";
import { studies } from "@/content/caseStudies";
import { formatArea, formatDate, formatPercent } from "@/lib/utils";
import { Badge } from "@/components/app/ui";

export default function CaseStudies() {
  return (
    <PageShell
      eyebrow="Case studies / Reproducible analyses"
      title={<>Four windows on <br />real flood events.</>}
      intro={
        <p>
          Each comparison below was computed from Sentinel-2 Level-2A surface reflectance with the same flood engine that runs in the workspace, using the scene pairs and parameters listed. The previews are cached so you can inspect them without reprocessing; every number is derived from the raster cell count.
        </p>
      }
      wide
    >
      <div className="flex items-start gap-3 border border-[#64c8e7]/25 bg-[#64c8e7]/[0.035] p-4">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#64c8e7]" />
        <p className="text-[12px] leading-relaxed text-[#9ca3af]">
          <span className="text-[#e5e7eb]">These are self-generated estimates, not official flood maps.</span> Three comparisons passed the 65% valid-coverage quality gate; one is retained deliberately as a rejected acquisition. None has been validated against an independent reference mask or ground observations yet. Read each limitation before citing an extent.
        </p>
      </div>

      <div className="mt-12 space-y-16">
        {studies.map((study, index) => {
          const stats = study.record.stats;
          const unsuitable = study.status === "unsuitable";
          return (
            <article key={study.slug} className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
              <div className="order-2 lg:order-1">
                <CompareSlider
                  before={study.images.before}
                  after={study.images.after}
                  overlay={study.images.mask}
                  overlayVisible={!unsuitable}
                  beforeLabel={`Before · ${formatDate(study.record.before.datetime)}`}
                  afterLabel={`After · ${formatDate(study.record.after.datetime)}`}
                  alt={`${study.shortTitle} flood comparison`}
                  quality={unsuitable ? "Quality gate failed — preview only" : `${study.record.before.id} → ${study.record.after.id}`}
                />
                <p className="mono mt-2 text-[7.5px] tracking-[0.08em] text-[#5b6673] uppercase">
                  True-colour display from B04/B03/B02 · overlay: new water (cyan) and persistent water (blue). Drag to compare.
                </p>
              </div>

              <div className="order-1 lg:order-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="mono text-[8px] tracking-[0.2em] text-[#64c8e7] uppercase">Case {String(index + 1).padStart(2, "0")}</span>
                  <Badge tone={unsuitable ? "danger" : "good"}>{unsuitable ? "Rejected" : "Usable"}</Badge>
                </div>
                <h2 className="mt-3 text-[clamp(1.4rem,2.6vw,1.9rem)] leading-[1.1] tracking-[-0.03em] text-[#f5f5f7]">{study.title}</h2>
                <p className="mono mt-2 text-[8.5px] tracking-[0.1em] text-[#6b7280] uppercase">{study.location} · {study.eventDate}</p>
                <p className="mt-4 text-[12.5px] leading-[1.75] text-[#9ca3af]">{study.summary}</p>

                {!unsuitable ? (
                  <div className="mt-5 grid grid-cols-2 border-t border-l border-white/[0.09]">
                    <Cell label="New water" value={formatArea(stats.newWaterAreaKm2)} accent />
                    <Cell label="Of selected area" value={formatPercent(stats.newWaterFractionOfAoi)} />
                    <Cell label="Persistent water" value={formatArea(stats.persistentAreaKm2)} />
                    <Cell label="Valid coverage" value={formatPercent(stats.validCoverage)} />
                    <Cell label="Index agreement" value={formatPercent(stats.agreement)} />
                    <Cell label="Analysis grid" value={`${study.record.grid.width} × ${study.record.grid.height} px @ ${study.record.grid.pixelSize} m`} />
                  </div>
                ) : (
                  <div className="mt-5 border border-[#f87171]/30 bg-[#f87171]/[0.05] p-4">
                    <p className="mono text-[8px] tracking-[0.12em] text-[#f87171] uppercase">{study.statusNote}</p>
                    <p className="mt-2 text-[11.5px] leading-relaxed text-[#9ca3af]">
                      Cloud / swath loss left only {formatPercent(stats.validCoverage)} of the window usable and {formatPercent(stats.cloudCoverage)} cloud-obscured. No flood extent is claimed. The images document why the quality gate exists.
                    </p>
                  </div>
                )}

                <p className="mt-4 text-[11.5px] leading-[1.75] text-[#7f8a97]">{study.context}</p>

                <div className="mt-4 border-l border-[#fb923c]/35 pl-3">
                  <p className="mono text-[7.5px] tracking-[0.14em] text-[#fb923c] uppercase">Limitations</p>
                  <p className="mt-1.5 text-[10.5px] leading-relaxed text-[#8b96a3]">{study.limitations}</p>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-4">
                  <Link
                    to={`/app?case=${study.slug}`}
                    className="group mono inline-flex h-9 items-center gap-3 border border-[#64c8e7]/45 px-3.5 text-[8px] tracking-[0.14em] text-[#e5e7eb] uppercase transition-colors hover:bg-[#64c8e7]/10"
                  >
                    Open area in workspace
                    <ArrowUpRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </Link>
                  <div className="flex flex-wrap gap-x-3 gap-y-1">
                    {study.references.map(reference => (
                      <a key={reference.url} href={reference.url} target="_blank" rel="noreferrer" className="mono inline-flex items-center gap-1 text-[7.5px] tracking-[0.08em] text-[#6b7280] uppercase underline decoration-white/15 underline-offset-2 hover:text-[#c7d0d9]">
                        {reference.label} <ExternalLink className="h-2 w-2" />
                      </a>
                    ))}
                  </div>
                </div>

                <details className="mt-5 border border-white/[0.08] bg-[#080b0f]">
                  <summary className="mono cursor-pointer px-3 py-2 text-[7.5px] tracking-[0.12em] text-[#8b96a3] uppercase">Reproduction parameters</summary>
                  <dl className="space-y-1.5 border-t border-white/[0.07] px-3 py-2.5 text-[10px]">
                    <Row label="AOI" value={`${study.aoi[0]}, ${study.aoi[1]}, ${study.aoi[2]}, ${study.aoi[3]}`} />
                    <Row label="Before" value={`${study.record.before.id} · ${formatDate(study.record.before.datetime)}`} />
                    <Row label="After" value={`${study.record.after.id} · ${formatDate(study.record.after.datetime)}`} />
                    <Row label="Method" value={`${study.record.settings.method} · NDWI > ${study.record.settings.ndwiThreshold} · MNDWI > ${study.record.settings.mndwiThreshold}`} />
                    <Row label="Filter" value={study.record.settings.denoise ? "3×3 majority" : "none"} />
                    <Row label="Projection" value={`EPSG:${study.record.grid.epsg}`} />
                    <Row label="Sensitivity range" value={`${formatArea(study.record.sensitivity[0].newWaterAreaKm2)} – ${formatArea(study.record.sensitivity[4].newWaterAreaKm2)}`} />
                  </dl>
                </details>
              </div>
            </article>
          );
        })}
      </div>

      <div className="mt-20 border-t border-white/[0.08] pt-8">
        <p className="mono text-[9px] tracking-[0.18em] text-[#6b7280] uppercase">What “usable” means here</p>
        <p className="mt-3 max-w-[760px] text-[12.5px] leading-[1.8] text-[#9ca3af]">
          The gate is a data-quality check, not an accuracy score. A comparison is marked usable when at least 65% of the selected window had valid, cloud-free observations in both acquisitions. This says nothing about whether the water classification is correct — only that there are enough observations to attempt one. Accuracy against an independent reference remains future work.
        </p>
      </div>
    </PageShell>
  );
}

function Cell({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="border-r border-b border-white/[0.09] px-3 py-2.5">
      <p className="mono text-[7px] tracking-[0.1em] text-[#6b7280] uppercase">{label}</p>
      <p className={`mt-1 text-[13px] leading-tight tabular-nums ${accent ? "text-[#22d3ee]" : "text-[#e5e7eb]"}`}>{value}</p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-white/[0.06] pb-1.5 last:border-b-0">
      <dt className="shrink-0 text-[#6b7280]">{label}</dt>
      <dd className="text-right break-words text-[#9ca3af]">{value}</dd>
    </div>
  );
}
