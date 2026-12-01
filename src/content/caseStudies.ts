import sindh from "./case-studies/sindh-2022.json";
import thessaly from "./case-studies/thessaly-2023.json";
import rioGrande from "./case-studies/rio-grande-2024.json";
import romagna from "./case-studies/romagna-2023.json";
import type { Bbox, Stats } from "@/lib/types";

interface StudyRecord {
  slug: string;
  name: string;
  bbox: Bbox;
  grid: { width: number; height: number; epsg: number; pixelSize: number };
  before: { id: string; datetime: string; cloud: number; epsg: number };
  after: { id: string; datetime: string; cloud: number; epsg: number };
  settings: { ndwiThreshold: number; mndwiThreshold: number; method: string; denoise: boolean; pixelSize: number };
  stats: Stats;
  sensitivity: { offset: number; newWaterAreaKm2: number; deltaPct: number }[];
  reliability: { level: "good" | "limited" | "insufficient"; note: string };
}

export interface Study {
  slug: string;
  title: string;
  shortTitle: string;
  location: string;
  country: string;
  eventDate: string;
  aoi: Bbox;
  summary: string;
  context: string;
  limitations: string;
  references: { label: string; url: string }[];
  images: { before: string; after: string; mask: string; overlay: string };
  record: StudyRecord;
  status: "verified" | "unsuitable";
  statusNote: string;
}

const imageSet = (slug: string) => ({
  before: `/case-studies/${slug}/before.jpg`,
  after: `/case-studies/${slug}/after.jpg`,
  mask: `/case-studies/${slug}/mask.png`,
  overlay: `/case-studies/${slug}/overlay.jpg`,
});

