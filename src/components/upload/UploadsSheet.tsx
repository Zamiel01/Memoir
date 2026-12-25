import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useUploadStore } from "../../stores/uploadStore";
import { useUIStore } from "../../stores/uiStore";
import { getDisplayAlias, setDisplayAlias } from "../../lib/alias";
import { formatDuration } from "../../lib/utils";
import { Sheet } from "../ui/Sheet";
import { ProgressBar } from "../ui/Progress";
import { Button, IconButton } from "../ui/Button";
import { IconCheck, IconRefresh, IconWifiOff } from "../icons";

const statusLabel: Record<string, string> = {
  queued: "Queued",
  uploading: "Uploading",
  done: "Added to gallery",
  failed: "Upload failed",
};

export function UploadsSheet({ eventId }: { eventId?: string }) {
  const open = useUIStore((s) => s.uploadsOpen);
  const setOpen = useUIStore((s) => s.setUploadsOpen);
  const allTasks = useUploadStore((s) => s.tasks);
  const tasks = useMemo(
    () => (eventId ? allTasks.filter((t) => t.eventId === eventId) : allTasks),
    [allTasks, eventId]
  );
  const retry = useUploadStore((s) => s.retry);
  const clearCompleted = useUploadStore((s) => s.clearCompleted);
  const online = useUploadStore((s) => s.online);

  const [alias, setAlias] = useState(getDisplayAlias());
  const offline = !online;

  return (
    <Sheet
      open={open}
      onClose={() => setOpen(false)}
      title="Uploads"
      footer={
        <div className="flex items-center gap-3">
          <input
            value={alias}
            onChange={(e) => setAlias(e.target.value)}
            onBlur={() => setDisplayAlias(alias)}
            placeholder="Display name (optional)"
            aria-label="Display name for your contributions"
            className="h-10 w-full rounded-full border border-ink-700 bg-ink-950 px-4 text-sm placeholder:text-ink-500 outline-none transition-colors focus:border-ink-500"
          />
          {tasks.some((t) => t.status === "done") && (
            <Button variant="ghost" size="sm" onClick={clearCompleted} className="shrink-0">
              Clear
            </Button>
          )}
        </div>
      }
    >
      {offline && (
        <div className="mb-3 flex items-center gap-2.5 rounded-xl border border-ink-700 bg-ink-850 px-4 py-3 text-[13px] text-ink-300">
          <IconWifiOff className="h-4 w-4 text-ink-400" />
          You're offline. Uploads are saved on this device and will continue when you're back online.
        </div>
      )}

      {tasks.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-14 text-center">
          <p className="text-sm text-ink-300">Nothing uploading</p>
          <p className="max-w-55 text-[13px] text-ink-500">
            Photos and videos you capture or upload appear here with live progress.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          <AnimatePresence initial={false}>
            {tasks.map((t) => (
              <motion.li
                key={t.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0, marginBottom: -8 }}
                className="flex items-center gap-3 rounded-xl border border-ink-800 bg-ink-850 p-2.5"
              >
                <img
                  src={t.thumb}
                  alt=""
                  className="h-11 w-11 rounded-lg object-cover"
                  style={{ aspectRatio: "1 / 1" }}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="truncate text-[13px] font-medium text-cream-50">
                      {t.kind === "video" && t.duration
                        ? `Video · ${formatDuration(t.duration)}`
                        : "Photo"}
                    </p>
                    <span className="shrink-0 text-[12px] tabular-nums text-ink-400">
                      {t.status === "done"
                        ? ""
                        : t.status === "uploading"
                          ? `${Math.round(t.progress)}%`
                          : statusLabel[t.status]}
                    </span>
                  </div>
                  <div className="mt-1.5">
                    {t.status === "done" ? (
                      <p className="flex items-center gap-1.5 text-[12px] text-ink-300">
                        <IconCheck className="h-3.5 w-3.5" /> {statusLabel.done}
                      </p>
                    ) : t.status === "failed" ? (
                      <p
                        title={t.error}
                        className="max-h-10 overflow-y-auto break-words text-[12px] leading-relaxed text-ink-300"
                      >
                        {t.error ?? statusLabel.failed}
                      </p>
                    ) : (
                      <ProgressBar value={t.status === "uploading" ? t.progress : 0} />
                    )}
                  </div>
                </div>
                {t.status === "failed" && (
                  <IconButton label="Retry upload" onClick={() => retry(t.id)} className="h-9 w-9">
                    <IconRefresh className="h-4 w-4" />
                  </IconButton>
                )}
                {t.status === "done" && (
                  <span className="pr-1 text-ink-500">
                    <IconCheck className="h-4 w-4" />
                  </span>
                )}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      {tasks.length > 0 && (
        <p className="mt-4 text-[12px] text-ink-500">Completed items clear automatically.</p>
      )}
    </Sheet>
  );
}