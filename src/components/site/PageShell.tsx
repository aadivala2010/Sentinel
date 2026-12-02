import { useEffect, useRef, useState, type ReactNode } from "react";
import { SiteNav } from "./SiteNav";

export function PageShell({ eyebrow, title, intro, children, wide = false }: {
  eyebrow: string;
  title: ReactNode;
  intro?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [sections, setSections] = useState<{ id: string; title: string }[]>([]);
  const [activeSection, setActiveSection] = useState("");

  useEffect(() => {
    const elements = Array.from(contentRef.current?.querySelectorAll<HTMLElement>("section[id]") ?? [])
      .filter(section => section.querySelector("h2"));
    setSections(elements.map(section => ({ id: section.id, title: section.querySelector("h2")?.textContent ?? "" })));
    if (!elements.length) return;

    let frame = 0;
    const updateActive = () => {
      frame = 0;
      const current = [...elements].reverse().find(section => section.getBoundingClientRect().top <= 150);
      setActiveSection((current ?? elements[0]).id);
    };
    const onScroll = () => { if (!frame) frame = window.requestAnimationFrame(updateActive); };
    updateActive();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.cancelAnimationFrame(frame);
    };
  }, []);

  const sectionLinks = () => sections.map(section => (
    <a key={section.id} href={`#${section.id}`} aria-current={activeSection === section.id ? "location" : undefined}
      className={`site-toc-link ${activeSection === section.id ? "is-active" : ""}`}>
      {section.title}
    </a>
  ));

  return (
    <div className="site-page site-document">
      <a className="home-skip" href="#main-content">Skip to content</a>
      <SiteNav />
      <main id="main-content">
        <header className="site-document-header">
          <div className={`site-document-container ${wide ? "is-wide" : ""}`}>
            <p className="site-document-topic">{eyebrow}</p>
            <h1>{title}</h1>
            {intro && <div className="site-document-intro">{intro}</div>}
          </div>
        </header>
        <div className={`site-document-container site-document-body ${wide ? "is-wide" : ""}`}>
          {sections.length > 0 && (
            <details className="site-toc-mobile">
              <summary>On this page</summary>
              <nav aria-label="On this page">{sectionLinks()}</nav>
            </details>
          )}
          <div className={sections.length > 0 ? "site-document-columns" : ""}>
            <div ref={contentRef} className="site-document-content">{children}</div>
            {sections.length > 0 && (
              <aside className="site-toc-desktop">
                <nav aria-label="On this page"><p>On this page</p>{sectionLinks()}</nav>
              </aside>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

