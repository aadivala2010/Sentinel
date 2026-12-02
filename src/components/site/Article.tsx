import type { ReactNode } from "react";
import { AlertTriangle, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export function ArticleSection({ id, title, children, className }: {
  id?: string;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={cn("site-article-section", className)}>
      <h2>{title}</h2>
      <div className="site-article-content">{children}</div>
    </section>
  );
}

export function Formula({ children, caption }: { children: string; caption?: string }) {
  return (
    <figure className="site-formula">
      <pre>{children}</pre>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

export function Callout({ children, tone = "info", title }: { children: ReactNode; tone?: "info" | "warn"; title?: string }) {
  const warn = tone === "warn";
  return (
    <div className={cn("site-callout", warn && "is-warning")}>
      {warn ? <AlertTriangle size={18} aria-hidden="true" /> : <Info size={18} aria-hidden="true" />}
      <div>{title && <strong>{title}</strong>}<div>{children}</div></div>
    </div>
  );
}

export function DataTable({ head, rows, caption, className }: { head: string[]; rows: ReactNode[][]; caption?: string; className?: string }) {
  return (
    <div className={cn("site-table-wrap", className)}>
      <table>
        {caption && <caption>{caption}</caption>}
        <thead><tr>{head.map(cell => <th key={cell} scope="col">{cell}</th>)}</tr></thead>
        <tbody>{rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
