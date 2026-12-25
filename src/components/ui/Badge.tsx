import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-ink-700 bg-ink-800/80 px-2.5 py-1 text-[11px] font-medium tracking-wide text-ink-300",
        className
      )}
    >
      {children}
    </span>
  );
}

export function Chip({
  children,
  active,
  onClick,
  className,
}: {
  children: ReactNode;
  active?: boolean;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full border px-3.5 py-1.5 text-[13px] transition-all duration-200",
        active
          ? "border-cream-50/70 bg-cream-50 text-ink-950"
          : "border-ink-700 text-ink-300 hover:border-ink-500 hover:text-cream-50",
        className
      )}
    >
      {children}
    </button>
  );
}