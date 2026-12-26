import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { motion } from "framer-motion";
import type { EventSpace, MediaItem } from "../../types";
import { countKinds, useEventMedia } from "../../stores/eventStore";
import { useUploadStore } from "../../stores/uploadStore";
import { useUIStore } from "../../stores/uiStore";
import { readMediaFile } from "../../lib/media";
import { formatDate } from "../../lib/utils";
import { toast } from "../../stores/toastStore";
import { Lightbox } from "../../components/media/Lightbox";
import { Container } from "../../components/layout/Container";
import { btn } from "../../components/ui/Button";
import { IconCamera, IconDownload, IconGrid, IconPlay, IconSearch, IconUpload } from "../../components/icons";
import { fadeUp, staggerContainer } from "../../lib/motion";
import { IconButton } from "../../components/ui/Button";
import { downloadMedia, getMediaFilename } from "../../lib/download";

export function EventHomePage() {
  const { event } = useOutletContext<{ event: EventSpace }>();
  const media = useEventMedia(event.id);
  return <EventHomeContent event={event} media={media} />;
}

function EventHomeContent({ event, media }: { event: EventSpace; media: MediaItem[] }) {
  const navigate = useNavigate();
  const enqueue = useUploadStore((s) => s.enqueue);
  const setUploadsOpen = useUIStore((s) => s.setUploadsOpen);
  const fileRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const { photos, videos, people } = countKinds(media);
  const recent = media.slice(0, 12);

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    navigate(`/e/${event.slug}/search?q=${encodeURIComponent(query.trim())}`);
  };

  const onFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (!event.settings.allowUploads) {
      toast("The organizer has paused guest uploads.", "error");
      return;
    }
    let added = 0;
    for (const file of Array.from(files).slice(0, 20)) {
      try {
        const m = await readMediaFile(file);
        enqueue(event.id, m);
        added++;
      } catch {
        // Skip unsupported files silently.
      }
    }
    if (added > 0) {
      toast(`${added} ${added === 1 ? "memory" : "memories"} added — uploading`);
      setUploadsOpen(true);
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div>
      {/* Hero */}
      <section className="relative">
        <div className="relative h-[54dvh] min-h-80 w-full overflow-hidden bg-ink-850 sm:h-[62dvh]">
          <motion.img
            src={event.cover}
            alt=""
            initial={{ scale: 1.06, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/45 to-ink-950/10" />
          <div className="absolute inset-x-0 bottom-0">
            <Container className="pb-8 sm:pb-10">
              <motion.div
                variants={staggerContainer}
                initial="initial"
                animate="animate"
                className="flex flex-col"
              >
                <motion.p variants={fadeUp} className="text-[13px] font-medium tracking-wide text-ink-200">
                  {formatDate(event.date)}
                  {event.joinCode && <span className="ml-2 text-ink-400">· Private event</span>}
                </motion.p>
                <motion.h1
                  variants={fadeUp}
                  className="mt-2 max-w-2xl font-display text-4xl leading-[1.05] font-medium tracking-tight text-balance sm:text-6xl"
                >
                  {event.name}
                </motion.h1>
                {event.description && (
                  <motion.p
                    variants={fadeUp}
                    className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-200/90"
                  >
                    {event.description}
                  </motion.p>
                )}
                <motion.p variants={fadeUp} className="mt-5 text-sm text-ink-300">
                  <span className="font-medium text-cream-50">{photos}</span>{" "}
                  {photos === 1 ? "photo" : "photos"}
                  {videos > 0 && (
                    <>
                      <span className="mx-2 text-ink-600">·</span>
                      <span className="font-medium text-cream-50">{videos}</span>{" "}
                      {videos === 1 ? "video" : "videos"}
                    </>
                  )}
                  {people > 0 && (
                    <>
                      <span className="mx-2 text-ink-600">·</span>
                      <span className="font-medium text-cream-50">{people}</span>{" "}
                      {people === 1 ? "contributor" : "contributors"}
                    </>
                  )}
                </motion.p>
              </motion.div>
            </Container>
          </div>
        </div>
      </section>

      <Container className="py-8 sm:py-10">
        {/* Search */}
        <motion.form
          variants={fadeUp}
          initial="initial"
          whileInView="animate"
          viewport={{ once: true }}
          onSubmit={onSearch}
          className="relative"
        >
          <IconSearch className="pointer-events-none absolute top-1/2 left-5 h-[18px] w-[18px] -translate-y-1/2 text-ink-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={"Search memories — \u201cthe bride dancing\u201d"}
            aria-label="Search memories"
            className="h-13 w-full rounded-full border border-ink-700 bg-ink-900 pr-6 pl-13 text-[15px] text-cream-50 italic placeholder:text-ink-500 outline-none transition-colors hover:border-ink-600 focus:border-ink-500"
          />
        </motion.form>

        {/* Actions */}
        <motion.div
          variants={staggerContainer}
          initial="initial"
          whileInView="animate"
          viewport={{ once: true, margin: "-40px" }}
          className="mt-4 grid gap-3 sm:grid-cols-3"
        >
          <motion.div variants={fadeUp}>
            <ActionTile
              icon={<IconCamera />}
              title="Capture"
              desc="Take a photo or video now"
              onClick={() => navigate(`/e/${event.slug}/camera`)}
            />
          </motion.div>
          <motion.div variants={fadeUp}>
            <ActionTile
              icon={<IconUpload />}
              title="Upload"
              desc="Add photos from your camera roll"
              onClick={() => fileRef.current?.click()}
            />
          </motion.div>
          <motion.div variants={fadeUp}>
            <ActionTile
              icon={<IconGrid />}
              title="Gallery"
              desc={media.length > 0 ? `Browse all ${media.length} memories` : "The gallery is waiting"}
              onClick={() => navigate(`/e/${event.slug}/gallery`)}
            />
          </motion.div>
        </motion.div>

        <input
          ref={fileRef}
          type="file"
          accept="image/*,video/*"
          multiple
          className="hidden"
          onChange={(e) => onFiles(e.target.files)}
        />

        {/* Recent */}
        <section className="mt-12">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="font-display text-xl font-medium tracking-tight">
              {media.length === 0 ? "Be the first" : "Recent memories"}
            </h2>
            {media.length > 0 && (
              <Link
                to={`/e/${event.slug}/gallery`}
                className="text-[13px] text-ink-400 transition-colors hover:text-cream-50"
              >
                View all →
              </Link>
            )}
          </div>

          {media.length === 0 ? (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-ink-700 px-6 py-16 text-center">
              <p className="max-w-sm text-[15px] text-ink-400">
                No memories have been contributed yet. Capture the moment — it
                will appear here for everyone.
              </p>
              <Link
                to={`/e/${event.slug}/camera`}
                className={btn({ variant: "primary" }, "mt-6")}
              >
                Open the camera
              </Link>
            </div>
          ) : (
            <div className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
              {recent.map((m, i) => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.03 }}
                  className="group relative h-32 w-27 shrink-0 snap-start overflow-hidden rounded-xl bg-ink-850 sm:h-36 sm:w-32"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(i)}
                    className="h-full w-full"
                    aria-label={m.caption ?? "View memory"}
                  >
                    <img
                      src={m.thumb}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    {m.kind === "video" && (
                      <span className="absolute right-1.5 bottom-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-ink-950/70 text-cream-50 backdrop-blur-sm">
                        <IconPlay className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </button>
                  <IconButton
                    label="Download memory"
                    solid
                    onClick={(e) => {
                      e.stopPropagation();
                      void downloadMedia(m.src, getMediaFilename(m, event.slug)).then(
                        () => toast("Download started"),
                        () => toast("Could not download that memory.", "error")
                      );
                    }}
                    className="absolute top-1.5 right-1.5 h-8 w-8"
                  >
                    <IconDownload className="h-3.5 w-3.5" />
                  </IconButton>
                </motion.div>
              ))}
            </div>
          )}
        </section>
      </Container>

      <Lightbox
        items={recent}
        index={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
      />
    </div>
  );
}

function ActionTile({
  icon,
  title,
  desc,
  onClick,
}: {
  icon: ReactNode;
  title: string;
  desc: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full flex-col items-start rounded-2xl border border-ink-800 bg-ink-900/60 p-5 text-left transition-all duration-300 hover:border-ink-600 hover:bg-ink-850 active:scale-[0.99]"
    >
      <span className="text-ink-300 transition-colors duration-300 group-hover:text-cream-50">
        {icon}
      </span>
      <span className="mt-4 font-medium">{title}</span>
      <span className="mt-1 text-[13px] text-ink-400">{desc}</span>
    </button>
  );
}