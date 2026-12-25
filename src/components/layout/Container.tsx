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
    <span
      className={cn(
        "block h-8 w-[136px] overflow-hidden rounded-md bg-ink-850",
        className
      )}
    >
      <img src="/logo.jpeg" alt="Memoir" className="h-full w-full object-cover" />
    </span>
  );
}