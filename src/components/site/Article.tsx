import type { ReactNode } from "react";
import { AlertTriangle, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export function ArticleSection({
  id,
  index,
  title,
  children,
  className,
}: {
  id?: string;
  index?: string;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={cn("scroll-mt-28 border-t border-white/[0.12] py-10 first:border-t-0 first:pt-0 md:py-14", className)}>
      <div className="grid gap-6 md:grid-cols-[190px_1fr] md:gap-12">
        <div>
          {index && <p className="mono text-[10px] tracking-[0.1em] text-[#64c8e7]">{index} /</p>}
          <h2 className="mt-2 text-[22px] leading-tight tracking-[-0.025em] text-[#f5f5f7] md:text-[25px]">{title}</h2>
        </div>
        <div className="min-w-0 space-y-5 text-[15px] leading-[1.75] text-[#aab4bf]">{children}</div>
      </div>
    </section>
  );
}

export function Formula({ children, caption }: { children: string; caption?: string }) {
  return (
    <figure className="border border-white/[0.1] bg-[#080b0f]">
      <pre className="mono overflow-x-auto px-4 py-4 text-[11.5px] leading-[1.9] text-[#dbe3ea]">{children}</pre>
      {caption && <figcaption className="border-t border-white/[0.07] px-4 py-2.5 text-[10px] leading-relaxed text-[#6b7280]">{caption}</figcaption>}
    </figure>
  );
}

export function Callout({ children, tone = "info", title }: { children: ReactNode; tone?: "info" | "warn"; title?: string }) {
  const warn = tone === "warn";
  return (
    <div className={cn("flex items-start gap-3 border p-3.5", warn ? "border-[#fb923c]/35 bg-[#fb923c]/[0.05]" : "border-[#64c8e7]/30 bg-[#64c8e7]/[0.04]")}>
      {warn ? <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#fb923c]" /> : <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#64c8e7]" />}
      <div className="min-w-0 text-[12px] leading-relaxed">
        {title && <p className={cn("mono mb-1 text-[8px] tracking-[0.14em] uppercase", warn ? "text-[#fb923c]" : "text-[#64c8e7]")}>{title}</p>}
        <div className="text-[#aab4bf]">{children}</div>
      </div>
    </div>
  );
}

export function DataTable({ head, rows, caption, className }: { head: string[]; rows: ReactNode[][]; caption?: string; className?: string }) {
  return (
    <div className={cn("overflow-x-auto border border-white/[0.1]", className)}>
      <table className="w-full min-w-[520px] border-collapse text-left text-[12.5px]">
        {caption && <caption className="border-b border-white/[0.1] px-3 py-3 text-left text-[12px] text-[#aab4bf]">{caption}</caption>}
        <thead>
          <tr className="bg-[#0b0f14]">
            {head.map(cell => (
              <th key={cell} scope="col" className="mono border-b border-white/[0.1] px-3 py-3 text-[10px] font-normal tracking-[0.04em] text-[#aab4bf]">{cell}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className={cn(i % 2 === 1 && "bg-white/[0.018]", "border-b border-white/[0.06] last:border-b-0")}>
              {row.map((cell, j) => (
                <td key={j} className="px-3 py-3 align-top text-[#aab4bf] first:text-[#e5e7eb]">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
