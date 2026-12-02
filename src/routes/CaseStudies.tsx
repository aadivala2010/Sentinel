import { Link } from "react-router-dom";
import { ArrowUpRight, ExternalLink, Info } from "lucide-react";
import { PageShell } from "@/components/site/PageShell";
import { CompareSlider } from "@/components/landing/CompareSlider";
import { studies } from "@/content/caseStudies";
import { formatArea, formatDate, formatPercent } from "@/lib/utils";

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
      <div className="flex items-start gap-3 border-l-[3px] border-[var(--site-water)] bg-[var(--site-water-soft)] p-4">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--site-water)]" />
        <p className="text-[12px] leading-relaxed text-[var(--site-muted)]">
          <span className="text-[var(--site-ink)]">These are self-generated estimates, not official flood maps.</span> Three comparisons passed the 65% valid-coverage quality gate; one is retained deliberately as a rejected acquisition. None has been validated against an independent reference mask or ground observations yet. Read each limitation before citing an extent.
        </p>
      </div>

      <div className="mt-12 space-y-20">
        {studies.map(study => {
          const stats = study.record.stats;
          const unsuitable = study.status === "unsuitable";
          return (
            <article key={study.slug} id={study.slug} className="grid scroll-mt-24 gap-8 border-t border-[var(--site-rule)] pt-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12 lg:pt-10">
              <div>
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
                <p className="mt-3 text-[12px] leading-relaxed text-[var(--site-muted)]">
                  True-colour display from B04/B03/B02 · overlay: new water (cyan) and persistent water (blue). Drag to compare.
                </p>
              </div>

              <div>
                <p className="text-[13px] font-medium text-[var(--site-water)]">{study.location} · {study.eventDate}</p>
                <h2 className="mt-3 text-[clamp(1.8rem,3vw,2.6rem)] leading-[1.1] tracking-[-0.035em] text-[var(--site-ink)]">{study.title}</h2>
                <p className={`mt-2 text-[13px] font-medium ${unsuitable ? "text-[var(--site-warning)]" : "text-[var(--site-good)]"}`}>{unsuitable ? "Rejected acquisition" : "Usable comparison"}</p>
                <p className="mt-4 text-[14px] leading-[1.7] text-[var(--site-muted)]">{study.summary}</p>

                {!unsuitable ? (
                  <div className="mt-6 grid grid-cols-2 border-t border-l border-[var(--site-rule)]">
                    <Cell label="New water" value={formatArea(stats.newWaterAreaKm2)} accent />
                    <Cell label="Valid coverage" value={formatPercent(stats.validCoverage)} />
                  </div>
                ) : (
                  <div className="mt-5 border border-[var(--site-warning)] bg-[#eee5dd] p-4">
                    <p className="text-[13px] font-medium text-[var(--site-warning)]">{study.statusNote}</p>
                    <p className="mt-2 text-[13px] leading-relaxed text-[var(--site-muted)]">
                      Cloud / swath loss left only {formatPercent(stats.validCoverage)} of the window usable and {formatPercent(stats.cloudCoverage)} cloud-obscured. No flood extent is claimed. The images document why the quality gate exists.
                    </p>
                  </div>
                )}

                <p className="mt-4 text-[13px] leading-[1.7] text-[var(--site-muted)]">{study.context}</p>

                <div className="mt-4 border-l border-[var(--site-warning)] pl-3">
                  <p className="text-[12px] font-medium text-[var(--site-warning)]">Limitations</p>
                  <p className="mt-1.5 text-[12px] leading-[1.65] text-[var(--site-muted)]">{study.limitations}</p>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-4">
                  <Link
                    to={`/app?case=${study.slug}`}
                    className="group inline-flex min-h-11 items-center gap-3 border border-[var(--site-water)] px-3.5 text-[12px] text-[var(--site-ink)] transition-colors hover:bg-[var(--site-water-soft)]"
                  >
                    Open area in workspace
                    <ArrowUpRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </Link>
                  <div className="flex flex-wrap gap-x-3 gap-y-1">
                    {study.references.map(reference => (
                      <a key={reference.url} href={reference.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] text-[var(--site-muted)] underline decoration-[var(--site-rule)] underline-offset-2 hover:text-[var(--site-ink)]">
                        {reference.label} <ExternalLink className="h-2 w-2" />
                      </a>
                    ))}
                  </div>
                </div>

                <details className="mt-5 border border-[var(--site-rule)] bg-[var(--site-water-soft)]">
                  <summary className="cursor-pointer px-3 py-3 text-[12px] text-[var(--site-muted)]">Reproduction parameters</summary>
                  <dl className="space-y-1.5 border-t border-[var(--site-rule)] px-3 py-3 text-[11px]">
                    {!unsuitable && <>
                      <Row label="Persistent water" value={formatArea(stats.persistentAreaKm2)} />
                      <Row label="Of selected area" value={formatPercent(stats.newWaterFractionOfAoi)} />
                      <Row label="Index agreement" value={formatPercent(stats.agreement)} />
                    </>}
                    <Row label="AOI" value={`${study.aoi[0]}, ${study.aoi[1]}, ${study.aoi[2]}, ${study.aoi[3]}`} />
                    <Row label="Before" value={`${study.record.before.id} · ${formatDate(study.record.before.datetime)}`} />
                    <Row label="After" value={`${study.record.after.id} · ${formatDate(study.record.after.datetime)}`} />
                    <Row label="Method" value={`${study.record.settings.method} · NDWI > ${study.record.settings.ndwiThreshold} · MNDWI > ${study.record.settings.mndwiThreshold}`} />
                    <Row label="Filter" value={study.record.settings.denoise ? "3×3 majority" : "none"} />
                    <Row label="Projection" value={`EPSG:${study.record.grid.epsg}`} />
                    <Row label="Analysis grid" value={`${study.record.grid.width} × ${study.record.grid.height} px @ ${study.record.grid.pixelSize} m`} />
                    <Row label="Sensitivity range" value={`${formatArea(study.record.sensitivity[0].newWaterAreaKm2)} – ${formatArea(study.record.sensitivity[4].newWaterAreaKm2)}`} />
                  </dl>
                </details>
              </div>
            </article>
          );
        })}
      </div>

      <div className="mt-20 border-t border-[var(--site-rule)] pt-8">
        <p className="text-[14px] font-medium text-[var(--site-ink)]">What “usable” means here</p>
        <p className="mt-3 max-w-[760px] text-[14px] leading-[1.7] text-[var(--site-muted)]">
          The gate is a data-quality check, not an accuracy score. A comparison is marked usable when at least 65% of the selected window had valid, cloud-free observations in both acquisitions. This says nothing about whether the water classification is correct — only that there are enough observations to attempt one. Accuracy against an independent reference remains future work.
        </p>
      </div>
    </PageShell>
  );
}

function Cell({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="border-r border-b border-[var(--site-rule)] px-3 py-2.5">
      <p className="text-[12px] text-[var(--site-muted)]">{label}</p>
      <p className={`mt-1 text-[21px] leading-tight tabular-nums ${accent ? "text-[var(--site-water)]" : "text-[var(--site-ink)]"}`}>{value}</p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-[var(--site-rule)] pb-1.5 last:border-b-0">
      <dt className="shrink-0 text-[var(--site-muted)]">{label}</dt>
      <dd className="text-right break-words text-[var(--site-muted)]">{value}</dd>
    </div>
  );
}
