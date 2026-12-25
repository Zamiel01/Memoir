import { motion } from "framer-motion";
import { cn } from "../../lib/utils";
import { springSoft } from "../../lib/motion";

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  className?: string;
}

export function Switch({ checked, onChange, label, className }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300",
        checked ? "bg-cream-50" : "bg-ink-700",
        className
      )}
    >
      <motion.span
        layout
        transition={springSoft}
        className={cn(
          "absolute top-0.5 left-0.5 h-5 w-5 rounded-full",
          checked ? "bg-ink-950" : "bg-ink-400"
        )}
        style={{ x: checked ? 20 : 0 }}
      />
    </button>
  );
}