import type { ReactNode, Ref } from "react";
import { cn } from "@/lib/utils";

export function PanelSection({
  index,
  title,
  children,
  action,
  className,
  id,
  sectionRef,
}: {
  index: string;
  title: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
  id?: string;
  sectionRef?: Ref<HTMLElement>;
}) {
  return (
    <section id={id} ref={sectionRef} tabIndex={sectionRef ? -1 : undefined} className={cn("border-b border-[var(--line)]", className)}>
      <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-3">
        <h2 className="mono flex items-baseline gap-2.5 text-[9px] tracking-[0.18em] text-[var(--muted)] uppercase">
          <span className="text-[var(--accent)]">{index}</span>
          {title}
        </h2>
        {action}
      </div>
      <div className="px-4 pb-5">{children}</div>
    </section>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mono mb-1.5 flex items-baseline justify-between gap-2 text-[8px] tracking-[0.14em] text-[var(--faint)] uppercase">
        {label}
        {hint && <span className="normal-case tracking-normal text-[var(--faint)]">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

export const inputClass =
  "w-full rounded-none border border-[var(--line-strong)] bg-[var(--panel-2)] px-2.5 py-2 text-[12px] text-[var(--text)] outline-none transition-colors placeholder:text-[var(--faint)] focus:border-[var(--accent)]";

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string; title?: string }[];
  value: T;
  onChange: (value: T) => void;
  label?: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex border border-[var(--line-strong)] p-0.5">
      {options.map(option => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          title={option.title}
          aria-pressed={value === option.value}
          className={cn(
            "mono flex-1 px-2 py-1.5 text-[8px] tracking-[0.1em] uppercase transition-colors",
            value === option.value
              ? "bg-[var(--accent-soft)] text-[var(--accent)]"
              : "text-[var(--muted)] hover:text-[var(--text)]",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (value: boolean) => void; label: string; description?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 py-1.5 text-left"
    >
      <span>
        <span className="block text-[11.5px] text-[var(--text)]">{label}</span>
        {description && <span className="mt-0.5 block text-[10px] leading-relaxed text-[var(--faint)]">{description}</span>}
      </span>
      <span
        className={cn(
          "relative h-4 w-7 shrink-0 rounded-full border transition-colors",
          checked ? "border-[var(--accent)] bg-[var(--accent)]/25" : "border-[var(--line-strong)] bg-[var(--panel-3)]",
        )}
      >
        <span
          className={cn(
            "absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full transition-all",
            checked ? "left-[13px] bg-[var(--accent)]" : "left-[3px] bg-[var(--muted)]",
          )}
        />
      </span>
    </button>
  );
}

export function Badge({ children, tone = "neutral", className }: { children: ReactNode; tone?: "neutral" | "good" | "warn" | "danger" | "accent"; className?: string }) {
  const tones = {
    neutral: "border-[var(--line-strong)] text-[var(--muted)]",
    good: "border-[var(--ok)]/40 text-[var(--ok)]",
    warn: "border-[var(--warn)]/45 text-[var(--warn)]",
    danger: "border-[var(--danger)]/45 text-[var(--danger)]",
    accent: "border-[var(--accent)]/45 text-[var(--accent)]",
  };
  return (
    <span className={cn("mono inline-flex items-center gap-1 border px-1.5 py-0.5 text-[7.5px] tracking-[0.12em] uppercase", tones[tone], className)}>
      {children}
    </span>
  );
}

export function Metric({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <div className="border-t border-[var(--line)] px-3 py-3">
      <p className="mono text-[7.5px] tracking-[0.13em] text-[var(--faint)] uppercase">{label}</p>
      <p className={cn("mt-1.5 text-[19px] leading-none tracking-[-0.03em] tabular-nums", accent ? "text-[var(--accent)]" : "text-[var(--text)]")}>{value}</p>
      {sub && <p className="mt-1.5 text-[9.5px] leading-snug text-[var(--faint)]">{sub}</p>}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("h-3.5 w-3.5 animate-spin", className)} fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
