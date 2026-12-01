import { Link } from "react-router-dom";
import { LogoMark } from "./Logo";

const groups = [
  {
    title: "Product",
    links: [
      { to: "/app", label: "Workspace" },
      { to: "/case-studies", label: "Case studies" },
      { to: "/methodology", label: "Methodology" },
      { to: "/research", label: "Research" },
    ],
  },
  {
    title: "Reference",
    links: [
      { to: "/data-sources", label: "Data sources" },
      { to: "/about", label: "About the project" },
      { to: "/methodology#limitations", label: "Known limitations" },
      { to: "/about#roadmap", label: "Roadmap" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-white/[0.08] bg-[#050608]">
      <div className="landing-section py-16 md:py-20">
        <div className="grid gap-12 md:grid-cols-[1.3fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-3">
              <LogoMark className="h-7 w-7 text-[#f5f5f7]" />
              <span className="mono text-[13px] tracking-[0.24em] text-[#f5f5f7]">SENTINEL</span>
            </div>
            <p className="mt-5 max-w-[300px] text-[13px] leading-relaxed text-[#9ca3af]">
              Earth observation &amp; disaster intelligence. An independent, open-science research platform for turning public satellite data into transparent environmental analysis.
            </p>
            <p className="mono mt-6 text-[9px] leading-relaxed tracking-[0.12em] text-[#6b7280] uppercase">
              Not affiliated with NASA, ESA or the European Commission.
            </p>
          </div>
          {groups.map(group => (
            <div key={group.title}>
              <p className="mono text-[9px] tracking-[0.22em] text-[#6b7280] uppercase">{group.title}</p>
              <ul className="mt-5 space-y-3">
                {group.links.map(link => (
                  <li key={link.label}>
                    <Link to={link.to} className="text-[13px] text-[#9ca3af] transition-colors hover:text-[#f5f5f7]">{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-16 border-t border-white/[0.07] pt-6">
          <p className="max-w-4xl text-[11px] leading-relaxed text-[#6b7280]">
            SENTINEL is an experimental Earth observation and research platform. Its outputs are preliminary estimates and should not replace official emergency guidance, professional assessments or evacuation instructions.
            Sentinel-2 imagery: Copernicus / ESA, distributed through Element 84 Earth Search on AWS Open Data. Basemaps: OpenFreeMap, OpenTopoMap, NASA GIBS and OpenStreetMap contributors (ODbL). Earth texture: NASA Blue Marble, public domain.
          </p>
          <div className="mono mt-6 flex flex-col gap-3 text-[9px] tracking-[0.12em] text-[#6b7280] uppercase sm:flex-row sm:items-center sm:justify-between">
            <span>© {new Date().getFullYear()} SENTINEL Research · Free &amp; open access</span>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <a href="https://openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="hover:text-[#9ca3af]">OSM attribution</a>
              <a href="https://sentinel.esa.int/web/sentinel/terms-conditions" target="_blank" rel="noreferrer" className="hover:text-[#9ca3af]">Copernicus terms</a>
              <Link to="/about" className="hover:text-[#9ca3af]">Privacy &amp; ethics</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
