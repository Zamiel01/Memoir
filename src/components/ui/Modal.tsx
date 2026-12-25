import type { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EASE } from "../../lib/motion";
import { IconButton } from "./Button";
import { IconClose } from "../icons";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

export function Modal({ open, onClose, title, children }: ModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[18vh]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="absolute inset-0 bg-ink-950/75 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.3, ease: EASE }}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="relative w-full max-w-md rounded-2xl border border-ink-700 bg-ink-900 p-6 shadow-[0_24px_80px_-16px_rgba(0,0,0,0.8)]"
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              {title && (
                <h2 className="font-display text-xl font-medium tracking-tight">{title}</h2>
              )}
              <IconButton label="Close" onClick={onClose} className="-mt-1 -mr-1 ml-auto">
                <IconClose />
              </IconButton>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}