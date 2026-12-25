import { useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { motion } from "framer-motion";
import type { EventSpace } from "../../types";
import { useEventMedia, useEventStore } from "../../stores/eventStore";
import { selectActiveTasks, useUploadStore } from "../../stores/uploadStore";
import { useAuthStore } from "../../stores/authStore";
import { removeMediaDoc } from "../../services/media";
import { MasonryGallery } from "../../components/media/MasonryGallery";
import { Lightbox } from "../../components/media/Lightbox";
import { Container } from "../../components/layout/Container";
import { Chip } from "../../components/ui/Badge";
import { Button, btn } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import { IconTrash } from "../../components/icons";
import { fadeUp } from "../../lib/motion";
import { toast } from "../../stores/toastStore";

export function GalleryPage() {
  const { event } = useOutletContext<{ event: EventSpace }>();
  const media = useEventMedia(event.id);
  const uid = useAuthStore((s) => s.user?.uid);
  const removeLocalMedia = useEventStore((s) => s.removeMedia);
  const tasks = useUploadStore((s) => s.tasks);
  const [sortNewest, setSortNewest] = useState(true);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<(typeof media)[number] | null>(null);
  const [deletingMedia, setDeletingMedia] = useState(false);

  const activeTasks = useMemo(() => selectActiveTasks(tasks, event.id), [tasks, event.id]);

  const sorted = useMemo(() => {
    const list = [...media];
    if (!sortNewest) list.reverse();
    return list;
  }, [media, sortNewest]);

  // Same combined order the masonry renders (pending first), so the
  // lightbox index lines up with the grid.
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
      toast(err instanceof Error ? err.message : "Could not remove that memory.", "error");
    } finally {
      setDeletingMedia(false);
    }
  };

  return (
    <Container className="py-8 sm:py-10">
      <motion.header
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="mb-6 flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
            Gallery
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-400">
            {media.length === 0
              ? "Nothing here yet"
              : `${media.length} ${media.length === 1 ? "memory" : "memories"} from everyone`}
          </p>
        </div>
        {media.length > 1 && (
          <div className="flex items-center gap-2">
            <Chip active={sortNewest} onClick={() => setSortNewest(true)}>
              Newest
            </Chip>
            <Chip active={!sortNewest} onClick={() => setSortNewest(false)}>
              Oldest
            </Chip>
          </div>
        )}
      </motion.header>

      {media.length === 0 && activeTasks.length === 0 ? (
        <motion.div
          variants={fadeUp}
          initial="initial"
          animate="animate"
          className="flex flex-col items-center rounded-2xl border border-dashed border-ink-700 px-6 py-20 text-center"
        >
          <p className="max-w-sm text-[15px] text-ink-400">
            The gallery is empty. Memories contributed by anyone with the link
            will collect here.
          </p>
          <Link to={`/e/${event.slug}/camera`} className={btn({ variant: "primary" }, "mt-6")}>
            Capture the first memory
          </Link>
        </motion.div>
      ) : (
        <MasonryGallery
          items={sorted}
          tasks={activeTasks}
          onSelect={(i) => setLightboxIndex(i)}
          onDelete={setPendingDelete}
          canDelete={(item) => Boolean(uid && item.uploaderUid === uid)}
        />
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
          This removes your photo or video from this event for everyone. The hosted original may
          remain in Cloudinary.
        </p>
        <div className="mt-6 flex justify-end gap-2.5">
          <Button
            variant="ghost"
            disabled={deletingMedia}
            onClick={() => setPendingDelete(null)}
          >
            Keep it
          </Button>
          <Button
            variant="primary"
            disabled={deletingMedia}
            className="bg-ink-800 text-cream-50 border border-ink-600 hover:bg-ink-750"
            onClick={() => void deleteMedia()}
          >
            <IconTrash className="h-4 w-4" /> {deletingMedia ? "Removing…" : "Remove"}
          </Button>
        </div>
      </Modal>
    </Container>
  );
}