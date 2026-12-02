import { Link } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#050608] text-[#f5f5f7]">
      <SiteNav />
      <main className="flex min-h-[76svh] items-center border-b border-white/[0.12] pt-[68px]">
        <div className="landing-section w-full">
          <p className="eyebrow">Error 404 / No observation found</p>
          <h1 className="mt-6 text-[clamp(3rem,9vw,7rem)] leading-[0.9] font-medium tracking-[-0.055em]">
            Off the
            <br />
            map.
          </h1>
          <p className="mt-6 max-w-[420px] text-[13.5px] leading-relaxed text-[#9ca3af]">
            This coordinate is outside the archive. The page may have moved, or the link may be incomplete. Return to the overview or open the analysis workspace.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-5">
            <Link
              to="/"
              className="group inline-flex h-11 items-center gap-3 bg-[#f5f5f7] px-5 text-[10px] font-medium tracking-[0.14em] text-[#050608] uppercase transition-colors hover:bg-[var(--accent)]"
            >
              <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
              Return home
            </Link>
            <Link to="/app" className="mono inline-flex items-center gap-2 text-[9px] tracking-[0.16em] text-[#d1d5db] uppercase underline decoration-white/25 underline-offset-4 hover:decoration-[var(--accent)]">
              <Compass className="h-3 w-3" /> Open workspace
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
