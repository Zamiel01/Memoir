import { useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { motion } from "framer-motion";
import type { EventSpace } from "../../types";
import { useEventMedia, useEventStore } from "../../stores/eventStore";
import { selectActiveTasks, useUploadStore } from "../../stores/uploadStore";
import { useAuthStore } from "../../stores/authStore";
import { removeMediaDoc } from "../../services/media";
import { Lightbox } from "../../components/media/Lightbox";
import { Container } from "../../components/layout/Container";
import { Chip } from "../../components/ui/Badge";
import { Button, btn } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import { IconDownload, IconTrash } from "../../components/icons";
import { fadeUp } from "../../lib/motion";
import { toast } from "../../stores/toastStore";
import { downloadMedia, getMediaFilename } from "../../lib/download";

type GalleryItem = {
  id: string;
  eventId: string;
  kind?: string;
  src?: string;
  thumb?: string;
  poster?: string;
  url?: string;
  thumbnailUrl?: string;
  uploader?: string;
  authorName?: string;
  uploaderUid?: string;
  caption?: string;
  takenAt?: number;
  status?: "uploading" | "done" | string;
  progress?: number;
};

function resolveSources(item: GalleryItem) {
  const poster = item.thumb || item.poster || item.thumbnailUrl || "";
  const mediaUrl = item.src || item.url || "";
  const author = item.uploader || item.authorName || "";
  return { poster, mediaUrl, author };
}

export function GalleryPage() {
  const { event } = useOutletContext<{ event: EventSpace }>();
  const media = useEventMedia(event.id);
  const uid = useAuthStore((s) => s.user?.uid);
  const removeLocalMedia = useEventStore((s) => s.removeMedia);
  const tasks = useUploadStore((s) => s.tasks);

  const [sortNewest, setSortNewest] = useState(true);
  const [tileAspect, setTileAspect] = useState<"portrait" | "square">("portrait");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<(typeof media)[number] | null>(null);
  const [deletingMedia, setDeletingMedia] = useState(false);
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const activeTasks = useMemo(
    () => selectActiveTasks(tasks, event.id),
    [tasks, event.id]
  );

  const sorted = useMemo(() => {
    const list = [...media];
    if (!sortNewest) list.reverse();
    return list;
  }, [media, sortNewest]);

  const combined = useMemo(() => {
    const pending = activeTasks.map((t) => ({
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
      status: "uploading" as const,
      tags: [],
    }));
    return [...pending, ...sorted];
  }, [activeTasks, sorted]);

  const markBroken = (id: string) => {
    setBrokenIds((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  };

  const deleteMedia = async () => {
    if (!pendingDelete) return;
    if (!uid || pendingDelete.uploaderUid !== uid) {
      toast("You can only remove memories you uploaded.", "error");
      setPendingDelete(null);
      return;
    }

    setDeletingMedia(true);
    try {
      if (!event.demo) await removeMediaDoc(event.id, pendingDelete.id);
      removeLocalMedia(event.id, pendingDelete.id);
      setPendingDelete(null);
      toast("Memory removed from the gallery");
    } catch (err) {
      toast(
        err instanceof Error ? err.message : "Could not remove that memory.",
        "error"
      );
    } finally {
      setDeletingMedia(false);
    }
  };

  const downloadMemory = async (item: GalleryItem) => {
    const { mediaUrl, poster } = resolveSources(item);
    const targetUrl = mediaUrl || poster;
    if (!targetUrl) {
      toast("No downloadable file found for this memory.", "error");
      return;
    }
    setDownloadingId(item.id);
    try {
      await downloadMedia(
        targetUrl,
        getMediaFilename(
          { ...item, takenAt: item.takenAt ?? Date.now(), kind: item.kind === "video" ? "video" : "photo", caption: item.caption },
          event.slug
        )
      );
      toast("Download started");
    } catch {
      toast("Could not download that memory.", "error");
    } finally {
      setDownloadingId(null);
    }
  };

  const isEmpty = media.length === 0 && activeTasks.length === 0;

  return (
    <Container className="py-6 sm:py-10">
      <motion.header
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4"
      >
        <div>
          <h1 className="font-display text-2xl font-medium tracking-tight sm:text-4xl">
            Gallery
          </h1>
          <p className="mt-1 text-[13px] text-ink-400 sm:mt-1.5 sm:text-[14px]">
            {media.length === 0
              ? "Nothing here yet"
              : `${media.length} ${media.length === 1 ? "memory" : "memories"} from everyone`}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 sm:justify-end">
          {media.length > 1 && (
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Chip active={sortNewest} onClick={() => setSortNewest(true)}>
                Newest
              </Chip>
              <Chip active={!sortNewest} onClick={() => setSortNewest(false)}>
                Oldest
              </Chip>
            </div>
          )}

          {!isEmpty && (
            <div
              className="flex items-center rounded-lg border border-ink-800 bg-ink-950/70 p-0.5"
              role="group"
              aria-label="Gallery tile ratio"
            >
              <button
                type="button"
                onClick={() => setTileAspect("portrait")}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  tileAspect === "portrait"
                    ? "bg-ink-800 text-cream-50"
                    : "text-ink-400 hover:text-cream-50"
                }`}
              >
                4:5
              </button>
              <button
                type="button"
                onClick={() => setTileAspect("square")}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  tileAspect === "square"
                    ? "bg-ink-800 text-cream-50"
                    : "text-ink-400 hover:text-cream-50"
                }`}
              >
                1:1
              </button>
            </div>
          )}
        </div>
      </motion.header>

      {isEmpty ? (
        <motion.div
          variants={fadeUp}
          initial="initial"
          animate="animate"
          className="flex flex-col items-center rounded-2xl border border-dashed border-ink-700 px-5 py-16 text-center sm:px-6 sm:py-20"
        >
          <p className="max-w-sm text-[14px] text-ink-400 sm:text-[15px]">
            The gallery is empty. Memories contributed by anyone with the link
            will collect here.
          </p>
          <Link
            to={`/e/${event.slug}/camera`}
            className={btn({ variant: "primary" }, "mt-6 w-full justify-center sm:w-auto")}
          >
            Capture the first memory
          </Link>
        </motion.div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-4 lg:gap-4">
          {combined.map((rawItem, index) => {
            const item = rawItem as GalleryItem;
            const isPending = index < activeTasks.length;
            const isVideo = item.kind === "video";
            const { poster, mediaUrl, author } = resolveSources(item);
            const imageSrc = isVideo ? poster : mediaUrl || poster;
            const isBroken = !!brokenIds[item.id];
            const canDeleteItem =
              !isPending && Boolean(uid && item.uploaderUid === uid);

            return (
              <article
                key={item.id}
                className="group overflow-hidden rounded-xl border border-ink-800/80 bg-ink-950 transition-colors hover:border-ink-600"
              >
                <button
                  type="button"
                  onClick={() => setLightboxIndex(index)}
                  aria-label={item.caption ? `View ${item.caption}` : "View memory"}
                  className={`relative block w-full text-left focus:outline-none focus:ring-2 focus:ring-inset focus:ring-cream-50/40 ${
                    tileAspect === "square" ? "aspect-square" : "aspect-[4/5]"
                  }`}
                >
                {isBroken || (!imageSrc && !mediaUrl) ? (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-1 px-2 text-center text-ink-500">
                    <span className="text-[11px] font-medium text-ink-400">
                      Media unavailable
                    </span>
                  </div>
                ) : isVideo && !poster && mediaUrl ? (
                  <video
                    src={`${mediaUrl}#t=0.1`}
                    muted
                    playsInline
                    preload="metadata"
                    onError={() => markBroken(item.id)}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                ) : (
                  <img
                    src={imageSrc}
                    alt={author ? `Memory by ${author}` : "Event memory"}
                    onError={() => markBroken(item.id)}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                )}

                {isPending && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-ink-950/70 backdrop-blur-[2px]">
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-cream-50/30 border-t-cream-50" />
                    <span className="text-[11px] font-medium text-cream-50">
                      Uploading…
                    </span>
                  </div>
                )}

                {isVideo && !isPending && (
                  <div className="pointer-events-none absolute left-2 top-2 flex items-center gap-1 rounded-full bg-ink-950/75 px-2 py-0.5 text-[10px] font-medium text-cream-50 backdrop-blur-sm">
                    <svg className="h-2.5 w-2.5 fill-current" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                    Video
                  </div>
                )}

                {author && !isPending && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-950/80 via-ink-950/30 to-transparent px-2.5 pb-2 pt-6">
                    <p className="truncate text-[11px] font-medium text-cream-50">
                      {author}
                    </p>
                  </div>
                )}
                </button>

                {!isPending && (
                  <div className="flex min-h-11 items-center gap-1 border-t border-ink-800/80 p-1">
                    <button
                      type="button"
                      aria-label="Download memory"
                      disabled={downloadingId === item.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        void downloadMemory(item);
                      }}
                      className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg text-[12px] font-medium text-ink-200 transition-colors hover:bg-ink-800 hover:text-cream-50 disabled:opacity-60"
                    >
                      {downloadingId === item.id ? (
                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-cream-50/30 border-t-cream-50" />
                      ) : (
                        <IconDownload className="h-3.5 w-3.5" />
                      )}
                      Download
                    </button>
                    {canDeleteItem && (
                      <button
                        type="button"
                        aria-label="Delete memory"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPendingDelete(rawItem as (typeof media)[number]);
                        }}
                        className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg text-[12px] font-medium text-red-300 transition-colors hover:bg-red-950/50 hover:text-red-100"
                      >
                        <IconTrash className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <Lightbox
        items={combined}
        index={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
      />

      <Modal
        open={pendingDelete !== null}
        onClose={() => {
          if (!deletingMedia) setPendingDelete(null);
        }}
        title="Remove your memory?"
      >
        <p className="text-[15px] leading-relaxed text-ink-300">
          This removes your photo or video from this event for everyone. The hosted
          original may remain in Cloudinary.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <Button
            variant="ghost"
            disabled={deletingMedia}
            onClick={() => setPendingDelete(null)}
            className="w-full justify-center sm:w-auto"
          >
            Keep it
          </Button>
          <Button
            variant="primary"
            disabled={deletingMedia}
            className="w-full justify-center border border-ink-600 bg-ink-800 text-cream-50 hover:bg-ink-750 sm:w-auto"
            onClick={() => void deleteMedia()}
          >
            <IconTrash className="h-4 w-4" />{" "}
            {deletingMedia ? "Removing…" : "Remove"}
          </Button>
        </div>
      </Modal>
    </Container>
  );
}