export const studies: Study[] = [
  {
    slug: "sindh-2022",
    title: "Sindh monsoon floods, Pakistan — 2022",
    shortTitle: "Sindh, Pakistan",
    location: "Dadu District, Sindh",
    country: "Pakistan",
    eventDate: "August–September 2022",
    aoi: sindh.bbox as Bbox,
    summary: "Record monsoon rainfall and repeated breaching of Manchar Lake inundated large areas of the Indus floodplain in southern Sindh. This analysis compares pre-monsoon conditions on 27 June 2022 with the flood peak on 10 September 2022.",
    context: "Pakistan's 2022 monsoon season produced roughly eight times its normal September rainfall in parts of Sindh. Manchar Lake, already stressed by earlier inflows, overflowed and the surrounding irrigation plain was inundated for weeks. The selected 212 km² window lies on the lake's south-eastern margin, where cropland, settlements and the Indus floodplain meet.",
    limitations: "The September scene followed sustained rainfall, so saturated soil and sediment-laden shallow water can meet the water-index thresholds. Cloud cover in the window is low (under 2%), but thin cloud, mixed shoreline pixels and the 12-week separation between acquisitions affect the comparison. No independently produced reference mask has been incorporated into the published figures yet.",
    references: [
      { label: "ESA Sentinel-2 L2A product documentation", url: "https://sentinel.esa.int/web/sentinel/user-guides/sentinel-2-msi/product-types/level-2a" },
      { label: "Copernicus Emergency Management Service", url: "https://emergency.copernicus.eu/" },
      { label: "McFeeters (1996), NDWI — doi:10.1080/01431169608948714", url: "https://doi.org/10.1080/01431169608948714" },
    ],
    images: imageSet("sindh-2022"),
    record: sindh as unknown as StudyRecord,
    status: "verified",
    statusNote: "Both acquisitions are clear and usable across 98.1% of the window.",
  },
  {
    slug: "thessaly-2023",
    title: "Storm Daniel flooding, Thessaly — 2023",
    shortTitle: "Thessaly, Greece",
    location: "Karditsa plain, Thessaly",
    country: "Greece",
    eventDate: "September 2023",
    aoi: thessaly.bbox as Bbox,
    summary: "Storm Daniel produced extreme rainfall over central Greece in early September 2023. This comparison uses a clear pre-storm acquisition from 21 August and a post-storm acquisition from 10 September across a 195 km² agricultural window.",
    context: "The Pineios basin received exceptional rainfall between 4 and 7 September 2023, overwhelming rivers and drainage channels. The selected window covers farmland south of Karditsa, where standing water remained visible in the days after the storm.",
    limitations: "The analysis identifies surface water at the acquisition time, not the maximum extent of the flood. Irrigation ponds and wet fields can be included in the newly-detected class. The window is entirely cloud-free, but spatial resolution is 20 m and small channels are not resolved.",
    references: [
      { label: "Copernicus Emergency Management Service", url: "https://emergency.copernicus.eu/" },
      { label: "Xu (2006), MNDWI — doi:10.1080/01431160600589179", url: "https://doi.org/10.1080/01431160600589179" },
    ],
    images: imageSet("thessaly-2023"),
    record: thessaly as unknown as StudyRecord,
    status: "verified",
    statusNote: "100% valid coverage in both acquisitions; no cloud masking required.",
  },
  {
    slug: "rio-grande-2024",
    title: "Guaíba basin floods, Rio Grande do Sul — 2024",
    shortTitle: "Rio Grande do Sul, Brazil",
    location: "Guaíba shoreline, Porto Alegre metropolitan region",
    country: "Brazil",
    eventDate: "May 2024",
    aoi: rioGrande.bbox as Bbox,
    summary: "Persistent heavy rainfall in April and May 2024 raised the Guaíba to record levels, inundating low-lying districts around Porto Alegre. This analysis compares 18 April and 21 May 2024 over a riverine window.",
    context: "The Guaíba is a large, sediment-rich water body whose shoreline includes wetlands, islands and dense urban development. In May 2024, water spread well beyond its normal banks. The window captures the transition from exposed islands and river margin to expanded open water.",
    limitations: "The before scene already shows high, sediment-laden water, so persistent water dominates the classification. Newly-detected water is therefore a conservative measure of the event's total footprint. Urban surfaces and mixed pixels along the shoreline are difficult to classify at 20 m.",
    references: [
      { label: "Copernicus Emergency Management Service", url: "https://emergency.copernicus.eu/" },
      { label: "Sentinel-2 L2A processing baseline documentation", url: "https://sentinels.copernicus.eu/web/sentinel/-/copernicus-sentinel-2-major-products-upgrade-upcoming" },
    ],
    images: imageSet("rio-grande-2024"),
    record: rioGrande as unknown as StudyRecord,
    status: "verified",
    statusNote: "99.97% valid coverage. Sediment-rich water is retained by the combined index method.",
  },
  {
    slug: "romagna-2023",
    title: "Emilia-Romagna floods — 2023 (unsuitable acquisition)",
    shortTitle: "Emilia-Romagna, Italy",
    location: "Faenza plain, Emilia-Romagna",
    country: "Italy",
    eventDate: "May 2023",
    aoi: romagna.bbox as Bbox,
    summary: "The May 2023 Emilia-Romagna floods were a major event, but the selected window was dominated by cloud and crossed the edge of the satellite swath. SENTINEL reports the comparison as unsuitable rather than forcing a result.",
    context: "Heavy rain on 16–17 May 2023 caused widespread flooding in the Romagna plain. The available Sentinel-2 acquisition on 25 May 2023 was partly cloudy over this window and only covered part of the requested area.",
    limitations: "Only 17.7% of the selected window had valid observations in both scenes. No flood extent should be inferred from this run. It is retained as a documented failure case showing how the quality gate behaves.",
    references: [{ label: "Copernicus Emergency Management Service", url: "https://emergency.copernicus.eu/" }],
    images: imageSet("romagna-2023"),
    record: romagna as unknown as StudyRecord,
    status: "unsuitable",
    statusNote: "Rejected by the 30% valid-observation quality threshold.",
  },
];

export const featuredStudy = studies[0];
