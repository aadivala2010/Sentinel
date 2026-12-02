import { Link } from "react-router-dom";
import { PageShell } from "@/components/site/PageShell";
import { ArticleSection, Callout } from "@/components/site/Article";
import { featuredStudy } from "@/content/caseStudies";

export default function About() {
  return (
    <PageShell
      wide
      hero={
        <div className="mx-auto grid max-w-[1440px] gap-8 px-6 pb-10 pt-14 md:px-10 md:pb-16 md:pt-20 lg:grid-cols-[minmax(280px,0.68fr)_minmax(0,1.32fr)] lg:gap-14">
          <div className="flex flex-col justify-between">
            <div>
              <h1 className="max-w-[540px] text-[clamp(2.5rem,4.4vw,4rem)] leading-[1.06] font-medium tracking-[-0.045em]">Why Sentinel exists</h1>
              <p className="mt-6 max-w-[500px] text-[17px] leading-[1.65] text-[#c7d2d6]">Sentinel is an independent project by Aadi Vala. It makes the steps behind a satellite water map visible.</p>
            </div>
            <div className="mt-10 text-[14px] leading-[1.6]">
              <p className="text-[#e9f0f1]">Aadi Vala · Creator</p>
              <a href="https://github.com/aadivala2010" target="_blank" rel="noreferrer" className="mt-1 inline-flex min-h-10 items-center text-[#8ee2e4] underline underline-offset-4 hover:text-white">View public work on GitHub</a>
            </div>
          </div>
          <div>
            <figure>
              <img src={featuredStudy.images.after} alt="Satellite view of the selected Sindh case area during the 2022 floods" width="1200" height="800" loading="eager" className="aspect-[16/9] w-full object-cover" />
              <figcaption className="mt-2 text-[13px] leading-relaxed text-[#aab9c0]">Sindh, Pakistan · 10 September 2022 · Copernicus Sentinel-2 Level-2A. <Link to={`/case-studies/${featuredStudy.slug}`} className="text-[#8ee2e4] underline underline-offset-4">Explore this case</Link></figcaption>
            </figure>
            <div className="mt-8 grid gap-7 border-t border-white/15 pt-7 sm:grid-cols-2">
              <div><h2 className="text-[20px] font-medium">The problem</h2><p className="mt-2 text-[14px] leading-[1.7] text-[#b5c3c8]">A flood map can hide which image, cloud mask, and threshold shaped its outline. Sentinel keeps those choices visible.</p></div>
              <div><h2 className="text-[20px] font-medium">The scope</h2><p className="mt-2 text-[14px] leading-[1.7] text-[#b5c3c8]">It observes surface water in selected areas. It does not forecast floods or assess depth, damage, or danger.</p></div>
            </div>
          </div>
        </div>
      }
    >
      <ArticleSection id="why" index="01" title="Why this exists">
        <p>
          Flood maps are often presented as finished artefacts: a coloured polygon, an area in square kilometres, a headline. The path from a satellite overpass to that polygon is usually invisible. Which scene? Which threshold? What was cloud? What was simply missing? Was the extent validated, or only plausible?
        </p>
        <p>
          SENTINEL makes that path visible. It exposes the scene pair, the indices, the cloud mask, the grid, the threshold sensitivity and the failure cases. It runs the same calculation in the browser that generated the cached examples, so a reader can move from claim to method without asking for a data dump.
        </p>
        <p>
          The project is deliberately small. It analyses optical surface water over modest areas. It does not forecast floods, estimate depth, count affected people or assess damage.
        </p>
      </ArticleSection>

      <ArticleSection id="principles" index="02" title="Principles">
        <div className="space-y-4">
          {[
            ["Real data or nothing", "No synthetic imagery, no fabricated statistics, no placeholder numbers presented as findings. If a service is unavailable or an acquisition is unusable, the interface says so."],
            ["Expose the method", "Equations, band choices, masking rules, projection, grid size and thresholds are documented and exported with every run."],
            ["Uncertainty is part of the result", "Coverage, cloud, index agreement and threshold sensitivity sit beside the area figure — not in a footnote."],
            ["Failure is data", "A rejected acquisition is published as a rejected acquisition. Tuning a failing case until it looks convincing would defeat the purpose."],
            ["Free and accountless", "Public data, open-source components, no subscription, no API key, no tracking. The browser is the processing environment."],
            ["No authority claimed", "SENTINEL is not an official warning service and must not be used as one."],
          ].map(([title, body]) => (
            <div key={title} className="grid gap-2 border-b border-white/[0.07] pb-4 last:border-b-0 sm:grid-cols-[190px_1fr] sm:gap-6">
              <h3 className="text-[13px] text-[#e5e7eb]">{title}</h3>
              <p className="text-[14px] leading-[1.75]">{body}</p>
            </div>
          ))}
        </div>
      </ArticleSection>

      <ArticleSection id="not" index="03" title="What SENTINEL is not">
        <Callout tone="warn" title="Not an emergency service">
          If a flood is happening, follow official guidance from local authorities, national meteorological and hydrological services, and recognised emergency organisations. Do not use this site to decide whether to evacuate, travel or enter an area.
        </Callout>
        <ul className="mt-4 space-y-2.5">
          {[
            "Not affiliated with NASA, ESA, the European Commission, Copernicus, or any emergency management authority.",
            "Not a validated scientific product. No peer-reviewed accuracy assessment has been completed.",
            "Not a flood forecast. It observes surface water at the time of a satellite overpass.",
            "Not a damage or impact assessment. Infrastructure intersections are spatial overlaps, not confirmed harm.",
            "Not a substitute for local knowledge, hydrological modelling or field survey.",
          ].map(item => (
            <li key={item} className="flex gap-3 border-b border-white/[0.06] pb-2.5 last:border-b-0">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#fb923c]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </ArticleSection>

      <ArticleSection id="privacy" index="04" title="Privacy and ethics">
        <p>
          There are no accounts, cookies for advertising, analytics scripts or server-side profiles. Saved analyses and the theme preference live in your browser’s <code className="mono text-[11px] text-[#d1d5db]">localStorage</code>; clearing site data removes them.
        </p>
        <p>
          Running an analysis necessarily contacts public third-party services (Earth Search, the AWS Open Data bucket, basemap tiles, and optionally Nominatim or Overpass). Those services receive your IP address and request metadata as part of normal HTTP. The full request list is on the <Link to="/data-sources#requests">Data Sources</Link> page.
        </p>
        <p>
          Disaster imagery is sensitive. A false positive can stigmatise a place or distort relief decisions; a false negative can hide need. That is why the interface reports coverage and refuses to present an insufficient-coverage run as a flood map. It is also why the project does not publish impact estimates it cannot support.
        </p>
      </ArticleSection>

      <ArticleSection id="accessibility" index="05" title="Accessibility">
        <p>
          The site uses semantic headings, visible focus, keyboard-reachable controls, labelled form fields, high-contrast text, and honours <code className="mono text-[11px] text-[#d1d5db]">prefers-reduced-motion</code> for the hero and page transitions.
        </p>
        <p>
          Honest gaps remain. Drawing an area on the map is pointer-based; a keyboard user can search for a place, enter coordinates, or import a GeoJSON polygon. The map itself is a canvas and exposes limited structure to screen readers, so every map-derived figure is also available in the results table, CSV and report. WebGL availability varies; the landing hero falls back gracefully.
        </p>
      </ArticleSection>

      <ArticleSection id="roadmap" index="06" title="Roadmap">
        <ol className="space-y-3">
          {[
            ["Validation", "Align OPERA DSWx and Copernicus EMS reference masks to the analysis grid and publish precision, recall, F1 and IoU with reproducible code."],
            ["Threshold curves", "Replace the five-point sweep with a continuous sensitivity curve and a decision-oriented summary."],
            ["SAR gap-filling", "Evaluate Sentinel-1 backscatter for cloudy events, with separate validation and explicit false-positive controls."],
            ["Broader case set", "Add arid, tropical and urban floodplains selected before analysis, including further negative results."],
            ["Offline reproducibility", "Provide a command-line runner and pinned scene manifests so cached cases can be regenerated without the browser."],
            ["Accessibility", "Add richer screen-reader descriptions of map layers and a keyboard-operated polygon editor."],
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
        <p className="mt-5 text-[13px] text-[#aab9c0]">
          Items on this list are intentions, not delivered features.
        </p>
      </ArticleSection>

      <ArticleSection id="credits" index="07" title="Credits">
        <p>
          Satellite imagery: Copernicus Sentinel-2, European Union / ESA. Catalog and hosting: Element 84 Earth Search on AWS Open Data. Basemaps: OpenFreeMap and OpenStreetMap contributors. Place search and infrastructure: OpenStreetMap via Nominatim and Overpass. Earth texture: NASA Blue Marble, public domain. The hero renderer is the supplied EarthBlaze component.
        </p>
        <p>
          Created by Aadi Vala as an independent engineering project. See <a href="https://github.com/aadivala2010" target="_blank" rel="noreferrer">Aadi Vala on GitHub</a> for the creator's public work.
        </p>
        <p>
          SENTINEL is an independent project and claims no institutional affiliation. Its limitations are documented on the <Link to="/methodology#limitations">Methodology</Link> page and its computed cases on the <Link to="/case-studies">Case Studies</Link> page.
        </p>
      </ArticleSection>
    </PageShell>
  );
}
