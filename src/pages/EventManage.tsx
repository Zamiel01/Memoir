import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import QRCode from "qrcode";
import { motion } from "framer-motion";
import {
  countKinds,
  useEventById,
  useEventMedia,
  useEventStore,
} from "../stores/eventStore";
import { deleteEventFirestore, updateEventFirestore } from "../services/events";
import { removeMediaDoc } from "../services/media";
import { downloadMedia, getMediaFilename } from "../lib/download";
import { shareLink } from "../lib/share";
import { useFirestoreStore } from "../stores/firestoreStore";
import { NotFoundPage } from "./NotFound";
import { Container } from "../components/layout/Container";
import { Button } from "../components/ui/Button";
import { Switch } from "../components/ui/Switch";
import { Modal } from "../components/ui/Modal";
import { Badge } from "../components/ui/Badge";
import { Lightbox } from "../components/media/Lightbox";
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

type MediaFilter = "all" | "photo" | "video";

function getMediaSources(item: unknown): {
  poster?: string;
  mediaUrl?: string;
  author?: string;
} {
  if (!item || typeof item !== "object") return {};
  const record = item as Record<string, unknown>;
  const pickString = (keys: string[]) => {
    for (const key of keys) {
      const value = record[key];
      if (typeof value === "string" && value.trim().length > 0) {
        return value;
      }
    }
    return undefined;
  };

  return {
    poster: pickString(["thumbnailUrl", "posterUrl", "thumbUrl", "previewUrl"]),
    mediaUrl: pickString([
      "url",
      "src",
      "secureUrl",
      "secure_url",
      "mediaUrl",
      "downloadUrl",
    ]),
    author: pickString(["authorName", "uploader", "createdByName", "guestName"]),
  };
}

