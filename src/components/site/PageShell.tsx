import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { SiteNav } from "./SiteNav";
import { SiteFooter } from "./SiteFooter";

export function PageShell({
  eyebrow,
  title,
  intro,
  children,
  wide = false,
}: {
  eyebrow: string;
  title: ReactNode;
  intro?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="min-h-screen bg-[#050608] text-[#f5f5f7]">
      <SiteNav />
      <main className="pt-[68px]">
        <div className="relative overflow-hidden border-b border-white/[0.07]">
          <div className="pointer-events-none absolute inset-0 grid-lines opacity-40" />
          <div className="pointer-events-none absolute -right-40 -top-48 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(100,200,231,0.09),transparent_65%)]" />
          <div className={`relative mx-auto px-6 pb-14 pt-20 md:px-10 md:pb-20 md:pt-28 ${wide ? "max-w-[1440px]" : "max-w-[1180px]"}`}>
            <p className="eyebrow fade-in">{eyebrow}</p>
            <h1 className="mt-6 max-w-[900px] text-[clamp(2.4rem,6vw,4.6rem)] leading-[0.98] font-medium tracking-[-0.045em]">{title}</h1>
            {intro && <div className="mt-7 max-w-[680px] text-[15px] leading-[1.75] text-[#9ca3af]">{intro}</div>}
          </div>
        </div>
        <div className={`mx-auto px-6 py-16 md:px-10 md:py-24 ${wide ? "max-w-[1440px]" : "max-w-[980px]"}`}>
          {children}
        </div>
        <div className="mx-auto max-w-[1180px] px-6 pb-20 md:px-10">
          <div className="flex flex-col items-start justify-between gap-6 border-t border-white/[0.08] pt-8 sm:flex-row sm:items-center">
            <p className="mono text-[9px] tracking-[0.18em] text-[#6b7280] uppercase">Open satellite data · transparent methods · no account required</p>
            <Link to="/app" className="group inline-flex items-center gap-2 border border-[var(--accent)]/50 px-4 py-2.5 text-[10px] tracking-[0.16em] uppercase text-[#f5f5f7] transition-colors hover:bg-[var(--accent)]/10">
              Launch SENTINEL
              <ArrowUpRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export function Prose({ children }: { children: ReactNode }) {
  return <div className="space-y-5 text-[14px] leading-[1.8] text-[#9ca3af] [&_a]:text-[#f5f5f7] [&_a]:underline [&_a]:decoration-white/25 [&_a]:underline-offset-4 [&_a:hover]:decoration-[var(--accent)] [&_strong]:font-medium [&_strong]:text-[#f5f5f7]">{children}</div>;
}
