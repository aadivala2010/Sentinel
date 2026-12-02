import { cn } from "@/lib/utils";

export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-[var(--text)]", className)}>
      <svg className="h-6 w-6 shrink-0 text-[var(--accent)]" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path d="M3 8h26M3 16c5-5 8 5 13 0s8-5 13 0M3 24h26" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="16" cy="16" r="2.5" fill="currentColor" />
      </svg>
      <span className={cn("text-[20px] font-semibold leading-none tracking-[-0.045em]", compact && "hidden sm:inline")}>Sentinel</span>
    </span>
  );
}
