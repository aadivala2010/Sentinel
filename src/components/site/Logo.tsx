import { cn } from "@/lib/utils";

export function LogoMark({ className, accent = true }: { className?: string; accent?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("h-6 w-6", className)} fill="none" aria-hidden="true">
      <circle cx="15.5" cy="16" r="6.4" stroke="currentColor" strokeWidth="1.1" />
      <ellipse cx="15.5" cy="16" rx="13.4" ry="5.3" transform="rotate(-29 15.5 16)" stroke="currentColor" strokeWidth="0.8" opacity="0.55" />
      <ellipse cx="15.5" cy="16" rx="10.6" ry="3.05" transform="rotate(41 15.5 16)" stroke="currentColor" strokeWidth="0.6" opacity="0.22" />
      <circle cx="15.5" cy="16" r="1.5" fill="currentColor" opacity="0.9" />
      <circle cx="27.1" cy="9.6" r="1.7" fill={accent ? "var(--accent)" : "currentColor"} />
      <path d="M15.5 2.2v2.3M15.5 27.5v2.3" stroke="currentColor" strokeWidth="0.6" opacity="0.28" />
    </svg>
  );
}

export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 text-[var(--text)]", className)}>
      <LogoMark />
      <span className={cn("mono text-[13px] font-medium tracking-[0.24em]", compact && "hidden sm:inline")}>SENTINEL</span>
    </span>
  );
}
