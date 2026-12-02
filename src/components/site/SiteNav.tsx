import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { Logo } from "./Logo";
import { cn } from "@/lib/utils";

const links = [
  { to: "/case-studies", label: "Cases" },
  { to: "/methodology", label: "How it works" },
  { to: "/research", label: "Evidence" },
  { to: "/data-sources", label: "Data & credits" },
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
        scrolled ? "border-b border-white/[0.12] bg-[#071118]/95" : "border-b border-transparent bg-[#071118]",
      )}
    >
      <a href="#site-main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:bg-[#e9f0f1] focus:px-4 focus:py-2 focus:text-[#071118]">Skip to content</a>
      <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between px-6 md:px-10">
        <Link to="/" className="relative z-10 flex items-center" aria-label="SENTINEL home" onClick={() => setOpen(false)}>
          <Logo />
        </Link>

        <nav className="hidden items-center gap-5 lg:flex" aria-label="Primary">
          {links.map(link => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) => cn(
                "text-[13px] transition-colors duration-200",
                isActive ? "text-[#41c6ce] underline underline-offset-8" : "text-[#b5c3c8] hover:text-[#f5f5f7]",
              )}
            >
              {link.label}
            </NavLink>
          ))}
          <Link
            to="/app"
            className="group ml-2 inline-flex h-10 items-center gap-2 border border-[#41c6ce]/60 px-4 text-[13px] text-[#e9f0f1] transition-colors hover:bg-[#41c6ce]/10"
          >
            Open workspace
            <ArrowUpRight className="h-3 w-3 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </nav>

        <button
          type="button"
          className="relative z-10 inline-flex h-11 w-11 items-center justify-center text-[#f5f5f7] lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close navigation" : "Open navigation"}
          onClick={() => setOpen(v => !v)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div id="mobile-nav" className="fixed inset-0 top-[68px] z-40 flex flex-col justify-between overflow-y-auto bg-[#071118] px-6 pb-10 pt-8 lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            {links.map((link, i) => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={() => setOpen(false)}
                className={({ isActive }) => cn("flex items-baseline justify-between border-b border-white/[0.07] py-5 text-[26px] tracking-[-0.03em]", isActive ? "text-[#41c6ce]" : "text-[#f5f5f7]")}
              >
                {link.label}
                <span className="mono text-[9px] text-[#6b7280]">0{i + 1}</span>
              </NavLink>
            ))}
          </nav>
          <Link
            to="/app"
            onClick={() => setOpen(false)}
            className="flex min-h-13 items-center justify-between border border-[#41c6ce] bg-[#41c6ce] px-5 py-4 text-[14px] font-medium text-[#04212b]"
          >
            Open workspace
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </header>
  );
}
