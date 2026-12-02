import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { SiteNav } from "@/components/site/SiteNav";

export default function NotFound() {
  return (
    <div className="site-page min-h-screen">
      <SiteNav />
      <main className="flex min-h-[75svh] items-center pt-[72px]">
        <div className="mx-auto w-full max-w-[1520px] px-6 py-20 md:px-10">
          <p className="text-[13px] font-medium text-[var(--site-water)]">Page not found</p>
          <h1 className="mt-5 text-[clamp(3rem,8vw,6rem)] leading-[1] font-medium tracking-[-0.05em]">No observation here.</h1>
          <p className="mt-6 max-w-[480px] text-[16px] leading-relaxed text-[var(--site-muted)]">
            This page may have moved, or the link may be incomplete. Return to the overview or open the analysis workspace.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-6">
            <Link
              to="/"
              className="group inline-flex h-11 items-center gap-3 bg-[var(--site-ink)] px-5 text-[14px] font-medium text-white transition-colors hover:bg-[var(--site-water)]"
            >
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
              Return home
            </Link>
            <Link to="/app" className="text-[14px] text-[var(--site-water)] underline underline-offset-4">Open workspace</Link>
          </div>
        </div>
      </main>
    </div>
  );
}