export function EventManagePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const event = useEventById(id);
  const lookupStatus = useFirestoreStore((s) =>
    id ? s.eventLookups[id] : undefined
  );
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
  const [filter, setFilter] = useState<MediaFilter>("all");
  const [aspect, setAspect] = useState<"square" | "portrait">("portrait");
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});

  const markBroken = (mediaId: string) => {
    setBrokenIds((prev) => (prev[mediaId] ? prev : { ...prev, [mediaId]: true }));
  };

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
  const galleryShareUrl = useMemo(
    () => (event ? `${window.location.origin}/e/${event.slug}/gallery` : ""),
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

  const filteredItems = useMemo(() => {
    return media
      .map((item, originalIndex) => ({ item, originalIndex }))
      .filter(({ item }) => {
        if (filter === "all") return true;
        const isVideo = item.kind === "video";
        return filter === "video" ? isVideo : !isVideo;
      });
  }, [media, filter]);

  if (!event) {
    if (lookupStatus === "missing") return <NotFoundPage />;
    if (lookupStatus === "error") {
      return (
        <Container className="py-16 text-center text-sm text-ink-400">
          Could not load this event space. Check your connection and refresh the
          page.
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

  const copyGalleryLink = async () => {
    try {
      await navigator.clipboard.writeText(galleryShareUrl);
      toast("Gallery link copied to clipboard");
    } catch {
      toast("Could not copy the gallery link.", "error");
    }
  };

  const shareGallery = async () => {
    try {
      const result = await shareLink({
        title: `${event.name} gallery`,
        text: `View the photos and videos from ${event.name}.`,
        url: galleryShareUrl,
      });
      if (result === "copied") toast("Gallery link copied to clipboard");
    } catch {
      toast("Could not share the gallery link.", "error");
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
      toast(
        (err as Error).message || "Could not remove that memory.",
        "error"
      );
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
      <motion.div
        variants={staggerContainer}
        initial="initial"
        animate="animate"
      >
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
                <p className="mb-2 text-[12px] text-ink-400">
                  Share a link that opens the gallery directly:
                </p>
                <div className="mb-4 flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={copyGalleryLink}
                    className="justify-center"
                  >
                    <IconCopy className="h-4 w-4" /> Copy gallery link
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={shareGallery}
                    className="justify-center"
                  >
                    <IconShare className="h-4 w-4" /> Share gallery
                  </Button>
                </div>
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

          {/* Right column: redesigned uniform contributions gallery */}
          <motion.section
            variants={fadeUp}
            className="min-w-0 rounded-2xl border border-ink-800 bg-ink-900/60 p-5 sm:p-6"
          >
            {/* Gallery header & controls */}
            <div className="mb-5 flex flex-col gap-4 border-b border-ink-800/80 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="font-display text-lg font-medium tracking-tight">
                    Contributions
                  </h2>
                  <span className="rounded-full bg-ink-800 px-2.5 py-0.5 text-xs font-medium text-ink-300">
                    {media.length}
                  </span>
                </div>
                <p className="mt-0.5 text-[13px] text-ink-400">
                  {media.length === 0
                    ? "Waiting for the first memory"
                    : `${photos} ${photos === 1 ? "photo" : "photos"}${
                        videos > 0
                          ? ` · ${videos} ${videos === 1 ? "video" : "videos"}`
                          : ""
                      } from ${people} ${
                        people === 1 ? "contributor" : "contributors"
                      }`}
                </p>
              </div>

              {media.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {/* Filter pills */}
                  <div className="flex items-center rounded-xl border border-ink-800 bg-ink-950/70 p-1">
                    {(
                      [
                        { id: "all", label: "All", count: media.length },
                        { id: "photo", label: "Photos", count: photos },
                        { id: "video", label: "Videos", count: videos },
                      ] as const
                    ).map((tab) => {
                      if (tab.id === "video" && videos === 0) return null;
                      const active = filter === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setFilter(tab.id)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                            active
                              ? "bg-cream-50 text-ink-950"
                              : "text-ink-400 hover:text-cream-50"
                          }`}
                        >
                          {tab.label}
                          <span
                            className={`ml-1.5 text-[11px] ${
                              active ? "text-ink-600" : "text-ink-500"
                            }`}
                          >
                            {tab.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Uniform tile shape toggle */}
                  <div
                    className="flex items-center rounded-xl border border-ink-800 bg-ink-950/70 p-1"
                    role="group"
                    aria-label="Gallery tile shape"
                  >
                    <button
                      type="button"
                      onClick={() => setAspect("portrait")}
                      title="Portrait tiles (4:5)"
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                        aspect === "portrait"
                          ? "bg-ink-800 text-cream-50"
                          : "text-ink-400 hover:text-cream-50"
                      }`}
                    >
                      4:5
                    </button>
                    <button
                      type="button"
                      onClick={() => setAspect("square")}
                      title="Square tiles (1:1)"
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                        aspect === "square"
                          ? "bg-ink-800 text-cream-50"
                          : "text-ink-400 hover:text-cream-50"
                      }`}
                    >
                      1:1
                    </button>
                  </div>
                </div>
              )}
            </div>

            {media.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-ink-700 bg-ink-950/40 px-5 py-16 text-center sm:px-6 sm:py-20">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-ink-800 bg-ink-900 text-ink-400">
                  <svg
                    className="h-6 w-6"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect width="18" height="18" x="3" y="3" rx="3" />
                    <circle cx="9" cy="9" r="2" />
                    <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                  </svg>
                </div>
                <p className="mt-4 text-sm font-medium text-cream-50">
                  Nothing contributed yet
                </p>
                <p className="mt-1.5 max-w-xs text-[13px] leading-relaxed text-ink-400">
                  Share the QR code or link so guests can start dropping photos
                  and videos into this space.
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
            ) : filteredItems.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-ink-800 py-14 text-center">
                <p className="text-sm text-ink-300">
                  No {filter === "video" ? "videos" : "photos"} match this
                  filter yet.
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-3"
                  onClick={() => setFilter("all")}
                >
                  Show all memories
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-3.5 xl:grid-cols-4">
                {filteredItems.map(({ item, originalIndex }) => {
                  const isVideo = item.kind === "video";
                  const { poster, mediaUrl, author } = getMediaSources(item);
                  const imageSrc = isVideo ? poster : mediaUrl || poster;
                  const isBroken = !!brokenIds[item.id];

                  return (
                    <article
                      key={item.id}
                      className="group overflow-hidden rounded-xl border border-ink-800/80 bg-ink-950 transition-all duration-300 hover:border-ink-600 hover:shadow-lg hover:shadow-black/30"
                    >
                      <button
                        type="button"
                        onClick={() => setLightboxIndex(originalIndex)}
                        aria-label={item.caption ? `View ${item.caption}` : "View memory"}
                        className={`relative block w-full text-left focus:outline-none focus:ring-2 focus:ring-inset focus:ring-cream-50/40 ${
                          aspect === "square" ? "aspect-square" : "aspect-[4/5]"
                        }`}
                      >
                      {isBroken || (!imageSrc && !mediaUrl) ? (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 px-3 text-center text-ink-500">
                          <span className="text-xs font-medium text-ink-400">
                            Media unavailable
                          </span>
                          <span className="text-[11px]">Click to inspect</span>
                        </div>
                      ) : isVideo && !poster && mediaUrl ? (
                        <video
                          src={`${mediaUrl}#t=0.1`}
                          muted
                          playsInline
                          preload="metadata"
                          onError={() => markBroken(item.id)}
                          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                        />
                      ) : (
                        <img
                          src={imageSrc}
                          alt={author ? `Memory by ${author}` : "Event memory"}
                          onError={() => markBroken(item.id)}
                          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                        />
                      )}

                      {/* Subtle top & bottom gradient scrims for legibility */}
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950/75 via-transparent to-ink-950/35 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                      {/* Video badge (always visible) */}
                      {isVideo && (
                        <div className="pointer-events-none absolute left-2.5 top-2.5 flex items-center gap-1 rounded-full bg-ink-950/75 px-2 py-0.5 text-[11px] font-medium text-cream-50 backdrop-blur-md">
                          <svg
                            className="h-3 w-3 fill-current"
                            viewBox="0 0 24 24"
                          >
                            <path d="M8 5v14l11-7z" />
                          </svg>
                          Video
                        </div>
                      )}

                      {/* Author caption on hover */}
                      {author && (
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-2.5 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                          <p className="truncate text-xs font-medium text-cream-50">
                            {author}
                          </p>
                        </div>
                      )}
                      </button>

                      {item.status !== "uploading" && (
                        <div className="flex min-h-11 items-center gap-1 border-t border-ink-800/80 p-1">
                          <button
                            type="button"
                            aria-label="Download memory"
                            onClick={(e) => {
                              e.stopPropagation();
                              void downloadMedia(item.src, getMediaFilename(item, event.slug)).then(
                                () => toast("Download started"),
                                () => toast("Could not download that memory.", "error")
                              );
                            }}
                            className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg text-[12px] font-medium text-ink-200 transition-colors hover:bg-ink-800 hover:text-cream-50"
                          >
                            <IconDownload className="h-3.5 w-3.5" />
                            Download
                          </button>
                          <button
                            type="button"
                            aria-label="Delete memory"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPendingDelete(item.id);
                            }}
                            className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg text-[12px] font-medium text-red-300 transition-colors hover:bg-red-950/50 hover:text-red-100"
                          >
                            <IconTrash className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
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
          Delete {event.name}, its gallery records, and guest access for
          everyone? This cannot be undone. Original files in Cloudinary may
          remain stored.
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
