import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import { PageShell } from "@/components/site/PageShell";
import { ArticleSection, Callout, DataTable } from "@/components/site/Article";
import { featuredStudy } from "@/content/caseStudies";

export default function DataSources() {
  return (
    <PageShell
      wide
      hero={
        <div className="mx-auto max-w-[1440px] px-6 pb-10 pt-14 md:px-10 md:pb-16 md:pt-20">
          <h1 className="text-[clamp(2.5rem,4.6vw,4.2rem)] leading-[1.06] font-medium tracking-[-0.045em]">Where the data comes from</h1>
          <p className="mt-5 max-w-[860px] text-[17px] leading-[1.65] text-[#c7d2d6]">Satellite observations, scene search, image files, and map context come from different public providers. Here is what each one contributes.</p>
          <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(260px,0.7fr)_minmax(0,1.3fr)] lg:gap-12">
            <dl className="divide-y divide-white/15 border-y border-white/15">
              <Provider name="Sentinel-2" source="European Union / ESA" role="Optical satellite observations" />
              <Provider name="Earth Search" source="Element 84" role="Searches scene metadata" />
              <Provider name="AWS Open Data" role="Hosts the image files" />
              <Provider name="OpenStreetMap contributors" role="Map and place context" />
            </dl>
            <div>
              <figure>
                <img src={featuredStudy.images.after} alt="Copernicus Sentinel-2 observation of the selected Sindh case area" width="1200" height="800" loading="eager" className="aspect-[16/9] w-full object-cover" />
                <figcaption className="mt-2 text-[13px] leading-relaxed text-[#aab9c0]">Sindh, Pakistan · Copernicus Sentinel-2 Level-2A, European Union / ESA. <Link to={`/case-studies/${featuredStudy.slug}`} className="text-[#8ee2e4] underline underline-offset-4">View the case</Link></figcaption>
              </figure>
              <p className="mt-6 border-l-2 border-[#fbbf74] pl-4 text-[14px] leading-[1.7] text-[#c7d2d6]">Your browser contacts public services when you use the site. Those providers receive your IP address and request metadata as part of normal web requests.</p>
              <a href="#imagery" className="mt-5 inline-flex min-h-11 items-center text-[14px] text-[#8ee2e4] underline underline-offset-4 hover:text-white">Full attribution and terms</a>
            </div>
          </div>
        </div>
      }
    >
      <ArticleSection id="imagery" index="01" title="Satellite imagery">
        <div className="border border-white/[0.1] bg-[#080b0f] p-4">
          <p className="text-[13px] font-medium text-[#8ee2e4]">Primary observation</p>
          <h3 className="mt-2 text-[16px] text-[#f5f5f7]">Sentinel-2 Level-2A</h3>
          <p className="mt-2 text-[14px] leading-[1.75] text-[#b5c3c8]">
            Multispectral surface reflectance from the Copernicus programme, operated by ESA and the European Union. L2A products are atmospherically corrected and include a Scene Classification Layer.
          </p>
          <dl className="mt-4 grid gap-x-6 gap-y-2 text-[13px] sm:grid-cols-2">
            <Row label="Provider" value="European Union / ESA — Copernicus" />
            <Row label="Collection" value="sentinel-2-l2a" />
            <Row label="Access" value="Free, open, no authentication" />
            <Row label="Licence" value="Copernicus data policy — attribution required" />
            <Row label="Resolution" value="10 m (B02–B04, B08), 20 m (B11, B12, SCL)" />
            <Row label="Revisit" value="5 days with both satellites" />
          </dl>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
            <a href="https://dataspace.copernicus.eu/" target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-1 text-[13px] text-[#8ee2e4] underline underline-offset-2 hover:text-white">Copernicus Data Space <ExternalLink className="h-3 w-3" aria-hidden="true" /></a>
            <a href="https://sentinel.esa.int/web/sentinel/terms-conditions" target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-1 text-[13px] text-[#8ee2e4] underline underline-offset-2 hover:text-white">Legal notice <ExternalLink className="h-3 w-3" aria-hidden="true" /></a>
          </div>
        </div>

        <p>
          Seven assets are requested per acquisition: B02, B03, B04, B08, B11, B12 and SCL. B12 is retained for future analysis; the flood classification uses B03, B08 and B11. They are Cloud-Optimized GeoTIFFs, so the browser fetches the byte ranges covering the selected window rather than the full 100 km tile.
        </p>
      </ArticleSection>

      <ArticleSection id="catalog" index="02" title="Catalog and storage">
        <DataTable
          head={["Service", "Endpoint", "Role", "Terms"]}
          rows={[
            [
              <span key="es">Element 84 Earth Search</span>,
              <code key="url" className="mono text-[12px] text-[#c7d0d9]">earth-search.aws.element84.com/v1</code>,
              "STAC 1.0 search over Sentinel-2 metadata; returns item IDs, dates, cloud cover, tile and asset URLs.",
              <a key="link" href="https://github.com/Element84/earth-search" target="_blank" rel="noreferrer" className="underline decoration-white/20 underline-offset-2 hover:decoration-[#64c8e7]">Open source / public</a>,
            ],
            [
              <span key="aws">AWS Open Data</span>,
              <code key="url" className="mono text-[12px] text-[#c7d0d9]">sentinel-cogs.s3.us-west-2.amazonaws.com</code>,
              "Hosts the public Sentinel-2 L2A COG bucket read via HTTP range requests.",
              <a key="link" href="https://registry.opendata.aws/sentinel-2-l2a-cogs/" target="_blank" rel="noreferrer" className="underline decoration-white/20 underline-offset-2 hover:decoration-[#64c8e7]">Registry entry</a>,
            ],
          ]}
        />
        <Callout title="No tile mirroring">
          SENTINEL does not download, cache or redistribute satellite scenes. Imagery is streamed on demand from the public bucket to the user’s browser. Cached case-study previews are small, derived true-colour renders generated from those public products, included to make the examples inspectable without live processing.
        </Callout>
      </ArticleSection>

      <ArticleSection id="mapping" index="03" title="Basemaps and geocoding">
        <DataTable
          head={["Service", "Used for", "Attribution / terms"]}
          rows={[
            [
              <span key="ofm">OpenFreeMap</span>,
              "Dark and Liberty vector basemaps in the workspace (MapLibre GL).",
              <span key="t">Map data © OpenStreetMap contributors (ODbL). Styles served by OpenFreeMap. <a href="https://openfreemap.org/" target="_blank" rel="noreferrer" className="underline decoration-white/20 underline-offset-2">openfreemap.org</a></span>,
            ],
            [
              <span key="otm">OpenTopoMap</span>,
              "Optional terrain raster basemap.",
              <span key="t">© OpenStreetMap contributors, SRTM · © OpenTopoMap (CC-BY-SA).</span>,
            ],
            [
              <span key="nasa">NASA EOSDIS GIBS</span>,
              "Optional Blue Marble Next Generation historical imagery basemap, for geographic context only.",
              <span key="t">Imagery provided by NASA/GSFC EOSDIS GIBS. The composite is historical and is never used as a scientific analysis input.</span>,
            ],
            [
              <span key="nom">Nominatim</span>,
              "Place-name search that converts a query into a bounding box.",
              <span key="t">© OpenStreetMap contributors. Public instance used under the <a href="https://operations.osmfoundation.org/policies/nominatim/" target="_blank" rel="noreferrer" className="underline decoration-white/20 underline-offset-2">usage policy</a>: explicit searches only, at most one request per second, with short-lived in-session caching.</span>,
            ],
            [
              <span key="ovp">Overpass API</span>,
              "Optional infrastructure-exposure query: roads, buildings, hospitals, schools and bridges inside the area.",
              <span key="t">© OpenStreetMap contributors (ODbL). Public instance, best-effort availability; the app degrades gracefully if it is rate-limiting.</span>,
            ],
          ]}
        />
        <p>
          Mapping data completeness varies enormously by region. A missing hospital in OpenStreetMap is not evidence that no hospital exists. The exposure panel states this explicitly and never converts an intersection into a damage claim. NASA GIBS Blue Marble is an optional historical visual basemap, not input to the flood analysis.
        </p>
      </ArticleSection>

      <ArticleSection id="reference" index="04" title="Reference and validation data">
        <p>
          These sources inform the method and independent evaluation. Copernicus EMSR692 AOI05 is used by the reproducible Thessaly comparison script; NASA OPERA DSWx is planned. No score is published until the script has calculated it against the regenerated mask.
        </p>
        <DataTable
          head={["Source", "Why it is listed", "Status"]}
          rows={[
            [
              <a key="op" href="https://www.jpl.nasa.gov/go/opera/products/dswx-product-suite/" target="_blank" rel="noreferrer" className="underline decoration-white/20 underline-offset-2 hover:decoration-[#64c8e7]">NASA JPL OPERA DSWx</a>,
              "Independent dynamic surface water extent product, intended as the primary comparison mask for precision, recall, F1 and IoU.",
              "Planned — not yet used",
            ],
            [
              <a key="ems" href="https://emergency.copernicus.eu/" target="_blank" rel="noreferrer" className="underline decoration-white/20 underline-offset-2 hover:decoration-[#64c8e7]">Copernicus Emergency Management Service</a>,
              "Event-specific flood delineations for contextual cross-checking of published cases.",
              "EMSR692 AOI05 comparison script prepared",
            ],
            [
              <a key="nasa" href="https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/" target="_blank" rel="noreferrer" className="underline decoration-white/20 underline-offset-2 hover:decoration-[#64c8e7]">NASA Blue Marble</a>,
              "Cloud-free global Earth texture used in the landing-page hero visualisation. Public domain.",
              "Visual only",
            ],
          ]}
        />
      </ArticleSection>

      <ArticleSection id="requests" index="05" title="Requests this app makes">
        <p>
          Transparency about network behaviour matters for a tool that claims to be account-free. When you use SENTINEL, your browser contacts:
        </p>
        <ul className="space-y-2.5">
          {[
            "Earth Search when you search for acquisitions or open a case study.",
            "The AWS Sentinel-2 COG bucket when you run an analysis — one range request stream per band per scene.",
            "Nominatim only when you submit a place search; repeated queries use an in-session cache.",
            "Overpass only when you explicitly request mapped infrastructure exposure.",
            "OpenFreeMap / OpenTopoMap or NASA GIBS for basemap tiles, and this site’s own host for static assets and cached case previews.",
          ].map(item => (
            <li key={item} className="flex gap-3 border-b border-white/[0.06] pb-2.5 last:border-b-0">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#64c8e7]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <p>
          These third-party services see your IP address and request metadata as a normal part of serving content. SENTINEL itself has no analytics, no advertising and no server-side user database. Saved analyses remain in this browser’s local storage and are never uploaded.
        </p>
      </ArticleSection>

      <ArticleSection id="software" index="06" title="Open-source software">
        <DataTable
          head={["Library", "Role", "Licence"]}
          rows={[
            ["geotiff.js", "Decoding Cloud-Optimized GeoTIFF windows in the worker", "MIT"],
            ["proj4js", "WGS 84 ↔ UTM reprojection", "MIT"],
            ["d3-contour", "Marching-squares vectorisation for GeoJSON export", "ISC"],
            ["MapLibre GL JS", "Interactive map and raster overlays", "BSD-3-Clause"],
            ["React / React Router", "Interface and routing", "MIT"],
            ["Tailwind CSS", "Styling system", "MIT"],
            ["Inter / JetBrains Mono", "Typography (self-hosted via Fontsource)", "SIL OFL 1.1"],
            ["Sharp / tsx", "Offline generation of cached case previews (build time only)", "Apache-2.0 / MIT"],
          ]}
        />
        <p>
          The landing-page globe is the supplied EarthBlaze WebGL component, preserved as delivered apart from its texture path. Its shader, aurora, sunlight, reduced-motion handling, WebGL fallback and resource cleanup are unchanged.
        </p>
      </ArticleSection>

      <ArticleSection id="availability" index="07" title="Availability and failure">
        <p>
          Every service above is a public, best-effort dependency. When one is unavailable, SENTINEL reports the failure instead of substituting invented data. Typical outcomes:
        </p>
        <DataTable
          head={["Failure", "What you see"]}
          rows={[
            ["Earth Search unreachable", "“Could not reach the Earth Search catalog.” Retry is offered; no cached item list is fabricated."],
            ["COG range request blocked", "A band-level error after three attempts, with the scene and band named."],
            ["Area outside the scene footprint", "“The selected area falls outside this acquisition’s footprint.”"],
            ["Too much cloud / swath loss", "An insufficient-coverage result; areas are shown but explicitly not usable as a flood map."],
            ["Nominatim rate limit", "A message asking you to wait or draw the area directly."],
            ["Overpass unavailable", "Infrastructure exposure is marked unavailable; the satellite result remains intact."],
          ]}
        />
        <p>
          Attribution text is repeated in exported reports, CSVs, configuration JSON, map PNGs and GeoJSON so derived outputs carry the data provenance with them. For the scientific method behind these sources, see <Link to="/methodology">Methodology</Link>.
        </p>
      </ArticleSection>
    </PageShell>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-white/[0.06] pb-1.5">
      <dt className="text-[12px] text-[#aab9c0]">{label}</dt>
      <dd className="text-[#c7d0d9]">{value}</dd>
    </div>
  );
}

function Provider({ name, source, role }: { name: string; source?: string; role: string }) {
  return (
    <div className="py-4">
      <dt className="text-[19px] font-medium text-[#e9f0f1]">{name}</dt>
      {source && <dd className="mt-0.5 text-[14px] text-[#c7d2d6]">{source}</dd>}
      <dd className="mt-1 text-[13px] text-[#aab9c0]">{role}</dd>
    </div>
  );
}
