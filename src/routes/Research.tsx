import { Link } from "react-router-dom";
import { PageShell } from "@/components/site/PageShell";
import { ArticleSection, Callout, DataTable, Formula } from "@/components/site/Article";
import { studies } from "@/content/caseStudies";
import { formatArea, formatPercent } from "@/lib/utils";
import thessalyValidation from "@/content/case-studies/thessaly-validation.json";

const validation = thessalyValidation as {
  reference?: string;
  reference_url?: string;
  comparable_area_km2?: number;
  reference_water_area_km2?: number;
  sentinel_water_area_on_common_area_km2?: number;
  area_difference_km2?: number;
  precision?: number;
  recall?: number;
  f1?: number;
  iou?: number;
  coverage_of_selected_area?: number;
};

const rejected = studies.find(study => study.status === "unsuitable");

export default function Research() {
  return (
    <PageShell
      wide
      hero={
        <div className="mx-auto max-w-[1440px] px-6 pb-10 pt-14 md:px-10 md:pb-16 md:pt-20">
          <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-12">
            <div>
              <h1 className="text-[clamp(2.5rem,4.6vw,4.2rem)] leading-[1.06] font-medium tracking-[-0.045em]">Evidence and limits</h1>
              <p className="mt-5 max-w-[800px] text-[17px] leading-[1.65] text-[#c7d2d6]">Four historical windows were processed. Three had enough clear observations to report a result; one was rejected.</p>
            </div>
            <p className="border-l-2 border-[#fbbf74] pl-5 text-[16px] leading-[1.6] text-[#f4c995] lg:self-center">{validation.iou == null ? "Independent accuracy comparison is pending." : "One independent comparison has been calculated. It cannot establish accuracy across other places or seasons."}</p>
          </div>
          <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_210px] lg:gap-12">
            <div className="divide-y divide-white/15 border-y border-white/15">
              {studies.map(study => (
                <Link key={study.slug} to={`/case-studies/${study.slug}`} className="group grid gap-4 py-4 sm:grid-cols-[160px_minmax(0,1fr)] sm:items-center sm:gap-7">
                  <img src={study.images.after} alt="" width="160" height="100" loading="lazy" className="aspect-[8/5] w-full object-cover sm:w-[160px]" />
                  <span className="min-w-0">
                    <strong className="block text-[19px] font-medium text-[#e9f0f1] group-hover:text-[#8ee2e4]">{study.shortTitle}</strong>
                    <span className={`mt-1 block text-[14px] ${study.status === "unsuitable" ? "text-[#f4c995]" : "text-[#aab9c0]"}`}>{study.status === "unsuitable" ? "Rejected: insufficient observation coverage" : "Usable observation · selected area"}</span>
                  </span>
                </Link>
              ))}
            </div>
            <p className="border-t border-white/15 pt-4 text-[14px] leading-[1.7] text-[#b5c3c8]">These are selected observation windows, not complete flood extents. “Usable” describes coverage, not classification accuracy.</p>
          </div>
          <Link to="/case-studies" className="mt-5 inline-flex min-h-11 items-center text-[14px] text-[#8ee2e4] underline underline-offset-4 hover:text-white">Explore the cases</Link>
        </div>
      }
    >
      <ArticleSection id="question" index="01" title="Research question">
        <p>
          Can a transparent, browser-only workflow detect newly inundated surface water from Sentinel-2 L2A with enough rigour to support rapid situational awareness — and where does that claim break down?
        </p>
        <p>
          The working hypothesis is that paired optical water indices on a common projected grid can identify some newly visible surface water, provided both acquisitions have adequate valid-pixel coverage. Cloud, mixed pixels and acquisition timing are expected to limit agreement with independent flood maps.
        </p>
        <p>
          The project treats the second half of that question as seriously as the first. Every case study publishes its scene pair, thresholds, grid, coverage and sensitivity range. One acquisition is retained as an explicit failure because the quality gate rejected it, rather than being tuned until it produced a plausible-looking map.
        </p>
      </ArticleSection>

      <ArticleSection id="computed" index="02" title="What has been computed">
        <p>
          Four historical windows have been processed with the same engine. Three passed the valid-coverage gate. The figures below are computed outputs from Sentinel-2 reflectance; they are not literature values and not official estimates.
        </p>
        <DataTable
          caption="Four selected windows · Sentinel-2 Level-2A · 20 m analysis grid"
          head={["Window", "Status", "Scenes", "New water", "Coverage", "Agreement", "Sensitivity range"]}
          rows={studies.map(study => [
            <span key="name">
              {study.shortTitle}
              <span className="mt-0.5 block text-[13px] text-[#aab9c0]">{study.eventDate}</span>
            </span>,
            <span key="status" className={study.status === "unsuitable" ? "text-[#fb923c]" : "text-[#34d399]"}>
              {study.status === "unsuitable" ? "Rejected" : "Usable"}
            </span>,
            <span key="scenes" className="mono text-[12px]">
              {study.record.before.id}
              <br />→ {study.record.after.id}
            </span>,
            study.status === "unsuitable" ? "Not reported" : formatArea(study.record.stats.newWaterAreaKm2),
            formatPercent(study.record.stats.validCoverage),
            study.status === "unsuitable" ? "Not reported" : formatPercent(study.record.stats.agreement),
            study.status === "unsuitable" ? "Not reported" : `${formatArea(study.record.sensitivity[0].newWaterAreaKm2)} – ${formatArea(study.record.sensitivity[4].newWaterAreaKm2)}`,
          ])}
        />
        <p>
          “Agreement” is the fraction of comparable per-date decisions on which NDWI and MNDWI agree. It is an internal consistency check between two indices, <em>not</em> an accuracy metric. A high value does not mean the classification matches reality.
        </p>

        {rejected && (
          <Callout tone="warn" title="A negative result kept on the record">
            The Emilia-Romagna window returned only {formatPercent(rejected.record.stats.validCoverage)} valid paired coverage and {formatPercent(rejected.record.stats.cloudCoverage)} cloud. It is published as a rejected run. Reporting it prevents survivorship bias in the case selection and shows that the quality gate is applied before interpretation.
          </Callout>
        )}
      </ArticleSection>

      <ArticleSection id="claims" index="03" title="Claims, carefully bounded">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="border border-[#34d399]/25 bg-[#34d399]/[0.035] p-4">
            <p className="text-[14px] font-medium text-[#34d399]">Supported by this work</p>
            <ul className="mt-3 space-y-2 text-[14px] leading-relaxed">
              <li>Two-date NDWI/MNDWI classification can be run end to end in a browser on public COGs, without a server-side processing account.</li>
              <li>The computed new-water area is reproducible from the published scene pair and settings, subject to archive availability.</li>
              <li>Threshold choice materially changes the extent; the sensitivity band makes that dependence visible.</li>
              <li>Cloud and swath gaps can render an otherwise important event unusable, and a coverage gate detects that.</li>
            </ul>
          </div>
          <div className="border border-[#fb923c]/25 bg-[#fb923c]/[0.035] p-4">
            <p className="text-[14px] font-medium text-[#fb923c]">Not supported</p>
            <ul className="mt-3 space-y-2 text-[14px] leading-relaxed">
              <li>That the detected extent is correct across events. {validation.iou == null ? "The independent comparison has not been calculated yet." : "The single-event comparison cannot establish general accuracy."}</li>
              <li>That the area equals the peak flood, the inundation depth, or the number of affected people.</li>
              <li>That infrastructure shown as intersecting water is damaged or impassable.</li>
              <li>That performance generalises beyond the four inspected windows.</li>
            </ul>
          </div>
        </div>
      </ArticleSection>

      <ArticleSection id="evaluation" index="04" title="Independent reference comparison">
        <p>
          The Thessaly comparison uses the public Copernicus EMSR692 AOI05 flood delineation acquired on 10 September 2023 at 09:15, about 15 minutes before SENTINEL's after scene. The reproducible script aligns EMS polygons to the 20 m analysis grid and excludes EMS flood traces, unmapped areas and places outside the reference image footprint.
        </p>
        {validation.iou != null ? (
          <DataTable head={["Metric", "Common-grid result"]} rows={[
            ["Comparable area", formatArea(validation.comparable_area_km2 ?? 0)],
            ["Precision", formatPercent(validation.precision ?? 0)],
            ["Recall", formatPercent(validation.recall ?? 0)],
            ["F1", formatPercent(validation.f1 ?? 0)],
            ["Intersection over Union", formatPercent(validation.iou)],
            ["Area difference (SENTINEL − EMS)", `${(validation.area_difference_km2 ?? 0).toFixed(2)} km²`],
            ["Reference coverage of selected area", formatPercent(validation.coverage_of_selected_area ?? 0)],
          ]} />
        ) : (
          <Callout tone="warn" title="Comparison awaiting calculation">
            The comparison code and source are prepared, but no score is published until <code>python scripts/validate-thessaly.py</code> is run on the regenerated cached mask. No validation metric is inferred from internal NDWI/MNDWI agreement.
          </Callout>
        )}
        <Formula caption="Class 1 = flood water; negative class = land within the common valid mask.">{`precision = TP / (TP + FP)
recall    = TP / (TP + FN)
F1        = 2 × precision × recall / (precision + recall)
IoU       = TP / (TP + FP + FN)`}</Formula>
        <p>
          <a href="https://mapping.emergency.copernicus.eu/activations/EMSR692/" target="_blank" rel="noreferrer">Inspect the independent EMS activation</a>. A single event cannot establish accuracy across other landscapes or seasons. Further comparison against NASA OPERA DSWx and more event-specific EMS masks remains future work.
        </p>
        <p>
          A reference product is not ground truth either. OPERA DSWx and Copernicus EMS have their own resolution, latency, masking and error characteristics. Any score is inter-product agreement, not absolute correctness.
        </p>
      </ArticleSection>

      <ArticleSection id="observations" index="05" title="Observations from the case set">
        <p>
          Several practical patterns emerged while building the cases. They are qualitative observations from four windows, not general findings.
        </p>
        <ul className="space-y-2.5">
          {[
            "Coverage, not cloud cover alone, determines usability. The Romagna scene had a low reported tile cloud percentage but only 17.7% valid paired coverage inside the window because of swath-edge gaps and cloud in the specific area.",
            "The combined NDWI ∧ MNDWI rule is conservative on sediment-rich water. In the Guaíba window, persistent water dominates and newly detected water is a comparatively small increment; relaxing the threshold increases the new-water area by roughly a third.",
            "A majority filter changes the visual character more than the total area. It removes speckle but also narrows channels, which matters for linear infrastructure.",
            "Acquisition timing is a larger source of uncertainty than the index maths. A clear image one week after the peak can understate the maximum extent substantially.",
          ].map(item => (
            <li key={item} className="flex gap-3 border-b border-white/[0.06] pb-2.5 last:border-b-0">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#64c8e7]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </ArticleSection>

      <ArticleSection id="next" index="06" title="Next steps">
        <ol className="space-y-3">
          {[
            ["Complete reference comparisons", "Run the prepared Thessaly EMS comparison, inspect its errors, then add OPERA DSWx and more event-specific EMS masks with the same valid-area rules."],
            ["Expand the case set", "Add events across biomes and seasons, including at least one arid river, one tropical delta and one urban floodplain, selected before running the analysis."],
            ["Quantify sensitivity properly", "Replace the five-point threshold sweep with a full curve and report the range that would change a decision, not just the range of areas."],
            ["Test SAR fusion", "Optical-only analysis fails under cloud. Sentinel-1 backscatter could fill gaps, but only with a separately validated method and explicit false-positive controls."],
            ["Document operational latency", "Measure time from acquisition to usable result on realistic connections, including range-request and decoding costs."],
          ].map(([title, body], i) => (
            <li key={title} className="flex gap-4 border-b border-white/[0.07] pb-3 last:border-b-0">
              <span className="shrink-0 pt-0.5 text-[13px] text-[#8ee2e4]">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <p className="text-[13px] text-[#e5e7eb]">{title}</p>
                <p className="mt-1 text-[14px] leading-[1.7]">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </ArticleSection>

      <ArticleSection id="reproduce" index="07" title="Inspect and reproduce">
        <p>
          The case pages list scene identifiers, acquisition times, thresholds, filter choice, projection and sensitivity ranges. The workspace accepts the same parameters and can export a complete configuration. If a result cannot be regenerated from those inputs, that is a defect worth reporting.
        </p>
        <p>
          The experiment uses Sentinel-2 MSI Level-2A green, near-infrared and shortwave-infrared reflectance, with the scene classification layer for cloud and missing-pixel rejection. The published cases use zero NDWI/MNDWI thresholds, a 3 × 3 majority filter and a 20 m requested grid; the five-point threshold sweep exposes parameter dependence. Reproduce a case with <code>npm run cases</code>, then run the documented Thessaly comparison script to calculate common-grid agreement.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link to="/case-studies" className="inline-flex min-h-11 items-center border border-[#41c6ce]/60 px-4 text-[14px] text-[#e9f0f1] hover:bg-[#41c6ce]/10">Review the cases</Link>
          <Link to="/methodology" className="inline-flex min-h-11 items-center border border-white/15 px-4 text-[14px] text-[#b5c3c8] hover:text-white">Read the method</Link>
          <Link to="/data-sources" className="inline-flex min-h-11 items-center border border-white/15 px-4 text-[14px] text-[#b5c3c8] hover:text-white">Check the sources</Link>
        </div>
      </ArticleSection>
    </PageShell>
  );
}
