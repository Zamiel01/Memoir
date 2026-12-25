import { AnimatePresence, motion } from "framer-motion";
import { useToastStore } from "../../stores/toastStore";
import { EASE, springSoft } from "../../lib/motion";
import { IconAlert, IconCheck } from "../icons";

export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[70] flex flex-col items-center gap-2 sm:bottom-8">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.button
            key={t.id}
            type="button"
            layout
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={springSoft}
            onClick={() => dismiss(t.id)}
            className="pointer-events-auto flex max-w-[92vw] items-center gap-3 rounded-full border border-ink-700 bg-ink-850/95 py-2.5 pr-5 pl-4 text-sm text-cream-50 shadow-[0_16px_48px_-12px_rgba(0,0,0,0.7)] backdrop-blur-xl"
          >
            <span className="text-cream-50">
              {t.kind === "error" ? (
                <IconAlert className="h-4 w-4" />
              ) : (
                <IconCheck className="h-4 w-4" />
              )}
            </span>
            <span className="truncate">{t.message}</span>
          </motion.button>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function Grain() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[80] opacity-[0.05] mix-blend-soft-light"
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
      }}
    />
  );
}

export { EASE };