# SENTINEL — Earth Observation & Disaster Intelligence

SENTINEL is an open, account-free Earth observation workspace. It compares two Sentinel-2 Level-2A acquisitions over the same area, projects them onto a common metric grid, masks cloud and missing data, and reports the surface-water change as areas counted from raster cells.

The point of the project is not another flood-map picture. It is an inspectable chain from public satellite reflectance to a measured extent, including the places where that chain fails.

- **Landing page** — a scroll-controlled, silent NASA Landsat 9 visualization that leads into actual Sentinel-2 imagery from the Sindh flood case study and the workspace. The spacecraft footage is illustrative, not Sentinel's analysis input.
- **Workspace** — draw or search an area, pair Sentinel-2 acquisitions, run the analysis in a Web Worker, inspect the mask and pixel values, test threshold sensitivity, and export the result.
- **Case studies** — three usable, reproducible analyses and one event deliberately retained as a rejected acquisition.
- **Method, research, sources and about pages** — equations, masking tables, uncertainty, attributions, planned validation and independence.

> SENTINEL is not affiliated with NASA, ESA, Copernicus or any emergency-management authority. It is not an official flood warning product and has not been validated against ground observations. The Thessaly case includes an inter-product comparison, not ground truth.

## Quick start

```bash
npm install
npm run dev
```

Open <http://localhost:5173>. No API key, account or server-side processing is required.

Production build:

```bash
npm run build
npm run preview
```

The landing uses one continuous Three.js scene driven by GSAP ScrollTrigger. It loads NASA's
assembled Landsat 9 model from `public/models/`, an optimized copy of the existing Blue Marble Earth texture,
and this project's real Sentinel-2 Sindh imagery. The camera moves through the same scene
from arrival to the flood imagery and back to the spacecraft. If WebGL is unavailable,
the existing locally edited H.264 film is used; reduced-motion visitors get a static version.
The media `manifest.json` records the NASA model and original film filenames, source links, durations,
selected ranges, resolutions and output frame counts. The downloaded NASA web source clips
are kept locally in `media/source/` outside the deployment bundle. To regenerate
the films, download the source files named in the manifest into that folder,
then run `python scripts/prepare-landing-media.py` with FFmpeg installed.
Self-hosted font license notices are in `public/media/landing/font-licenses/`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite development server with HMR |
| `npm run build` | Type-check and build the static site into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Oxlint |
| `npm test` | Vitest unit tests for the science and projection code |
| `npm run test:watch` | Vitest in watch mode |
| `npm run test:e2e` | Playwright browser tests against a production preview on port 4173 |
| `npm run cases` | Regenerate the cached case-study rasters and JSON from the public archive |
| `npm run benchmark` | Measure a real Thessaly scene pair and write `benchmarks/latest.json` |

Playwright needs a browser once:

```bash
npx playwright install chromium
```

## What the analysis does

1. **Search** — a STAC query against Element 84 Earth Search returns Sentinel-2 L2A items intersecting the area.
2. **Grid** — the area is projected into its local UTM zone and sampled at 10 m, 20 m or 60 m. The default is 20 m with a 1,400-pixel side limit. Pixel centres inside the drawn polygon are counted; pixels are never split.
3. **Read** — B02, B03, B04, B08, B11, B12 and SCL are read from Cloud-Optimized GeoTIFFs with HTTP range requests. B12 is retained for future modules; flood classification uses B03, B08 and B11. The closest overview at or below the requested resolution is used.
4. **Classify** — NDWI and MNDWI are computed from surface reflectance, masked with SCL, thresholded, optionally smoothed with a 3×3 majority filter, and compared between dates.
5. **Report** — new water, persistent water, receded water, coverage, cloud, index agreement, a five-point threshold sweep, GeoJSON, CSV, georeferenced raster, PNG, report and configuration export.

Reflectance conversion follows the Earth Search metadata: products with `earthsearch:boa_offset_applied = true` use `DN × 0.0001`; older products subtract the −1000 BOA offset before scaling. Cloud, shadow, snow and no-data SCL classes are excluded, never interpolated.

Every area is a cell count multiplied by the projected area of one cell. The GeoJSON outlines are for display and GIS use; their geometric area will not exactly equal the raster total.

## Cached case studies

The Thessaly case has a reproducible independent-reference comparison script. After regenerating the cached scenes, install `scripts/requirements-validation.txt` and run `python scripts/validate-thessaly.py`. It downloads the official Copernicus EMSR692 AOI05 delineation and writes the common-grid comparison to `src/content/case-studies/thessaly-validation.json`. The EMS product was acquired about 15 minutes before the Sentinel-2 after scene. Treat its scores as inter-product agreement, not ground truth.

| Case | Scene pair | New water | Valid coverage | Agreement | Status |
| --- | --- | ---: | ---: | ---: | --- |
| Sindh, Pakistan 2022 | `S2B_42RUQ_20220627` → `S2A_42RUQ_20220910` | 111.07 km² | 98.1% | 96.7% | usable |
| Thessaly, Greece 2023 | `S2B_34SEJ_20230821` → `S2B_34SEJ_20230910` | 7.66 km² | 100% | 98.8% | usable |
| Rio Grande do Sul, Brazil 2024 | `S2A_22JDM_20240418` → `S2A_22JDM_20240521` | 7.63 km² | 99.97% | 97.8% | usable |
| Emilia-Romagna, Italy 2023 | `S2B_32TQQ_20230505` → `S2B_32TQQ_20230525` | 0.09 km² | 17.7% | 97.8% | **rejected** |

