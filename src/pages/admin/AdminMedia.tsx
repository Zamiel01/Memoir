import { useEffect, useState } from "react";
import { useAdminStore } from "../../stores/adminStore";
import { Modal } from "../../components/ui/Modal";
import { IconDownload, IconPhoto, IconPlay, IconTrash } from "../../components/icons";
import { formatDate, formatDuration } from "../../lib/utils";
import { downloadMedia, getMediaFilename } from "../../lib/download";
import { toast } from "../../stores/toastStore";

export function AdminMediaPage() {
  const media = useAdminStore((s) => s.media);
  const deleteMedia = useAdminStore((s) => s.deleteMedia);
  const loading = useAdminStore((s) => s.loading);
  const init = useAdminStore((s) => s.init);

  useEffect(() => init("media"), [init]);
  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  const sortedMedia = [...media].sort((a, b) => b.takenAt - a.takenAt);

  return (
    <div className="space-y-6">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-medium tracking-tight text-cream-50">
            Media
          </h2>
          <p className="mt-1 text-[13px] text-ink-400">
            Review and remove uploaded photos and videos across all events.
          </p>
        </div>
        <p className="text-xs font-medium text-ink-500">
          {sortedMedia.length} item{sortedMedia.length === 1 ? "" : "s"}
        </p>
      </div>

      <div className="rounded-2xl border border-ink-800 bg-ink-900 overflow-hidden">
        <div className="grid gap-1 p-1 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {sortedMedia.map((m) => (
            <div
              key={m.id}
              className="relative group rounded-xl overflow-hidden border border-ink-800 bg-ink-800/50"
            >
              <img
                src={m.thumb}
                alt=""
                className="h-32 w-full object-cover group-hover:scale-105 transition-transform duration-200"
                loading="lazy"
              />
              <div className="absolute top-2 left-2 flex h-5 items-center gap-1 rounded-full bg-ink-950/80 px-1.5">
                {m.kind === "video" ? (
                  <>
                    <IconPlay className="h-2.5 w-2.5 text-cream-50" />
                    <span className="text-[10px] text-ink-200">
                      {m.duration ? formatDuration(m.duration) : "video"}
                    </span>
                  </>
                ) : (
                  <>
                    <IconPhoto className="h-2.5 w-2.5 text-ink-300" />
                    <span className="text-[10px] text-ink-200">photo</span>
                  </>
                )}
              </div>
              <div className="absolute bottom-1 left-1 right-1 p-1.5">
                <span className="block text-[10px] text-ink-400 truncate">
                  {m.caption ?? m.uploader}
                </span>
              </div>
              <div className="px-2 pt-1">
                <span className="text-[10px] text-ink-500">
                  {formatDate(new Date(m.takenAt).toISOString().split("T")[0])}
                </span>
              </div>
              <div className="flex min-h-11 items-center gap-1 border-t border-ink-800/80 p-1">
                <button
                  type="button"
                  onClick={() => {
                    void downloadMedia(m.src, getMediaFilename(m, m.eventId)).then(
                      () => toast("Download started"),
                      () => toast("Could not download that memory.", "error")
                    );
                  }}
                  className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg text-[12px] font-medium text-ink-200 transition-colors hover:bg-ink-800 hover:text-cream-50"
                  aria-label="Download media"
                >
                  <IconDownload className="h-3.5 w-3.5" />
                  Download
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMediaId(m.id);
                    setSelectedEventId(m.eventId);
                  }}
                  className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg text-[12px] font-medium text-red-300 transition-colors hover:bg-red-950/50 hover:text-red-100"
                  aria-label="Delete media"
                >
                  <IconTrash className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
          {sortedMedia.length === 0 && (
            <div className="px-4 py-8 text-center text-ink-500">
              No media found.
            </div>
          )}
        </div>
      </div>

      {selectedMediaId && (
        <Modal open={Boolean(selectedMediaId)} onClose={() => setSelectedMediaId(null)}>
          <h3 className="font-display font-medium text-cream-50 mb-1">
            Delete this media item?
          </h3>
          <p className="mb-4 text-[13px] text-ink-400">
            The file will be removed from this event’s gallery. The hosted
            original in Cloudinary may remain stored.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setSelectedMediaId(null)}
              className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-ink-800 px-4 py-2 text-sm text-ink-300 hover:text-cream-50"
            >
              Keep
            </button>
            <button
              type="button"
              onClick={() => {
                if (selectedEventId && selectedMediaId) {
                  deleteMedia(selectedEventId, selectedMediaId);
                }
                setSelectedMediaId(null);
                setSelectedEventId(null);
              }}
              disabled={loading}
              className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-500 disabled:opacity-50"
            >
              Delete media
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
