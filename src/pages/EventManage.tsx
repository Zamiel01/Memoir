import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import QRCode from "qrcode";
import { motion } from "framer-motion";
import { countKinds, useEventById, useEventMedia, useEventStore } from "../stores/eventStore";
import { deleteEventFirestore, updateEventFirestore } from "../services/events";
import { removeMediaDoc } from "../services/media";
import { useFirestoreStore } from "../stores/firestoreStore";
import { NotFoundPage } from "./NotFound";
import { Container } from "../components/layout/Container";
import { Button } from "../components/ui/Button";
import { Switch } from "../components/ui/Switch";
import { Modal } from "../components/ui/Modal";
import { Badge } from "../components/ui/Badge";
import { Lightbox } from "../components/media/Lightbox";
import { MasonryGallery } from "../components/media/MasonryGallery";
import { toast } from "../stores/toastStore";
import { formatDate, generateJoinCode } from "../lib/utils";
import { fadeUp, staggerContainer } from "../lib/motion";
import {
  IconCheck,
  IconCopy,
  IconDownload,
  IconShare,
  IconTrash,
} from "../components/icons";

export function EventManagePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const event = useEventById(id);
  const lookupStatus = useFirestoreStore((s) => (id ? s.eventLookups[id] : undefined));
  const removeLocalMedia = useEventStore((s) => s.removeMedia);
  const removeLocalEvent = useEventStore((s) => s.deleteEvent);
  const updateEvent = async (eventId: string, patch: Parameters<typeof updateEventFirestore>[1]) => {
    try {
      await updateEventFirestore(eventId, patch);
    } catch (err) {
      toast((err as Error).message || "Could not save changes.", "error");
    }
  };
  const media = useEventMedia(event?.id);

  const [qr, setQr] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [confirmDeleteEvent, setConfirmDeleteEvent] = useState(false);
  const [deletingMedia, setDeletingMedia] = useState(false);
  const [deletingEvent, setDeletingEvent] = useState(false);

  const shareUrl = useMemo(
    () => (event ? `${window.location.origin}/e/${event.slug}/camera` : ""),
    [event]
  );

  useEffect(() => {
    if (!shareUrl) return;
    QRCode.toDataURL(shareUrl, {
      margin: 1,
      width: 480,
      errorCorrectionLevel: "M",
      color: { dark: "#0a0a09", light: "#faf9f5" },
    })
      .then(setQr)
      .catch(() => setQr(""));
  }, [shareUrl]);

  if (!event) {
    if (lookupStatus === "missing") return <NotFoundPage />;
    if (lookupStatus === "error") {
      return (
        <Container className="py-16 text-center text-[14px] text-ink-400">
          Could not load this event space. Check your connection and refresh the page.
        </Container>
      );
    }
    return (
      <div className="flex min-h-[50dvh] items-center justify-center text-[13px] text-ink-500">
        Loading event…
      </div>
    );
  }

  const { photos, videos, people } = countKinds(media);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
      toast("Link copied to clipboard");
    } catch {
      toast("Could not copy the link.", "error");
    }
  };

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: event.name,
          text: `Add your memories to ${event.name}`,
          url: shareUrl,
        });
      } catch {
        // User dismissed the share sheet.
      }
    } else {
      copyLink();
    }
  };

  const downloadQr = () => {
    const a = document.createElement("a");
    a.href = qr;
    a.download = `${event.slug}-qr.png`;
    a.click();
  };

  const deleteMedia = async (mediaId: string) => {
    setDeletingMedia(true);
    try {
      if (event.demo) {
        removeLocalMedia(event.id, mediaId);
      } else {
        await removeMediaDoc(event.id, mediaId);
        removeLocalMedia(event.id, mediaId);
      }
      setPendingDelete(null);
      setLightboxIndex(null);
      toast("Memory removed from the gallery");
    } catch (err) {
      toast((err as Error).message || "Could not remove that memory.", "error");
    } finally {
      setDeletingMedia(false);
    }
  };

  const deleteEvent = async () => {
    setDeletingEvent(true);
    try {
      await deleteEventFirestore(event.id);
      removeLocalEvent(event.id);
      toast("Event deleted");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      toast((err as Error).message || "Could not delete this event.", "error");
    } finally {
      setDeletingEvent(false);
    }
  };

  return (
    <Container className="py-10 sm:py-14">
      <motion.div variants={staggerContainer} initial="initial" animate="animate">
        {/* Banner */}
        <motion.div variants={fadeUp} className="relative overflow-hidden rounded-3xl">
          <div className="relative h-56 bg-ink-850 sm:h-72">
            <img src={event.cover} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/40 to-ink-950/10" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge>Organizing</Badge>
                {event.joinCode && <Badge>Private · {event.joinCode}</Badge>}
              </div>
              <h1 className="mt-3 font-display text-3xl font-medium tracking-tight sm:text-5xl">
                {event.name}
              </h1>
              <p className="mt-2 text-sm text-ink-300">
                {formatDate(event.date)}
                <span className="mx-2 text-ink-600">·</span>
                {photos} {photos === 1 ? "photo" : "photos"}
                {videos > 0 && (
                  <>
                    <span className="mx-1.5 text-ink-600">·</span>
                    {videos} {videos === 1 ? "video" : "videos"}
                  </>
                )}
                <span className="mx-1.5 text-ink-600">·</span>
                {people} {people === 1 ? "contributor" : "contributors"}
              </p>
            </div>
          </div>
        </motion.div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[380px_1fr]">
          {/* Left column: share + settings */}
          <div className="flex flex-col gap-6">
            <motion.section
              variants={fadeUp}
              className="rounded-2xl border border-ink-800 bg-ink-900/60 p-6"
            >
              <h2 className="font-display text-lg font-medium tracking-tight">Share your space</h2>
              <p className="mt-1 text-[13px] text-ink-400">
                Guests join with the link or QR code — no account needed.
              </p>

              <div className="mt-5 flex items-center gap-5">
                <div className="shrink-0 rounded-xl bg-cream-50 p-2.5">
                  {qr ? (
                    <img src={qr} alt="Event QR code" className="h-32 w-32" />
                  ) : (
                    <div className="h-32 w-32 animate-pulse rounded bg-ink-200" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate rounded-lg border border-ink-700 bg-ink-950 px-3 py-2 text-[13px] text-ink-300">
                    {shareUrl.replace(/^https?:\/\//, "")}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <Button variant="secondary" size="sm" onClick={copyLink}>
                      {copied ? <IconCheck className="h-4 w-4" /> : <IconCopy className="h-4 w-4" />}
                      {copied ? "Copied" : "Copy"}
                    </Button>
                    <Button variant="secondary" size="sm" onClick={share}>
                      <IconShare className="h-4 w-4" /> Share
                    </Button>
                    <Button variant="ghost" size="sm" onClick={downloadQr} disabled={!qr}>
                      <IconDownload className="h-4 w-4" /> QR
                    </Button>
                  </div>
                </div>
              </div>

              <Link
                to={`/e/${event.slug}/camera`}
                className="mt-5 inline-block text-[13px] text-ink-400 underline-offset-4 transition-colors hover:text-cream-50 hover:underline"
              >
                Preview as a guest →
              </Link>
            </motion.section>

            <motion.section
              variants={fadeUp}
              className="rounded-2xl border border-ink-800 bg-ink-900/60 p-6"
            >
              <h2 className="font-display text-lg font-medium tracking-tight">Access & settings</h2>
              <div className="mt-5 flex flex-col gap-5">
                <SettingRow
                  title="Allow guest uploads"
                  desc="Guests can contribute photos and videos."
                >
                  <Switch
                    checked={event.settings.allowUploads}
                    onChange={(v) =>
                      updateEvent(event.id, {
                        settings: { ...event.settings, allowUploads: v },
                      })
                    }
                    label="Allow guest uploads"
                  />
                </SettingRow>
                <SettingRow
                  title="Join code"
                  desc={
                    event.joinCode
                      ? `Guests must enter ${event.joinCode} to contribute.`
                      : "Anyone with the link can join."
                  }
                >
                  <Switch
                    checked={!!event.joinCode}
                    onChange={(v) =>
                      updateEvent(event.id, { joinCode: v ? generateJoinCode() : undefined })
                    }
                    label="Require join code"
                  />
                </SettingRow>
                <SettingRow
                  title="Face search"
                  desc="On-device, consent-based. Arrives with the AI release."
                >
                  <Switch
                    checked={event.settings.faceSearch}
                    onChange={(v) =>
                      updateEvent(event.id, {
                        settings: { ...event.settings, faceSearch: v },
                      })
                    }
                    label="Face search"
                  />
                </SettingRow>
              </div>
              <div className="mt-6 border-t border-ink-800 pt-5">
                <p className="text-sm font-medium">Delete event space</p>
                <p className="mt-1 text-[13px] text-ink-400">
                  Remove this event and its gallery records for everyone.
                </p>
                <Button
                  variant="outline"
                  onClick={() => setConfirmDeleteEvent(true)}
                  className="mt-4"
                >
                  <IconTrash className="h-4 w-4" /> Delete event
                </Button>
              </div>
            </motion.section>
          </div>

          {/* Right column: contributions */}
          <motion.section variants={fadeUp} className="min-w-0">
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="font-display text-lg font-medium tracking-tight">Contributions</h2>
              <p className="text-[13px] text-ink-500">
                {media.length} {media.length === 1 ? "memory" : "memories"}
              </p>
            </div>

            {media.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-ink-700 px-6 py-16 text-center">
                <p className="text-sm text-ink-300">Nothing contributed yet</p>
                <p className="mt-2 max-w-xs text-[13px] text-ink-500">
                  Share the QR code so guests can add photos and videos to this event.
                </p>
                <Button variant="secondary" size="sm" className="mt-5" onClick={copyLink}>
                  <IconCopy className="h-4 w-4" /> Copy event link
                </Button>
              </div>
            ) : (
              <div className="group/grid">
                <MasonryGallery
                  items={media}
                  onSelect={(i) => setLightboxIndex(i)}
                  onDelete={(item) => setPendingDelete(item.id)}
                />
              </div>
            )}
          </motion.section>
        </div>
      </motion.div>

      <Lightbox
        items={media}
        index={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
      />

      <Modal
        open={pendingDelete !== null}
        onClose={() => {
          if (!deletingMedia) setPendingDelete(null);
        }}
        title="Remove this memory?"
      >
        <p className="text-[15px] leading-relaxed text-ink-300">
          This will remove the memory from this event for everyone. The hosted
          original may remain in Cloudinary.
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
            onClick={() => pendingDelete && deleteMedia(pendingDelete)}
          >
            <IconTrash className="h-4 w-4" /> {deletingMedia ? "Removing…" : "Remove"}
          </Button>
        </div>
      </Modal>

      <Modal
        open={confirmDeleteEvent}
        onClose={() => {
          if (!deletingEvent) setConfirmDeleteEvent(false);
        }}
        title="Delete event space?"
      >
        <p className="text-[15px] leading-relaxed text-ink-300">
          Delete {event.name}, its gallery records, and guest access for everyone?
          This cannot be undone. Original files in Cloudinary may remain stored.
        </p>
        <div className="mt-6 flex justify-end gap-2.5">
          <Button
            variant="ghost"
            disabled={deletingEvent}
            onClick={() => setConfirmDeleteEvent(false)}
          >
            Keep event
          </Button>
          <Button variant="primary" disabled={deletingEvent} onClick={deleteEvent}>
            <IconTrash className="h-4 w-4" />
            {deletingEvent ? "Deleting…" : "Delete event"}
          </Button>
        </div>
      </Modal>
    </Container>
  );
}

function SettingRow({
  title,
  desc,
  children,
}: {
  title: string;
  desc: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-medium">{title}</p>
        <p className="mt-0.5 text-[13px] text-ink-400">{desc}</p>
      </div>
      {children}
    </div>
  );
}