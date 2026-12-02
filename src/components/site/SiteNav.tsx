import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import "./Site.css";

const links = [
  { to: "/case-studies", label: "Case studies" },
  { to: "/methodology", label: "Methodology" },
  { to: "/research", label: "Research" },
  { to: "/data-sources", label: "Data sources" },
  { to: "/about", label: "About" },
];

export function SiteNav() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <header className="site-nav">
      <div className="site-nav-inner">
        <Link to="/" className="site-brand" aria-label="Sentinel home" onClick={() => setOpen(false)}><Logo /></Link>
        <nav className="site-nav-links" aria-label="Primary">
          {links.map(link => <NavLink key={link.to} to={link.to} className={({ isActive }) => isActive ? "is-active" : ""}>{link.label}</NavLink>)}
          <Link to="/app" className="site-nav-app">Open workspace <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </nav>
        <button type="button" className="site-menu-button" aria-expanded={open} aria-controls="site-mobile-nav" aria-label={open ? "Close navigation" : "Open navigation"} onClick={() => setOpen(value => !value)}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      {open && (
        <nav id="site-mobile-nav" className="site-mobile-nav" aria-label="Mobile">
          {links.map(link => <NavLink key={link.to} to={link.to} onClick={() => setOpen(false)}>{link.label}<ArrowUpRight size={17} aria-hidden="true" /></NavLink>)}
          <Link to="/app" onClick={() => setOpen(false)} className="site-mobile-app">Open workspace <ArrowUpRight size={18} aria-hidden="true" /></Link>
        </nav>
      )}
    </header>
  );
}
