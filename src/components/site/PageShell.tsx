import { useEffect, useRef, useState, type ReactNode } from "react";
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

  const sectionLinks = (className: string) => sections.map((section, index) => (
    <a
      key={section.id}
      href={`#${section.id}`}
      aria-current={activeSection === section.id ? "location" : undefined}
      className={`${className} ${activeSection === section.id ? "border-[#64c8e7] text-[#f5f5f7]" : "border-white/[0.09] text-[#9ca3af] hover:border-white/30 hover:text-[#f5f5f7]"}`}
    >
      <span className="mono shrink-0 text-[10px] tabular-nums text-[#8b96a3]">{String(index + 1).padStart(2, "0")}</span>
      <span>{section.title}</span>
    </a>
  ));

  return (
    <div className="min-h-screen bg-[#050608] text-[#f5f5f7]">
      <SiteNav />
      <main className="pt-[68px]">
        <div className="border-b border-white/[0.12]">
          <div className={`mx-auto px-6 pb-14 pt-16 md:px-10 md:pb-20 md:pt-24 ${wide ? "max-w-[1440px]" : "max-w-[1180px]"}`}>
            <p className="eyebrow border-l-2 border-[#64c8e7] pl-3">{eyebrow}</p>
            <h1 className="mt-7 max-w-[900px] text-[clamp(2.5rem,6vw,4.6rem)] font-medium leading-[1.02] tracking-[-0.045em]" style={{ fontFamily: '"Space Grotesk Variable", "Space Grotesk", sans-serif' }}>{title}</h1>
            {intro && <div className="mt-7 max-w-[680px] text-[16px] leading-[1.7] text-[#aab4bf]">{intro}</div>}
          </div>
        </div>
        <div className={`mx-auto px-6 py-14 md:px-10 md:py-20 ${wide ? "max-w-[1440px]" : "max-w-[1180px]"}`}>
          {sections.length > 0 && (
            <details className="mb-10 border-y border-white/[0.12] lg:hidden">
              <summary className="cursor-pointer py-4 text-[13px] text-[#f5f5f7]">On this page</summary>
              <nav aria-label="On this page" className="grid gap-1 pb-4">
                {sectionLinks("flex items-start gap-3 border-l-2 px-3 py-2 text-[13px] leading-snug")}
              </nav>
            </details>
          )}
          <div className={sections.length > 0 ? "lg:grid lg:grid-cols-[minmax(0,1fr)_190px] lg:gap-12" : wide ? "" : "max-w-[900px]"}>
            <div ref={contentRef} className="min-w-0">{children}</div>
            {sections.length > 0 && (
              <aside className="hidden lg:block">
                <nav aria-label="On this page" className="sticky top-28 max-h-[calc(100vh-8rem)] overflow-y-auto">
                  <p className="mono mb-4 text-[10px] tracking-[0.12em] text-[#8b96a3] uppercase">On this page</p>
                  {sectionLinks("flex items-start gap-3 border-l-2 px-3 py-2.5 text-[12px] leading-snug transition-colors")}
                </nav>
              </aside>
            )}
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