“Agreement” is the fraction of comparable per-date decisions on which NDWI and MNDWI agree. It measures internal consistency between two indices, not accuracy against reality.

The cached previews are true-colour renders of the same scenes at the analysis grid resolution. They are derived from public products, not higher-resolution observations.

### Regenerating the cases

```bash
npm run cases
```

This runs the same TypeScript engine used by the browser in Node, downloads the required COG windows, and writes:

- `public/case-studies/<slug>/before.jpg`, `after.jpg`, `mask.png`, `overlay.jpg`, `analysis.json`
- `src/content/case-studies/<slug>.json` (the record imported by the case pages)

Results depend on the public archive remaining available and on the product version served. If a number changes, the published case pages and this table must be updated with it.

## Project layout

```text
src/
  components/app/       MapLibre map, observation picker, settings, results, exports
  components/site/      navigation, footer, article primitives
  components/ui/        legacy EarthBlaze component (not used by the current landing)
  content/              curated case-study records and cached JSON
  hooks/                analysis worker lifecycle
  lib/                  STAC, COG reader, science, geo/raster, exports, types
  routes/               landing, workspace, case studies, method, research, sources, about, 404
  workers/              analysis Web Worker
scripts/
  generate-case-studies.ts
  prepare-landing-media.py  regenerate the edited films and stills from local source clips
e2e/
  sentinel.spec.ts
public/
  media/landing/         optimized desktop/mobile films, stills, poster and asset manifest
  textures/             legacy local NASA Blue Marble texture
  case-studies/         cached previews and records
```

## Data and services

| Service | Use |
| --- | --- |
| Copernicus Sentinel-2 L2A | Surface reflectance and Scene Classification |
| Element 84 Earth Search | STAC metadata search |
| AWS Open Data (`sentinel-cogs`) | COG range reads |
| OpenFreeMap / OpenTopoMap | Basemaps |
| Nominatim | Optional place search |
| Overpass API | Optional mapped-infrastructure exposure |
| NASA SVS Landsat 9 | Illustrative landing footage, not the flood analysis source |
| geotiff.js, proj4js, d3-contour, MapLibre GL JS | Decoding, projection, vectorisation, map |

Attribution is repeated in exports and reports. The full request list, terms and licences are on the `/data-sources` page.

## Privacy

There are no accounts, analytics, advertising scripts or server-side profiles. Saved analyses and the theme preference live in `localStorage`. Running an analysis necessarily contacts the public services above, which see the browser’s IP address and request metadata as part of normal HTTP.

## Testing

```bash
npm test          # science and geo unit tests
npm run test:e2e  # builds, serves the production bundle on :4173, then tests
```

The end-to-end suite includes one live deep-linked case (`/app?case=thessaly-2023`) that fetches real pixels and asserts the computed 7.66 km² result. It needs network access to the public archive. Playwright runs serially because both the landing hero and MapLibre use WebGL.

## Deployment

The output is a static SPA. Deploy `dist/` to any static host and configure a fallback to `index.html` for client-side routes (`/app`, `/methodology`, …). `vercel.json` and `public/_redirects` provide this routing for Vercel and Cloudflare Pages. No Node server, database or environment variable is required.

COG range requests need the host to allow cross-origin reads; the public AWS bucket and Earth Search already do. If a corporate network blocks S3 or the STAC endpoint, the workspace reports the failure instead of substituting data.

## Limitations

- **Independent comparison pending calculation.** The Thessaly EMSR692 comparison code and source are prepared, but no precision, recall, F1 or IoU value is published until the script runs. Ground truth and broader validation are still absent.
- **Optical only.** Cloud can make an event unanalysable. No SAR data is used.
- **Snapshot, not peak.** Each acquisition observes one moment; the maximum extent may occur between overpasses.
- **Threshold dependence.** A ±0.2 index offset can move the new-water area by tens of percent.
- **Resolution limits.** Channels narrower than roughly two 20 m cells, streets and individual buildings are not resolved.
- **No hydrological modelling.** The output is a spectral classification of surface water, not a forecast, depth estimate or damage assessment.
- **Exposure is spatial only.** An OpenStreetMap feature intersecting a water pixel is not evidence of damage, closure or danger.

Read `/methodology` for the full method and `/research` for what the project does and does not claim.

## Credits

Satellite imagery: Copernicus Sentinel-2, European Union / ESA. Catalog and hosting: Element 84 Earth Search on AWS Open Data. Basemaps: OpenFreeMap, OpenTopoMap, NASA GIBS and OpenStreetMap contributors. Place search and infrastructure: OpenStreetMap via Nominatim and Overpass. Interactive spacecraft: [NASA Landsat 9 3D model](https://science.nasa.gov/mission/landsat/outreach/landsat-9-3d-model/). Fallback footage: NASA's Goddard Space Flight Center, visualizer Ross K. Walter (SSAI), via [NASA SVS](https://svs.gsfc.nasa.gov/14858/). Scroll animation: GSAP ScrollTrigger, with Three.js for the continuous camera scene. NASA, USGS, ESA and Copernicus do not endorse Sentinel.
