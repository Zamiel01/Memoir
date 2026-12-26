import { useCallback, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { MediaItem } from "../../types";
import { EASE } from "../../lib/motion";
import { downloadMedia, getMediaFilename } from "../../lib/download";
import { formatDuration, formatMeta } from "../../lib/utils";
import { IconButton } from "../ui/Button";
import { IconChevronLeft, IconChevronRight, IconClose, IconDownload } from "../icons";
import { toast } from "../../stores/toastStore";

interface LightboxProps {
  items: MediaItem[];
  index: number | null;
  onClose: () => void;
  onNavigate: (index: number) => void;
}

export function Lightbox({ items, index, onClose, onNavigate }: LightboxProps) {
  const open = index !== null && index >= 0 && index < items.length;
  const media = open ? items[index] : null;

  const prev = useCallback(() => {
    if (index === null) return;
    onNavigate((index - 1 + items.length) % items.length);
  }, [index, items.length, onNavigate]);

  const next = useCallback(() => {
    if (index === null) return;
    onNavigate((index + 1) % items.length);
  }, [index, items.length, onNavigate]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, prev, next]);

  return (
    <AnimatePresence>
      {open && media && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: EASE }}
          className="fixed inset-0 z-[60] flex flex-col bg-ink-950/96 backdrop-blur-xl"
          role="dialog"
          aria-modal="true"
          aria-label="Memory viewer"
        >
          <div className="flex items-center justify-between px-4 pt-[max(0.875rem,env(safe-area-inset-top))] pb-3 sm:px-6">
            <span className="text-[13px] tabular-nums text-ink-400">
              {(index ?? 0) + 1} / {items.length}
            </span>
            <div className="flex items-center gap-2">
              {media && media.status !== "uploading" && (
                <IconButton
                  label="Download memory"
                  solid
                  onClick={(e) => {
                    e.stopPropagation();
                    void downloadMedia(media.src, getMediaFilename(media)).then(
                      () => toast("Download started"),
                      () => toast("Could not download that memory.", "error")
                    );
                  }}
                >
                  <IconDownload className="h-4 w-4" />
                </IconButton>
              )}
              <IconButton label="Close viewer" onClick={onClose} solid>
                <IconClose />
              </IconButton>
            </div>
          </div>

          <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-16">
            <IconButton
              label="Previous"
              onClick={prev}
              solid
              className="absolute top-1/2 left-2 z-10 hidden -translate-y-1/2 sm:inline-flex"
            >
              <IconChevronLeft />
            </IconButton>

            <AnimatePresence mode="wait">
              <motion.div
                key={media.id}
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3, ease: EASE }}
                drag={media.kind === "photo" ? "x" : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.2}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -70) next();
                  else if (info.offset.x > 70) prev();
                }}
                className="flex max-h-full items-center justify-center"
              >
                {media.kind === "video" ? (
                  <video
                    src={media.src}
                    poster={media.poster}
                    controls
                    autoPlay
                    playsInline
                    className="max-h-[72dvh] max-w-full rounded-xl object-contain shadow-2xl"
                  />
                ) : (
                  <img
                    src={media.src}
                    alt={media.caption ?? "Event memory"}
                    className="max-h-[72dvh] max-w-full rounded-xl object-contain shadow-2xl select-none"
                    draggable={false}
                  />
                )}
              </motion.div>
            </AnimatePresence>

            <IconButton
              label="Next"
              onClick={next}
              solid
              className="absolute top-1/2 right-2 z-10 hidden -translate-y-1/2 sm:inline-flex"
            >
              <IconChevronRight />
            </IconButton>
          </div>

          <div className="px-6 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center">
            {media.caption && (
              <p className="font-display text-lg font-medium tracking-tight text-cream-50 italic">
                {media.caption}
              </p>
            )}
            <p className="mt-1 text-[13px] text-ink-400">
            {media.uploader}
                {media.kind === "video" && media.duration
                  ? ` · video · ${formatDuration(media.duration)}`
                  : ""}{" "}
                · {formatMeta(media.takenAt)}
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}