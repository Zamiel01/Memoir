import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

export function Container({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-6xl px-4 sm:px-6", className)}>{children}</div>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-display text-[19px] font-semibold tracking-tight", className)}>
      Memoir<span className="text-ink-400">.</span>
    </span>
  );
}