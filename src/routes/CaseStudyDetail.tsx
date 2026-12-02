import { Link, useParams } from "react-router-dom";
import { ArrowUpRight, ExternalLink, Info } from "lucide-react";
import { PageShell } from "@/components/site/PageShell";
import { CompareSlider } from "@/components/landing/CompareSlider";
import { studies } from "@/content/caseStudies";
import { formatArea, formatDate, formatPercent } from "@/lib/utils";
import { Badge } from "@/components/app/ui";
import NotFound from "./NotFound";

export default function CaseStudyDetail() {
  const { slug } = useParams();
  const study = studies.find(item => item.slug === slug);
  if (!study) return <NotFound />;
  const stats = study.record.stats;
  const unsuitable = study.status === "unsuitable";

  return (
    <PageShell
      hero={
        <div className="mx-auto max-w-[1440px] px-6 pt-10 md:px-10 md:pt-14">
          <Link to="/case-studies" className="inline-flex min-h-10 items-center text-[14px] text-[#8ee2e4] underline underline-offset-4 hover:text-white">All cases</Link>
          <h1 className="mt-4 text-[clamp(2.5rem,5vw,4.4rem)] leading-[1.05] font-medium tracking-[-0.045em]">{study.shortTitle}</h1>
          <p className="mt-3 text-[16px] text-[#b5c3c8]">{study.eventDate} · Two Sentinel-2 observations of one selected area</p>
          <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(270px,0.6fr)] lg:gap-10">
            <div>
              <CompareSlider
                before={study.images.before}
                after={study.images.after}
                overlayVisible={false}
                beforeLabel={`Before · ${formatDate(study.record.before.datetime)}`}
                afterLabel={`After · ${formatDate(study.record.after.datetime)}`}
                alt={`${study.shortTitle} satellite comparison`}
              />
              <p className="mt-3 text-[13px] leading-relaxed text-[#aab9c0]">Drag or use arrow keys to compare this selected area. Imagery: Copernicus Sentinel-2 Level-2A, European Union / ESA.</p>
            </div>
            <div className="flex flex-col justify-center">
              <h2 className="text-[26px] font-medium tracking-[-0.025em]">{unsuitable ? "Why this run was rejected" : "What changed"}</h2>
              <p className="mt-4 text-[16px] leading-[1.7] text-[#c7d2d6]">{unsuitable ? study.statusNote : `Newly visible surface water appeared in the later observation of this selected ${study.location} window.`}</p>
              <div className="mt-6 border-l-2 border-[#fbbf74] pl-4 text-[14px] leading-[1.65] text-[#f4c995]">{unsuitable ? "Too little of this area was visible on both dates to report an extent." : "This selected window is not the full flood extent. The classification has not been independently validated."}</div>
              <nav aria-label="Case study sections" className="mt-8 grid gap-1 border-t border-white/15 pt-3 text-[15px]">
                <a href="#details" className="min-h-11 py-2 text-[#8ee2e4] hover:text-white">{unsuitable ? "See the coverage" : "See the result"}</a>
                <a href="#reproduction" className="min-h-11 py-2 text-[#c7d2d6] hover:text-white">Inspect the method</a>
                <a href="#sources" className="min-h-11 py-2 text-[#c7d2d6] hover:text-white">Check the source images</a>
              </nav>
            </div>
          </div>
        </div>
      }
      wide
    >
      <div className="flex items-start gap-3 border border-[#64c8e7]/25 bg-[#64c8e7]/[0.035] p-4">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#64c8e7]" aria-hidden="true" />
        <p className="text-[14px] leading-relaxed text-[#b5c3c8]">
          <span className="text-[#e9f0f1]">This is a self-generated analysis, not an official flood map.</span> It describes only the selected area and has not been validated against an independent reference mask or ground observations.
        </p>
      </div>

      <div className="mt-8">
        <article id="details" className="scroll-mt-28 border-t border-white/[0.12] pt-8 lg:pt-10">
          <div className="max-w-[900px]">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={unsuitable ? "danger" : "good"}>{unsuitable ? "Rejected" : "Usable"}</Badge>
            </div>
            <h2 className="mt-3 text-[clamp(1.6rem,2.6vw,2.2rem)] leading-[1.1] tracking-[-0.03em] text-[#f5f5f7]">{unsuitable ? "Why no extent is reported" : "The measured result"}</h2>
            <p className="mt-2 text-[14px] text-[#aab9c0]">{study.location} · {study.eventDate}</p>
            <p className="mt-4 text-[16px] leading-[1.7] text-[#b5c3c8]">{study.summary}</p>

            {!unsuitable ? (
              <dl className="mt-6 grid gap-x-8 border-t border-white/15 sm:grid-cols-2">
                <Fact label="Newly visible water" value={formatArea(stats.newWaterAreaKm2)} />
                <Fact label="Of selected area" value={formatPercent(stats.newWaterFractionOfAoi)} />
                <Fact label="Persistent water" value={formatArea(stats.persistentAreaKm2)} />
                <Fact label="Usable observation coverage" value={formatPercent(stats.validCoverage)} />
              </dl>
            ) : (
              <div className="mt-5 border border-[#f87171]/30 bg-[#f87171]/[0.05] p-4">
                <p className="text-[14px] font-medium text-[#f4c995]">{study.statusNote}</p>
                <p className="mt-2 text-[14px] leading-relaxed text-[#b5c3c8]">
                  Cloud / swath loss left only {formatPercent(stats.validCoverage)} of the window usable and {formatPercent(stats.cloudCoverage)} cloud-obscured. No flood extent is claimed. The images document why the quality gate exists.
                </p>
              </div>
            )}

            <p className="mt-4 text-[14px] leading-[1.7] text-[#b5c3c8]">{study.context}</p>

            <div className="mt-4 border-l border-[#fb923c]/35 pl-3">
              <p className="text-[14px] font-medium text-[#f4c995]">Limitations</p>
              <p className="mt-1.5 text-[14px] leading-[1.65] text-[#b5c3c8]">{study.limitations}</p>
            </div>

            <details id="reproduction" className="mt-7 scroll-mt-28 border border-white/[0.08] bg-[#080b0f]">
              <summary className="cursor-pointer px-4 py-3 text-[14px] text-[#e9f0f1]">Reproduction parameters</summary>
              <dl className="space-y-2 border-t border-white/[0.07] px-4 py-4 text-[13px]">
                <Row label="AOI" value={`${study.aoi[0]}, ${study.aoi[1]}, ${study.aoi[2]}, ${study.aoi[3]}`} />
                <Row label="Before" value={`${study.record.before.id} · ${formatDate(study.record.before.datetime)}`} />
                <Row label="After" value={`${study.record.after.id} · ${formatDate(study.record.after.datetime)}`} />
                <Row label="Method" value={`${study.record.settings.method} · NDWI > ${study.record.settings.ndwiThreshold} · MNDWI > ${study.record.settings.mndwiThreshold}`} />
                <Row label="Filter" value={study.record.settings.denoise ? "3×3 majority" : "none"} />
                <Row label="Projection" value={`EPSG:${study.record.grid.epsg}`} />
                <Row label="Analysis grid" value={`${study.record.grid.width} × ${study.record.grid.height} at ${study.record.grid.pixelSize} m`} />
                {!unsuitable && <Row label="Index agreement" value={formatPercent(stats.agreement)} />}
                {!unsuitable && <Row label="Sensitivity range" value={`${formatArea(study.record.sensitivity[0].newWaterAreaKm2)} – ${formatArea(study.record.sensitivity[4].newWaterAreaKm2)}`} />}
              </dl>
            </details>

            <div id="sources" className="mt-9 scroll-mt-28 border-t border-white/15 pt-7">
              <h3 className="text-[20px] font-medium">Source images and references</h3>
              <p className="mt-2 text-[14px] leading-[1.7] text-[#b5c3c8]">The preview images are cached true-colour renders from the named public Sentinel-2 scenes.</p>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
                <a href={study.images.before} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center text-[14px] text-[#8ee2e4] underline underline-offset-4">Before image</a>
                <a href={study.images.after} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center text-[14px] text-[#8ee2e4] underline underline-offset-4">After image</a>
                {study.references.map(reference => (
                  <a key={reference.url} href={reference.url} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-1 text-[13px] text-[#8ee2e4] underline decoration-white/15 underline-offset-2 hover:text-white">
                    {reference.label} <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                ))}
              </div>
              <Link to={`/app?case=${study.slug}`} className="group mt-5 inline-flex min-h-11 items-center gap-3 border border-[#41c6ce]/60 px-4 text-[14px] text-[#e9f0f1] transition-colors hover:bg-[#41c6ce]/10">
                Open this area in the workspace
                <ArrowUpRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </article>
      </div>

      <div className="mt-20 border-t border-white/[0.08] pt-8">
        <h2 className="text-[20px] font-medium text-[#e9f0f1]">What “usable” means here</h2>
        <p className="mt-3 max-w-[760px] text-[14px] leading-[1.7] text-[#aab4bf]">
          The gate is a data-quality check, not an accuracy score. A comparison is marked usable when at least 65% of the selected window had valid, cloud-free observations in both acquisitions. This says nothing about whether the water classification is correct — only that there are enough observations to attempt one. Accuracy against an independent reference remains future work.
        </p>
      </div>
    </PageShell>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 border-b border-white/15 py-4">
      <dt className="text-[13px] text-[#aab9c0]">{label}</dt>
      <dd className="mt-1 break-words text-[17px] leading-snug text-[#e9f0f1] tabular-nums">{value}</dd>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-white/[0.06] pb-1.5 last:border-b-0">
      <dt className="shrink-0 text-[#aab9c0]">{label}</dt>
      <dd className="text-right break-words text-[#c7d2d6]">{value}</dd>
    </div>
  );
}
