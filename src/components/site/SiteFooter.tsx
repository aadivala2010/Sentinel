import { Link } from "react-router-dom";
import { LogoMark } from "./Logo";

const links = [
  { to: "/app", label: "Open app" },
  { to: "/methodology", label: "Methodology" },
  { to: "/data-sources", label: "Data sources" },
  { to: "/about", label: "About" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-white/[0.08] bg-[#050608]">
      <div className="landing-section py-10 md:py-12">
        <div className="flex flex-col gap-7 md:flex-row md:items-center md:justify-between">
          <Link to="/" className="inline-flex items-center gap-3 self-start text-[#f5f5f7]" aria-label="SENTINEL home">
            <LogoMark className="h-6 w-6" />
            <span className="mono text-[12px] tracking-[0.2em]">SENTINEL</span>
          </Link>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-3">
            {links.map(link => (
              <Link key={link.to} to={link.to} className="text-[12px] text-[#9ca3af] transition-colors hover:text-[#f5f5f7]">
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="mt-8 flex flex-col gap-2 border-t border-white/[0.08] pt-5 text-[11px] leading-relaxed text-[#7f8791] md:flex-row md:justify-between md:gap-8">
          <p>Experimental flood estimates. Follow official guidance during emergencies.</p>
          <p>Sentinel-2 imagery: Copernicus / ESA · Map data: OpenStreetMap contributors.</p>
        </div>
      </div>
    </footer>
  );
}
