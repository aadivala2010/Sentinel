import { cn } from "@/lib/utils";

export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center text-[var(--text)]", className)}>
      <span className={cn("text-[20px] font-semibold leading-none tracking-[-0.045em]", compact && "hidden sm:inline")}>Sentinel<span className="text-[var(--accent)]">.</span></span>
    </span>
  );
}
