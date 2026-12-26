import { useState } from "react";
import type { MediaItem, UploadTask } from "../../types";
import { MediaCard } from "./MediaCard";
import { downloadMedia, getMediaFilename } from "../../lib/download";
import { toast } from "../../stores/toastStore";

const INITIAL_VISIBLE_ITEMS = 48;
const ITEMS_PER_PAGE = 48;

interface MasonryGalleryProps {
  items: MediaItem[];
  tasks?: UploadTask[];
  onSelect: (index: number) => void;
  onDelete?: (item: MediaItem) => void;
  canDelete?: (item: MediaItem) => boolean;
  onDownload?: (item: MediaItem) => void;
  canDownload?: (item: MediaItem) => boolean;
  className?: string;
}

export function MasonryGallery({
  items,
  tasks = [],
  onSelect,
  onDelete,
  canDelete,
  onDownload,
  canDownload,
  className,
}: MasonryGalleryProps) {
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_ITEMS);
  const taskByMediaId = new Map<string, UploadTask>();
  for (const t of tasks) {
    if (t.status !== "done") taskByMediaId.set(t.id, t);
  }

  // Uploading tasks appear immediately as shimmering placeholders.
  const pending: MediaItem[] = tasks
    .filter((t) => t.status !== "done")
    .map((t) => ({
      id: t.id,
      eventId: t.eventId,
      kind: t.kind,
      src: t.src,
      thumb: t.thumb,
      poster: t.poster,
      width: t.width,
      height: t.height,
      duration: t.duration,
      takenAt: t.createdAt,
      uploader: "You",
      status: "uploading",
      tags: [],
    }));

  const all = [...pending, ...items];
  const visibleItems = all.slice(0, pending.length + visibleCount);
  const handleDownload =
    onDownload ??
    ((media: MediaItem) => {
      void downloadMedia(media.src, getMediaFilename(media)).then(
        () => toast("Download started"),
        () => toast("Could not download that memory.", "error")
      );
    });

  return (
    <>
      <div className={className ?? "columns-2 gap-2 sm:columns-3 sm:gap-3 lg:columns-4"}>
        {visibleItems.map((m, i) => (
          <MediaCard
            key={m.id}
            media={m}
            task={taskByMediaId.get(m.id)}
            onSelect={() => onSelect(i)}
            onDelete={
              onDelete && (!canDelete || canDelete(m)) ? () => onDelete(m) : undefined
            }
            onDownload={
              !taskByMediaId.has(m.id) && (!canDownload || canDownload(m))
                ? () => handleDownload(m)
                : undefined
            }
          />
        ))}
      </div>
      {visibleItems.length < all.length && (
        <button
          type="button"
          onClick={() => setVisibleCount((count) => count + ITEMS_PER_PAGE)}
          className="mx-auto mt-6 flex rounded-full border border-ink-700 px-5 py-2.5 text-[13px] text-ink-300 transition-colors hover:border-ink-500 hover:text-cream-50"
        >
          Load more memories ({all.length - visibleItems.length} remaining)
        </button>
      )}
    </>
  );
}