import type {
  InputHTMLAttributes,
  ReactNode,
  TextareaHTMLAttributes,
} from "react";
import { cn } from "../../lib/utils";

const controlClasses =
  "w-full rounded-xl border border-ink-700 bg-ink-900 px-4 text-[15px] text-cream-50 " +
  "placeholder:text-ink-500 transition-colors duration-200 outline-none " +
  "focus:border-ink-500 hover:border-ink-600";

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}

export function Field({ label, hint, error, children, className }: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label className="text-[13px] font-medium text-ink-300">{label}</label>
      {children}
      {error ? (
        <p className="text-[13px] text-cream-200/80 italic">{error}</p>
      ) : hint ? (
        <p className="text-[13px] text-ink-500">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(controlClasses, "h-11", className)} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(controlClasses, "min-h-24 py-3 resize-none", className)} {...props} />;
}