import { Link } from "react-router-dom";
import { PageShell } from "@/components/site/PageShell";
import { ArticleSection, Callout, DataTable, Formula } from "@/components/site/Article";
import { featuredStudy } from "@/content/caseStudies";
import { formatArea, formatPercent } from "@/lib/utils";

export default function Methodology() {
  return (
    <PageShell
      wide
      hero={
        <div className="mx-auto max-w-[1440px] px-6 pb-10 pt-14 md:px-10 md:pb-16 md:pt-20">
          <h1 className="max-w-[1080px] text-[clamp(2.5rem,4.6vw,4.2rem)] leading-[1.06] font-medium tracking-[-0.045em]">How Sentinel measures new surface water</h1>
          <p className="mt-5 max-w-[820px] text-[17px] leading-[1.65] text-[#c7d2d6]">It compares two optical satellite observations of the same area. Cloud and missing pixels are excluded before water is counted.</p>
          <ol className="mt-10 divide-y divide-white/15 border-y border-white/15 lg:grid lg:grid-cols-4 lg:divide-x lg:divide-y-0">
            <li className="py-5 lg:pr-5">
              <p className="text-[15px] font-medium"><span className="mr-2 text-[#8ee2e4]">1.</span> Choose two images</p>
              <div className="mt-4 grid grid-cols-2 gap-1">
                <img src={featuredStudy.images.before} alt="Sindh before observation" width="300" height="180" loading="eager" className="aspect-[4/3] w-full object-cover" />
                <img src={featuredStudy.images.after} alt="Sindh after observation" width="300" height="180" loading="eager" className="aspect-[4/3] w-full object-cover" />
              </div>
              <p className="mt-3 text-[13px] leading-relaxed text-[#aab9c0]">The same selected Sindh area, before and during the 2022 floods.</p>
            </li>
            <li className="py-5 lg:px-5">
              <p className="text-[15px] font-medium"><span className="mr-2 text-[#8ee2e4]">2.</span> Check what is visible</p>
              <div className="mt-7 text-[33px] leading-none font-medium tabular-nums">{formatPercent(featuredStudy.record.stats.validCoverage)}</div>
              <div className="mt-4 h-2 bg-white/15"><div className="h-full bg-[#41c6ce]" style={{ width: `${featuredStudy.record.stats.validCoverage * 100}%` }} /></div>
              <p className="mt-3 text-[13px] leading-relaxed text-[#aab9c0]">Usable coverage in this selected case. Missing and cloudy cells are not treated as land.</p>
            </li>
            <li className="py-5 lg:px-5">
              <p className="text-[15px] font-medium"><span className="mr-2 text-[#8ee2e4]">3.</span> Compare water</p>
              <img src={featuredStudy.images.overlay} alt="Sindh satellite image with computed water classes overlaid" width="300" height="180" loading="lazy" className="mt-4 aspect-[8/5] w-full object-cover" />
              <p className="mt-3 text-[13px] leading-relaxed text-[#aab9c0]">The same water rule is applied to both dates on one grid.</p>
            </li>
            <li className="py-5 lg:pl-5">
              <p className="text-[15px] font-medium"><span className="mr-2 text-[#8ee2e4]">4.</span> Count observed cells</p>
              <div className="mt-7 text-[33px] leading-none font-medium text-[#8ee2e4] tabular-nums">{formatArea(featuredStudy.record.stats.newWaterAreaKm2)}</div>
              <p className="mt-4 text-[13px] leading-relaxed text-[#aab9c0]">Newly classified water in this selected Sindh window. This is not the full flood extent.</p>
            </li>
          </ol>
          <p className="mt-6 max-w-[970px] border-l-2 border-[#fbbf74] pl-4 text-[14px] leading-[1.65] text-[#f4c995]">A detected water pixel is a spectral observation. It does not establish flood depth, damage, or danger. The technical choices and failure cases are documented below.</p>
        </div>
      }
    >
      <ArticleSection id="overview" index="01" title="Pipeline overview">
        <p>
          The workspace performs five steps. Each step is deterministic: given the same scene identifiers, area of interest and settings, it produces the same result.
        </p>
        <ol className="space-y-3">
          {[
            ["Search", "A spatio-temporal STAC query returns Sentinel-2 L2A items intersecting the area, filtered by cloud cover and date. Only metadata is transferred at this stage."],
            ["Grid", "The area is projected into its local UTM zone and sampled on a north-up grid at 20 m (or the chosen resolution)."],
            ["Read", "Seven assets — B02, B03, B04, B08, B11, B12 and SCL — are read from Cloud-Optimized GeoTIFFs with HTTP range requests, one window per asset."],
            ["Classify", "NDWI and MNDWI are computed per pixel, masked with SCL, thresholded, and compared across dates."],
            ["Report", "Areas are summed from projected cells; reliability, agreement, threshold sensitivity and exports are produced."],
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
        <Callout title="What runs where">
          STAC metadata queries run on the main thread. Band decoding, reprojection, index maths and classification run in a dedicated Web Worker, so the interface stays responsive. No imagery is sent to a server we control — the browser fetches it directly from the public archive.
        </Callout>
      </ArticleSection>

      <ArticleSection id="data" index="02" title="Input data">
        <p>
          The input is <strong className="text-[#e5e7eb]">Sentinel-2 Level-2A (L2A)</strong> surface reflectance: bottom-of-atmosphere corrected, orthorectified, 100 km × 100 km tiles. L2A is used rather than L1C because the indices assume surface reflectance and the SCL layer provides a per-pixel scene classification.
        </p>
        <DataTable
          head={["Band", "Name", "Native resolution", "Role"]}
          rows={[
            ["B02", "Blue (490 nm)", "10 m", "True-colour preview"],
            ["B03", "Green (560 nm)", "10 m", "NDWI / MNDWI numerator"],
            ["B04", "Red (665 nm)", "10 m", "True-colour preview"],
            ["B08", "NIR (842 nm)", "10 m", "NDWI denominator"],
            ["B11", "SWIR 1 (1610 nm)", "20 m", "MNDWI denominator"],
            ["B12", "SWIR 2 (2190 nm)", "20 m", "Retained for future analysis modules"],
            ["SCL", "Scene classification", "20 m", "Cloud / shadow / no-data mask"],
          ]}
        />
        <p>
          Reflectance is converted from stored integers with the product scale factor. Earth Search items that report <code className="mono text-[11px] text-[#d1d5db]">earthsearch:boa_offset_applied = true</code> need only <code className="mono text-[11px] text-[#d1d5db]">DN × 0.0001</code>. For older products without the offset applied, the pipeline subtracts the −1000 BOA offset before scaling. A physical range check rejects implausible values.
        </p>
        <p>
          All bands are sampled onto the analysis grid: bilinear resampling for reflectance, nearest-neighbour for SCL so class codes are never blended. The 10 m and 20 m source bands are aligned by geographic coordinates before comparison. A coarser analysis grid is reported at its effective cell size, never as native resolution.
        </p>
      </ArticleSection>

      <ArticleSection id="grid" index="03" title="Grid and projection">
        <p>
          Areas are computed in a projected coordinate system, not in degrees. The centre of the area selects a UTM zone (WGS 84 / UTM, EPSG:326xx north or 327xx south), the area is projected, and a north-up grid is fitted to its bounding box.
        </p>
        <Formula caption="Effective resolution is the larger of the requested pixel size and the size needed to keep the grid within the configured limit (default 1,400 px per side).">{`grid_extent = bbox projected to UTM
pixel_size = max(requested, ceil(max(span_x, span_y) / max_grid))
width  = round(span_x / pixel_size)
height = round(span_y / pixel_size)`}</Formula>
        <p>
          A pixel is counted only if its centre falls inside the area of interest, tested in projected space with a ray-casting point-in-polygon test that honours holes. This is why the reported area is slightly less than the spherical area of the drawn polygon: pixels are attributed whole, never split.
        </p>
        <Callout title="Why not pixels-in-degrees?">
          A degree of longitude shrinks with latitude. Summing degree-based cells would overstate area away from the equator. UTM keeps cells close to square metres across the analysis window; at the scale of a 10–15 km window the distortion is small and is not separately corrected.
        </Callout>
      </ArticleSection>

      <ArticleSection id="indices" index="04" title="Water indices">
        <Formula caption="McFeeters (1996) for NDWI; Xu (2006) for MNDWI. Both are normalised differences, so they are dimensionless and lie between −1 and +1 where the denominator is non-zero.">{`NDWI  = (B03 − B08) / (B03 + B08)
MNDWI = (B03 − B11) / (B03 + B11)

water_default = (NDWI > 0) AND (MNDWI > 0)`}</Formula>
        <p>
          NDWI exploits the contrast between green reflectance and near-infrared absorption by water. MNDWI replaces NIR with shortwave-infrared, which is strongly absorbed by water but reflected by built-up surfaces; it is often less confused by settlements. Requiring both indices to agree is deliberately conservative.
        </p>
        <p>
          The default thresholds are zero. The workspace allows −0.5 to +0.5 for each index, and the result panel recomputes the new-water area at offsets of −0.2, −0.1, 0, +0.1 and +0.2. This sensitivity band is not a confidence interval; it shows how strongly the answer depends on a subjective threshold.
        </p>
        <Callout tone="warn" title="Known confusion">
          Sediment-rich shallow water can lower NDWI and resemble wet soil. Wet vegetation, irrigated fields, dark rooftops and cast shadows can also cross the threshold. A detected water pixel is a spectral statement, not a hydrological or damage statement.
        </Callout>
      </ArticleSection>

      <ArticleSection id="masking" index="05" title="Clouds, shadows and missing data">
        <p>
          The Sentinel-2 Scene Classification Layer labels each 20 m cell. SENTINEL treats the following classes as unusable. No interpolation, gap filling or “probable dry land” substitution is performed.
        </p>
        <DataTable
          head={["SCL value", "Class", "Treatment"]}
          rows={[
            ["0", "No data", "Invalid"],
            ["1", "Saturated / defective", "Invalid"],
            ["2", "Dark area / cast shadow", "Invalid"],
            ["3", "Cloud shadow", "Invalid + counted as cloud"],
            ["4", "Vegetation", "Valid"],
            ["5", "Not vegetated", "Valid"],
            ["6", "Water", "Valid"],
            ["7", "Unclassified", "Valid"],
            ["8", "Cloud, medium probability", "Invalid + counted as cloud"],
            ["9", "Cloud, high probability", "Invalid + counted as cloud"],
            ["10", "Thin cirrus", "Invalid + counted as cloud"],
            ["11", "Snow / ice", "Invalid + counted as cloud"],
          ]}
        />
        <p>
          A pixel is analysed only when both acquisitions are valid at that location. If either date is cloudy or missing, the cell is assigned to the “insufficient observation” class and excluded from every area total except the selected and unknown areas. This is why valid plus insufficient equals the selected area; the cloud figure is a subset of the insufficient area and must not be added to it.
        </p>
      </ArticleSection>

      <ArticleSection id="classification" index="06" title="Temporal classification">
        <p>
          Each valid cell is classified from its before/after water state:
        </p>
        <DataTable
          head={["Before", "After", "Class", "Meaning"]}
          rows={[
            ["Dry", "Water", "New water", "Candidate newly inundated surface"],
            ["Water", "Water", "Persistent water", "Water in both acquisitions"],
            ["Water", "Dry", "Receded", "Water present before, not after"],
            ["Dry", "Dry", "Unchanged land", "No detected change"],
            ["Invalid", "Any", "Insufficient", "No valid pair; not counted as land"],
          ]}
        />
        <p>
          Optional denoising applies a 3×3 majority filter to the per-scene water masks, constrained to valid cells and requiring at least five valid neighbours. It reduces isolated speckle but can erase narrow drains and field boundaries. It is off by default in the workspace and on in the cached case previews, and this difference is stated with each reproduction parameter.
        </p>
        <p>
          The “index agreement” statistic is the fraction of comparable per-date pixel decisions on which NDWI and MNDWI agree. It measures internal consistency between two indices, not correctness against reality.
        </p>
      </ArticleSection>

      <ArticleSection id="area" index="07" title="Area and uncertainty">
        <Formula caption="Every area figure is a cell count multiplied by the projected area of one cell. Reported values are not derived from smoothed vector outlines.">{`cell_area_km2 = (pixel_size_m²) / 1,000,000
area_km2      = cells × cell_area_km2`}</Formula>
        <p>
          The GeoJSON export vectorises the raster with marching squares at the half-pixel contour. Those polygon boundaries are for visualisation and GIS use; their geometric area will not exactly equal the reported raster area. The CSV, report and workspace all quote the raster count.
        </p>
        <p>
          Reliability is a coverage gate with three bands: <strong className="text-[#e5e7eb]">good</strong> at ≥ 65% valid paired coverage, <strong className="text-[#e5e7eb]">limited</strong> at 30–65%, and <strong className="text-[#e5e7eb]">insufficient</strong> below 30%. It reflects how much of the window could be observed, not how accurate the classification is.
        </p>
        <p>
          Sources of error that are not quantified: 10–20 m mixed pixels; geolocation differences between dates; thin cloud not captured by SCL; sediment and shallow water; wet soil; temporal mismatch between the flood peak and the acquisition; and the arbitrary choice of threshold. No error bars are drawn because the platform has not been validated against an independent reference.
        </p>
      </ArticleSection>

      <ArticleSection id="limitations" index="08" title="Known limitations">
        <ul className="space-y-2.5">
          {[
            "Independent comparison is pending calculation. The Thessaly EMSR692 comparison script is available, but precision, recall, F1 and IoU are not published until it runs on the regenerated mask. Broader validation remains future work.",
            "Optical only. Sentinel-2 cannot see through cloud, and no SAR data is used. A cloudy day can make an event unanalysable.",
            "Snapshot, not peak. Each acquisition observes one moment. The maximum flood extent may occur between overpasses.",
            "Threshold dependence. Changing the index threshold by 0.2 can move the new-water area by tens of percent, as the sensitivity chart shows.",
            "Resolution limits. Channels narrower than roughly two 20 m cells, streets and individual buildings are not resolved.",
            "No hydrological modelling. The output is a spectral classification of surface water, not a flood forecast, depth estimate or damage assessment.",
            "Infrastructure overlay is spatial only. An OpenStreetMap feature intersecting a water pixel is not evidence of damage, closure or danger.",
          ].map(item => (
            <li key={item} className="flex gap-3 border-b border-white/[0.06] pb-2.5 last:border-b-0">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#fb923c]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </ArticleSection>

      <ArticleSection id="reproducibility" index="09" title="Reproducibility">
        <p>
          Every run can be exported as a JSON configuration containing the area geometry, scene identifiers, acquisition times and full settings. The cached case studies were generated with the same TypeScript engine executed in Node, using the scene pairs printed on the Case Studies page.
        </p>
        <p>
          To rerun a case in the workspace, open its page and choose “Open area in workspace”. The area, dates, scene pair and thresholds are restored. Pixel values are then fetched live from the public archive, so a result depends on the archive remaining available and on the product version served.
        </p>
        <p>
          The platform is free and open-source in spirit: no paid API, no account, no proprietary model. Third-party services and licences are listed on the <Link to="/data-sources">Data Sources</Link> page.
        </p>
      </ArticleSection>

      <ArticleSection id="references" index="10" title="References">
        <ul className="space-y-2.5 text-[14px]">
          {[
            ["McFeeters, S. K. (1996). The use of the Normalized Difference Water Index (NDWI) in the delineation of open water features. International Journal of Remote Sensing, 17(7), 1425–1432.", "https://doi.org/10.1080/01431169608948714"],
            ["Xu, H. (2006). Modification of normalised difference water index (NDWI) to enhance open water features in remotely sensed imagery. International Journal of Remote Sensing, 27(14), 3025–3033.", "https://doi.org/10.1080/01431160600589179"],
            ["ESA. Sentinel-2 Level-2A product documentation.", "https://sentinel.esa.int/web/sentinel/user-guides/sentinel-2-msi/product-types/level-2a"],
            ["ESA. Sentinel-2 Scene Classification Layer (SCL) definitions.", "https://sentinel.esa.int/web/sentinel/technical-guides/sentinel-2-msi/level-2a/algorithm"],
            ["Element 84. Earth Search STAC API.", "https://github.com/Element84/earth-search"],
            ["NASA JPL. OPERA Dynamic Surface Water eXtent (DSWx) product suite.", "https://www.jpl.nasa.gov/go/opera/products/dswx-product-suite/"],
          ].map(([label, url]) => (
            <li key={url} className="border-b border-white/[0.06] pb-2.5 last:border-b-0">
              <a href={url} target="_blank" rel="noreferrer" className="underline decoration-white/20 underline-offset-4 hover:decoration-[#64c8e7]">{label}</a>
            </li>
          ))}
        </ul>
      </ArticleSection>
    </PageShell>
  );
}
