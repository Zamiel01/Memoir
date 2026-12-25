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
  const media = useEventMedia(event?.id);

  const [qr, setQr] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [confirmDeleteEvent, setConfirmDeleteEvent] = useState(false);
  const [deletingMedia, setDeletingMedia] = useState(false);
  const [deletingEvent, setDeletingEvent] = useState(false);

  const updateEvent = async (
    eventId: string,
    patch: Parameters<typeof updateEventFirestore>[1]
  ) => {
    try {
      await updateEventFirestore(eventId, patch);
    } catch (err) {
      toast((err as Error).message || "Could not save changes.", "error");
    }
  };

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
        <Container className="py-16 text-center text-sm text-ink-400">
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
    <Container className="py-6 sm:py-10 lg:py-14">
      <motion.div variants={staggerContainer} initial="initial" animate="animate">
        {/* Banner */}
        <motion.div
          variants={fadeUp}
          className="relative overflow-hidden rounded-2xl sm:rounded-3xl"
        >
          <div className="relative flex min-h-[14rem] flex-col justify-end bg-ink-850 sm:min-h-[18rem]">
            <img
              src={event.cover}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/55 to-ink-950/15" />
            <div className="relative p-5 sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>Organizing</Badge>
                {event.joinCode && <Badge>Private · {event.joinCode}</Badge>}
              </div>
              <h1 className="mt-2.5 break-words font-display text-2xl font-medium tracking-tight sm:mt-3 sm:text-4xl lg:text-5xl">
                {event.name}
              </h1>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-300 sm:mt-2 sm:text-sm">
                <span>{formatDate(event.date)}</span>
                <span className="text-ink-600">·</span>
                <span>
                  {photos} {photos === 1 ? "photo" : "photos"}
                </span>
                {videos > 0 && (
                  <>
                    <span className="text-ink-600">·</span>
                    <span>
                      {videos} {videos === 1 ? "video" : "videos"}
                    </span>
                  </>
                )}
                <span className="text-ink-600">·</span>
                <span>
                  {people} {people === 1 ? "contributor" : "contributors"}
                </span>
              </p>
            </div>
          </div>
        </motion.div>

        <div className="mt-6 grid grid-cols-1 gap-6 sm:mt-8 lg:grid-cols-[380px_1fr] lg:items-start">
          {/* Left column: share + settings */}
          <div className="flex min-w-0 flex-col gap-5 sm:gap-6">
            <motion.section
              variants={fadeUp}
              className="rounded-2xl border border-ink-800 bg-ink-900/60 p-5 sm:p-6"
            >
              <h2 className="font-display text-lg font-medium tracking-tight">
                Share your space
              </h2>
              <p className="mt-1 text-[13px] text-ink-400">
                Guests join with the link or QR code  no account needed.
              </p>

              <div className="mt-5 flex flex-col items-center gap-4 sm:flex-row sm:items-start sm:gap-5">
                <div className="shrink-0 rounded-xl bg-cream-50 p-2.5">
                  {qr ? (
                    <img
                      src={qr}
                      alt="Event QR code"
                      className="h-36 w-36 sm:h-32 sm:w-32"
                    />
                  ) : (
                    <div className="h-36 w-36 animate-pulse rounded bg-ink-200 sm:h-32 sm:w-32" />
                  )}
                </div>

                <div className="w-full min-w-0 flex-1">
                  <p className="truncate rounded-lg border border-ink-700 bg-ink-950 px-3 py-2 text-[13px] text-ink-300">
                    {shareUrl.replace(/^https?:\/\//, "")}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={copyLink}
                      className="flex-1 justify-center sm:flex-initial"
                    >
                      {copied ? (
                        <IconCheck className="h-4 w-4" />
                      ) : (
                        <IconCopy className="h-4 w-4" />
                      )}
                      {copied ? "Copied" : "Copy"}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={share}
                      className="flex-1 justify-center sm:flex-initial"
                    >
                      <IconShare className="h-4 w-4" /> Share
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={downloadQr}
                      disabled={!qr}
                      className="w-full justify-center sm:w-auto"
                    >
                      <IconDownload className="h-4 w-4" /> Download QR
                    </Button>
                  </div>
                </div>
              </div>

              <div className="mt-5 border-t border-ink-800/80 pt-4 text-center sm:text-left">
                <Link
                  to={`/e/${event.slug}/camera`}
                  className="inline-block text-[13px] text-ink-400 underline-offset-4 transition-colors hover:text-cream-50 hover:underline"
                >
                  Preview as a guest →
                </Link>
              </div>
            </motion.section>

            <motion.section
              variants={fadeUp}
              className="rounded-2xl border border-ink-800 bg-ink-900/60 p-5 sm:p-6"
            >
              <h2 className="font-display text-lg font-medium tracking-tight">
                Access & settings
              </h2>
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
                      updateEvent(event.id, {
                        joinCode: v ? generateJoinCode() : undefined,
                      })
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
                  className="mt-4 w-full justify-center sm:w-auto"
                >
                  <IconTrash className="h-4 w-4" /> Delete event
                </Button>
              </div>
            </motion.section>
          </div>

          {/* Right column: contributions */}
          <motion.section variants={fadeUp} className="min-w-0">
            <div className="mb-4 flex items-baseline justify-between gap-2">
              <h2 className="font-display text-lg font-medium tracking-tight">
                Contributions
              </h2>
              <p className="shrink-0 text-[13px] text-ink-500">
                {media.length} {media.length === 1 ? "memory" : "memories"}
              </p>
            </div>

            {media.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-ink-700 px-5 py-14 text-center sm:px-6 sm:py-16">
                <p className="text-sm text-ink-300">Nothing contributed yet</p>
                <p className="mt-2 max-w-xs text-[13px] text-ink-500">
                  Share the QR code so guests can add photos and videos to this event.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-5 w-full justify-center sm:w-auto"
                  onClick={copyLink}
                >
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
        <p className="text-sm leading-relaxed text-ink-300 sm:text-[15px]">
          This will remove the memory from this event for everyone. The hosted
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
            onClick={() => pendingDelete && deleteMedia(pendingDelete)}
          >
            <IconTrash className="h-4 w-4" />
            {deletingMedia ? "Removing…" : "Remove"}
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
        <p className="text-sm leading-relaxed text-ink-300 sm:text-[15px]">
          Delete {event.name}, its gallery records, and guest access for everyone?
          This cannot be undone. Original files in Cloudinary may remain stored.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <Button
            variant="ghost"
            disabled={deletingEvent}
            onClick={() => setConfirmDeleteEvent(false)}
            className="w-full justify-center sm:w-auto"
          >
            Keep event
          </Button>
          <Button
            variant="primary"
            disabled={deletingEvent}
            onClick={deleteEvent}
            className="w-full justify-center sm:w-auto"
          >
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
    <div className="flex items-start justify-between gap-4 sm:items-center">
      <div className="min-w-0 pr-2">
        <p className="text-sm font-medium">{title}</p>
        <p className="mt-0.5 text-[13px] leading-snug text-ink-400">{desc}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}
