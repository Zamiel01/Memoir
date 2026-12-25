import type { ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "outline";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap select-none " +
  "transition-all duration-200 ease-out active:scale-[0.97] disabled:opacity-40 disabled:pointer-events-none";

const variants: Record<Variant, string> = {
  primary:
    "bg-cream-50 text-ink-950 hover:bg-white hover:shadow-[0_6px_28px_-8px_rgba(250,249,245,0.35)]",
  secondary:
    "bg-ink-800 text-cream-50 border border-ink-700 hover:bg-ink-750 hover:border-ink-600",
  ghost: "text-ink-300 hover:text-cream-50 hover:bg-ink-800/70",
  outline: "border border-ink-600 text-cream-50 hover:bg-ink-800 hover:border-ink-500",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-[13px]",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-7 text-[15px]",
};

export function btn(opts: { variant?: Variant; size?: Size } = {}, className?: string) {
  const { variant = "secondary", size = "md" } = opts;
  return cn(base, variants[variant], sizes[size], className);
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export function Button({ variant, size, className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={btn({ variant, size }, className)} {...props} />;
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  solid?: boolean;
}

export function IconButton({ label, solid, className, type = "button", ...props }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex h-10 w-10 items-center justify-center rounded-full transition-all duration-200 active:scale-95",
        solid
          ? "bg-ink-950/60 text-cream-50 backdrop-blur-md hover:bg-ink-950/80 border border-cream-50/10"
          : "text-ink-300 hover:text-cream-50 hover:bg-ink-800/70",
        className
      )}
      {...props}
    />
  );
}