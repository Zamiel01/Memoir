import type { MediaItem, UploadTask } from "../../types";
import { cn, formatDuration } from "../../lib/utils";
import { IconDownload, IconPlay, IconTrash } from "../icons";
import { IconButton } from "../ui/Button";
import { ProgressRing } from "../ui/Progress";

interface MediaCardProps {
  media: MediaItem;
  onSelect: () => void;
  onDelete?: () => void;
  onDownload?: () => void;
  task?: UploadTask;
}

export function MediaCard({ media, onSelect, onDelete, onDownload, task }: MediaCardProps) {
  const uploading = !!task;
  return (
    <div className="relative mb-2 break-inside-avoid sm:mb-3">
      <button
        type="button"
        onClick={onSelect}
        className={cn(
          "group relative block w-full overflow-hidden rounded-xl bg-ink-850 text-left sm:rounded-2xl",
          uploading && "ring-1 ring-cream-50/25"
        )}
        aria-label={media.caption ? `View ${media.caption}` : "View memory"}
      >
        <img
          src={media.thumb}
          alt={media.caption ?? "Event memory"}
          loading="lazy"
          decoding="async"
          className="block w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
          style={{ aspectRatio: `${media.width} / ${media.height}` }}
        />

        {media.kind === "video" && (
          <span className="absolute right-2 bottom-2 flex items-center gap-1 rounded-full bg-ink-950/70 px-2 py-1 text-[11px] font-medium text-cream-50 backdrop-blur-md">
            <IconPlay className="h-3 w-3" />
            {media.duration ? formatDuration(media.duration) : ""}
          </span>
        )}

        {uploading && (
          <span className="absolute inset-0 flex items-end justify-between p-2.5">
            <span className="shimmer-bg absolute inset-0" />
            <span className="relative ml-auto flex h-7 w-7 items-center justify-center rounded-full bg-ink-950/70 text-cream-50 backdrop-blur-md">
              <ProgressRing value={task?.progress ?? 0} size={20} />
            </span>
          </span>
        )}

        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-ink-950/55 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        <span className="pointer-events-none absolute bottom-2 left-2.5 translate-y-1 text-[12px] font-medium text-cream-50 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          {media.uploader}
        </span>
      </button>
      <div className="absolute top-2 right-2 z-10 flex gap-1.5">
        {onDownload && !uploading && (
          <IconButton
            label="Download memory"
            solid
            onClick={(e) => {
              e.stopPropagation();
              onDownload();
            }}
            className="h-9 w-9"
          >
            <IconDownload className="h-4 w-4" />
          </IconButton>
        )}
        {onDelete && !uploading && (
          <IconButton
            label="Delete memory"
            solid
            onClick={onDelete}
            className="h-9 w-9"
          >
            <IconTrash className="h-4 w-4" />
          </IconButton>
        )}
      </div>
    </div>
  );
}