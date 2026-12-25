import type { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EASE } from "../../lib/motion";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function Sheet({ open, onClose, title, children, footer }: SheetProps) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="absolute inset-0 bg-ink-950/70 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.42, ease: EASE }}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[82dvh] w-full max-w-lg flex-col rounded-t-3xl border-t border-ink-700 bg-ink-900 shadow-[0_-24px_80px_-16px_rgba(0,0,0,0.8)]"
          >
            <div className="flex justify-center pt-3 pb-1">
              <div className="h-1 w-10 rounded-full bg-ink-600" />
            </div>
            <div className="flex items-center justify-between px-5 py-2">
              <h2 className="font-display text-lg font-medium tracking-tight">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                className="text-[13px] text-ink-400 transition-colors hover:text-cream-50"
              >
                Done
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">{children}</div>
            {footer && (
              <div className="border-t border-ink-800 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}