import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { CompareSlider } from "@/components/landing/CompareSlider";
import { SiteNav } from "@/components/site/SiteNav";
import { featuredStudy, studies } from "@/content/caseStudies";
import { formatArea, formatDate, formatPercent } from "@/lib/utils";
import "./Home.css";

const reading = [
  { to: "/methodology", title: "How the measurement works", detail: "Scene selection, cloud masking, water indices and quality gates." },
  { to: "/research", title: "What the results can support", detail: "Computed findings, external comparison and open questions." },
  { to: "/data-sources", title: "Where the data comes from", detail: "Imagery, maps, services and their attribution." },
  { to: "/about", title: "Why Sentinel exists", detail: "Scope, limits, privacy and the people behind it." },
];

export default function Home() {
  const featured = featuredStudy;
  const otherStudies = studies.slice(1);

  return (
    <div className="site-page home-page">
      <a className="home-skip" href="#main-content">Skip to content</a>
      <SiteNav />
      <main id="main-content">
        <section className="home-hero" aria-labelledby="home-title">
          <div className="home-hero-copy">
            <p className="home-kicker">Surface water, observed from orbit</p>
            <h1 id="home-title">The floodplain, before and after.</h1>
            <p className="home-deck">Compare real Sentinel-2 images, inspect the detected water, and see where the evidence runs out.</p>
            <div className="home-actions">
              <Link className="home-primary" to={`/app?case=${featured.slug}`}>Explore this area <ArrowUpRight size={17} aria-hidden="true" /></Link>
              <Link className="home-text-link" to="/case-studies">See all case studies <ArrowRight size={16} aria-hidden="true" /></Link>
            </div>
            <p className="home-caveat">Independent surface-water estimates. For emergencies, follow official guidance.</p>
          </div>
          <figure className="home-hero-figure">
            <CompareSlider
              before={featured.images.before}
              after={featured.images.after}
              beforeLabel={`Before · ${formatDate(featured.record.before.datetime)}`}
              afterLabel={`After · ${formatDate(featured.record.after.datetime)}`}
              alt="Sentinel-2 imagery of the Manchar Lake floodplain in Sindh, Pakistan"
              className="home-compare"
              priority
            />
            <figcaption className="home-image-caption">
              <span>Dadu District, Pakistan · 2022 monsoon</span>
              <span>Drag to compare observations</span>
            </figcaption>
          </figure>
        </section>

        <section className="home-observation" aria-labelledby="observation-title">
          <div>
            <p className="home-section-label">From the selected window</p>
            <h2 id="observation-title">A measured change, with its limits in view.</h2>
          </div>
          <div className="home-observation-content">
            <div className="home-figures">
              <div><strong>{formatArea(featured.record.stats.newWaterAreaKm2)}</strong><span>newly detected surface water</span></div>
              <div><strong>{formatPercent(featured.record.stats.validCoverage)}</strong><span>valid paired coverage</span></div>
            </div>
            <p>These figures describe one 212 km² analysis window near Manchar Lake. They are computed from two satellite acquisitions, not an official flood extent or an independently validated map.</p>
            <Link className="home-text-link" to="/case-studies#sindh-2022">Read the scene notes and limitations <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </section>

        <section className="home-cases" aria-labelledby="cases-title">
          <div className="home-section-heading">
            <div><p className="home-section-label">Field records</p><h2 id="cases-title">Other windows, different evidence.</h2></div>
            <Link className="home-text-link" to="/case-studies">View the full case set <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <div className="home-case-grid">
            {otherStudies.map(study => (
              <Link key={study.slug} to={`/case-studies#${study.slug}`} className={`home-case ${study.status === "unsuitable" ? "is-rejected" : ""}`}>
                <div className="home-case-image"><img src={study.images.after} alt={`Sentinel-2 observation of ${study.location}`} loading="lazy" decoding="async" /></div>
                <div className="home-case-meta"><span>{study.country} · {study.eventDate}</span><span>{study.status === "unsuitable" ? "Rejected acquisition" : "Usable comparison"}</span></div>
                <h3>{study.shortTitle}<ArrowUpRight size={17} aria-hidden="true" /></h3>
                <p>{study.status === "unsuitable" ? "Cloud and swath loss left too little valid imagery to report an extent." : study.summary}</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="home-reading" aria-labelledby="reading-title">
          <div className="home-reading-intro">
            <p className="home-section-label">The work behind the map</p>
            <h2 id="reading-title">Follow the method.</h2>
            <p>The analysis is available to inspect, question and reproduce. Its weak points are documented beside its results.</p>
            <Link className="home-film-link" to="/intro">Watch the visual introduction <ArrowUpRight size={15} aria-hidden="true" /></Link>
          </div>
          <nav aria-label="Project documentation" className="home-reading-links">
            {reading.map(item => (
              <Link key={item.to} to={item.to}>
                <span><strong>{item.title}</strong><small>{item.detail}</small></span>
                <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
            ))}
          </nav>
        </section>
      </main>
    </div>
  );
}
