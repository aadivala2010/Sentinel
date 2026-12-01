import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { Logo } from "./Logo";
import { cn } from "@/lib/utils";

const links = [
  { to: "/methodology", label: "Methodology" },
  { to: "/research", label: "Research" },
  { to: "/about", label: "About" },
];

export function SiteNav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-500",
        scrolled ? "border-b border-white/[0.07] bg-[#050608]/78 backdrop-blur-xl" : "border-b border-transparent",
      )}
    >
      <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between px-6 md:px-10">
        <Link to="/" className="relative z-10 flex items-center" aria-label="SENTINEL home" onClick={() => setOpen(false)}>
          <Logo />
        </Link>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Primary">
          {links.map(link => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) => cn(
                "mono text-[10px] tracking-[0.18em] uppercase transition-colors duration-300",
                isActive ? "text-[#f5f5f7]" : "text-[#9ca3af] hover:text-[#f5f5f7]",
              )}
            >
              {link.label}
            </NavLink>
          ))}
          <Link
            to="/app"
            className="group ml-2 inline-flex h-9 items-center gap-2 border border-white/20 bg-white/[0.04] px-4 text-[10px] tracking-[0.18em] uppercase text-[#f5f5f7] transition-colors hover:border-[var(--accent)]/60 hover:bg-[var(--accent)]/10"
          >
            Launch app
            <ArrowUpRight className="h-3 w-3 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </nav>

        <button
          type="button"
          className="relative z-10 inline-flex h-10 w-10 items-center justify-center text-[#f5f5f7] md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close navigation" : "Open navigation"}
          onClick={() => setOpen(v => !v)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div id="mobile-nav" className="fixed inset-0 top-[68px] z-40 flex flex-col justify-between bg-[#050608]/97 px-6 pb-10 pt-8 backdrop-blur-xl md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            {[...links, { to: "/data-sources", label: "Data sources" }, { to: "/case-studies", label: "Case studies" }].map((link, i) => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={() => setOpen(false)}
                className="flex items-baseline justify-between border-b border-white/[0.07] py-5 text-[26px] tracking-[-0.03em] text-[#f5f5f7]"
                style={{ animation: `rise .5s ${80 + i * 45}ms cubic-bezier(.16,1,.3,1) both` }}
              >
                {link.label}
                <span className="mono text-[9px] text-[#6b7280]">0{i + 1}</span>
              </NavLink>
            ))}
          </nav>
          <Link
            to="/app"
            onClick={() => setOpen(false)}
            className="flex h-13 items-center justify-between border border-[var(--accent)] bg-[var(--accent)] px-5 py-4 text-[12px] font-medium tracking-[0.14em] uppercase text-[#04212b]"
          >
            Launch SENTINEL
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </header>
  );
}
