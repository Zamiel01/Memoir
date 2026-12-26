import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import type { EventSpace, MediaItem } from "../../types";
import { useEventMedia } from "../../stores/eventStore";
import { searchMedia, SEARCH_SUGGESTIONS } from "../../lib/search";
import { Lightbox } from "../../components/media/Lightbox";
import { Container } from "../../components/layout/Container";
import { Chip } from "../../components/ui/Badge";
import { Modal } from "../../components/ui/Modal";
import { IconDownload, IconSearch } from "../../components/icons";
import { fadeUp } from "../../lib/motion";
import { toast } from "../../stores/toastStore";
import {
  SemanticSearchClient,
  type SemanticSearchProgress,
} from "../../services/semanticSearch";

const AI_SEARCH_CONSENT_KEY = "memoir-ai-search-consent-v1";

type DisplayMediaItem = MediaItem & {
  url?: string;
  thumbnailUrl?: string;
  authorName?: string;
};

function hasAcceptedAISearch(): boolean {
  try {
    return window.localStorage.getItem(AI_SEARCH_CONSENT_KEY) === "accepted";
  } catch (error) {
    console.warn("Could not read AI search consent from browser storage:", error);
    return false;
  }
}

function saveAISearchConsent(): void {
  try {
    window.localStorage.setItem(AI_SEARCH_CONSENT_KEY, "accepted");
  } catch (error) {
    console.warn("Could not save AI search consent to browser storage:", error);
  }
}

function resolveSources(item: DisplayMediaItem) {
  const poster = item.thumb || item.poster || item.thumbnailUrl || "";
  const mediaUrl = item.src || item.url || "";
  const author = item.uploader || item.authorName || "";
  return { poster, mediaUrl, author };
}

function getDownloadFilename(item: DisplayMediaItem, mediaUrl: string) {
  const extDefault = item.kind === "video" ? "mp4" : "jpg";
  try {
    const pathname = new URL(mediaUrl, window.location.origin).pathname;
    const rawName = pathname.split("/").pop() || "";
    const cleanName = rawName.split("?")[0];
    if (cleanName && cleanName.includes(".")) return cleanName;
  } catch {
    // Fallback below
  }
  return `${item.id || "memory"}.${extDefault}`;
}

export function SearchPage() {
  const { event } = useOutletContext<{ event: EventSpace }>();
  const media = useEventMedia(event.id);
  const [params, setParams] = useSearchParams();

  const initial = params.get("q") ?? "";
  const [input, setInput] = useState(initial);
  const [query, setQuery] = useState(initial);
  const [tileAspect, setTileAspect] = useState<"portrait" | "square">("portrait");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});
  const [semanticEnabled, setSemanticEnabled] = useState(false);
  const [semanticResult, setSemanticResult] = useState<{
    query: string;
    items: MediaItem[];
  } | null>(null);
  const [semanticProgress, setSemanticProgress] =
    useState<SemanticSearchProgress | null>(null);
  const [semanticError, setSemanticError] = useState<string | null>(null);
  const [semanticWarning, setSemanticWarning] = useState<string | null>(null);
  const [semanticBusy, setSemanticBusy] = useState(false);
  const [showAIConsent, setShowAIConsent] = useState(false);
  const [aiConsentAccepted, setAIConsentAccepted] = useState(hasAcceptedAISearch);
  const semanticClient = useRef<SemanticSearchClient | null>(null);
  const requestNumber = useRef(0);

  const keywordResults = useMemo(() => searchMedia(media, query), [media, query]);
  const hasSemanticResult = semanticResult?.query === query;
  const results =
    semanticEnabled && semanticResult?.query === query
      ? semanticResult.items
      : keywordResults;

  const displayedItems = query ? results : media;

  useEffect(
    () => () => {
      requestNumber.current++;
      semanticClient.current?.dispose();
      semanticClient.current = null;
    },
    []
  );

  const markBroken = (id: string) => {
    setBrokenIds((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  };

  const downloadItem = async (item: DisplayMediaItem) => {
    const { mediaUrl, poster } = resolveSources(item);
    const targetUrl = mediaUrl || poster;
    if (!targetUrl) {
      toast("No downloadable file found for this memory.", "error");
      return;
    }

    setDownloadingId(item.id);
    const filename = getDownloadFilename(item, targetUrl);

    try {
      const response = await fetch(targetUrl);
      if (!response.ok) throw new Error("Download failed");
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      toast("Download started");
    } catch {
      const link = document.createElement("a");
      link.href = targetUrl;
      link.download = filename;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      link.remove();
    } finally {
      setDownloadingId(null);
    }
  };

  const cancelSemanticSearch = () => {
    requestNumber.current++;
    semanticClient.current?.dispose();
    semanticClient.current = null;
    setSemanticBusy(false);
    setSemanticProgress(null);
  };

  const runSearch = (value: string, useSemantic = semanticEnabled) => {
    const q = value.trim();
    const currentRequest = ++requestNumber.current;
    semanticClient.current?.dispose();
    semanticClient.current = null;

    setInput(q);
    setQuery(q);
    setLightboxIndex(null);
    setSemanticResult(null);
    setSemanticError(null);
    setSemanticWarning(null);
    setSemanticProgress(null);
    if (q) setParams({ q });
    else setParams({});

    if (!q || !useSemantic) {
      setSemanticBusy(false);
      return;
    }

    const client = new SemanticSearchClient();
    semanticClient.current = client;
    setSemanticBusy(true);
    void client
      .search(event.id, media, q, (progress) => {
        if (requestNumber.current === currentRequest) {
          setSemanticProgress(progress);
        }
      })
      .then((result) => {
        if (requestNumber.current !== currentRequest) return;
        setSemanticResult({ query: q, items: result.items });
        if (result.skippedImages > 0) {
          setSemanticWarning(
            `${result.skippedImages} ${
              result.skippedImages === 1 ? "memory could" : "memories could"
            } not be analyzed. Check your connection and image access, then search again.`
          );
        }
      })
      .catch((error: unknown) => {
        if (requestNumber.current !== currentRequest) return;
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setSemanticError(
          error instanceof Error
            ? error.message
            : "On-device AI search could not start. Showing keyword matches instead."
        );
      })
      .finally(() => {
        if (requestNumber.current === currentRequest) {
          setSemanticBusy(false);
          setSemanticProgress(null);
        }
      });
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    runSearch(input);
  };

  const runSuggestion = (suggestion: string) => {
    runSearch(suggestion);
  };

  const enableSemanticSearch = () => {
    setSemanticEnabled(true);
    if (query.trim()) runSearch(query, true);
  };

  const toggleSemanticSearch = () => {
    const nextEnabled = !semanticEnabled;
    if (!nextEnabled) {
      setSemanticEnabled(false);
      cancelSemanticSearch();
      setSemanticResult(null);
      setSemanticError(null);
      setSemanticWarning(null);
    } else if (aiConsentAccepted) {
      enableSemanticSearch();
    } else {
      setShowAIConsent(true);
    }
  };

  return (
    <Container className="py-6 sm:py-10">
      <motion.header
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        <h1 className="font-display text-2xl font-medium tracking-tight text-white sm:text-4xl">
          Search memories
        </h1>
        <p className="mt-1.5 max-w-md text-[13px] text-white sm:text-[14px]">
          Describe a moment in plain language, or search by words and captions.
        </p>

        <form onSubmit={onSubmit} className="relative mt-5 sm:mt-6">
          <IconSearch className="pointer-events-none absolute top-1/2 left-5 h-[18px] w-[18px] -translate-y-1/2 text-white" />
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={"the bride dancing"}
            aria-label="Search query"
            autoFocus
            className="h-13 w-full rounded-full border border-ink-700 bg-ink-900 pr-28 pl-13 text-[15px] text-white italic placeholder:text-white outline-none transition-colors hover:border-ink-600 focus:border-ink-500 sm:pr-32"
          />
          <button
            type="submit"
            className="absolute top-1/2 right-2 h-9 -translate-y-1/2 rounded-full border border-ink-600 bg-ink-800 px-4 text-[13px] font-medium text-white transition-transform active:scale-95"
          >
            Search
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-ink-700 bg-ink-900/80 px-4 py-3">
          <button
            type="button"
            aria-pressed={semanticEnabled}
            onClick={toggleSemanticSearch}
            className={`rounded-full border px-3.5 py-1.5 text-[13px] transition-colors ${
              semanticEnabled
                ? "border-white bg-ink-800 text-white"
                : "border-ink-500 text-white hover:border-white"
            }`}
          >
            {semanticEnabled ? "On-device AI on" : "Try on-device AI"}
          </button>
          <p className="text-[13px] leading-relaxed text-white">
            AI runs in this browser. First use may download about 150 MB of
            model weights. Your search index stays on this device.
          </p>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {SEARCH_SUGGESTIONS.map((s) => (
            <Chip
              key={s}
              active={query === s}
              onClick={() => runSuggestion(s)}
              className="border-ink-600 bg-ink-800 text-white hover:border-white hover:text-white"
            >
              {s}
            </Chip>
          ))}
        </div>
      </motion.header>

      <section className="mt-8 sm:mt-10">
        {query ? (
          <>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <motion.p
                  variants={fadeUp}
                  initial="initial"
                  animate="animate"
                  className="text-[14px] text-white"
                >
                  <span className="font-medium text-white">{results.length}</span>{" "}
                  {results.length === 1 ? "memory" : "memories"} matching{" "}
                  <span className="font-display italic">“{query}”</span>
                </motion.p>
                <p className="mt-0.5 text-[12px] text-ink-300">
                  {semanticEnabled && hasSemanticResult
                    ? "Ranked by on-device AI"
                    : semanticEnabled
                      ? "Keyword matches while AI search runs"
                      : "Keyword matching"}
                </p>
              </div>

              {results.length > 0 && (
                <AspectToggle value={tileAspect} onChange={setTileAspect} />
              )}
            </div>

            {semanticBusy && (
              <div
                className="mb-5 rounded-2xl border border-ink-700 bg-ink-900/70 p-4"
                role="status"
                aria-live="polite"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[13px] text-white">
                    {semanticProgress?.phase === "index"
                      ? `Preparing memories ${semanticProgress.completed} of ${semanticProgress.total}`
                      : semanticProgress?.message ?? "Preparing on-device AI search"}
                    {semanticProgress?.phase === "model" &&
                    semanticProgress.percent !== undefined
                      ? ` · ${Math.round(semanticProgress.percent)}%`
                      : ""}
                  </p>
                  <button
                    type="button"
                    onClick={cancelSemanticSearch}
                    className="shrink-0 text-[12px] text-white underline underline-offset-4 hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
                {semanticProgress?.phase === "model" &&
                  semanticProgress.percent !== undefined && (
                    <progress
                      className="mt-3 h-1.5 w-full accent-cream-50"
                      max={100}
                      value={semanticProgress.percent}
                      aria-label="AI model download progress"
                    />
                  )}
                {semanticProgress?.phase === "index" &&
                  semanticProgress.total > 0 && (
                    <progress
                      className="mt-3 h-1.5 w-full accent-cream-50"
                      max={semanticProgress.total}
                      value={semanticProgress.completed}
                      aria-label="Memory indexing progress"
                    />
                  )}
              </div>
            )}

            {semanticError && (
              <p className="mb-5 text-[13px] text-cream-50" role="alert">
                AI search could not run: {semanticError} Showing keyword matches
                instead.
              </p>
            )}
            {semanticWarning && (
              <p className="mb-5 text-[13px] text-cream-50" role="status">
                {semanticWarning}
              </p>
            )}

            {results.length > 0 ? (
              <UniformMediaGrid
                items={results}
                tileAspect={tileAspect}
                brokenIds={brokenIds}
                downloadingId={downloadingId}
                onMarkBroken={markBroken}
                onSelect={setLightboxIndex}
                onDownload={downloadItem}
              />
            ) : (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-ink-700 px-6 py-16 text-center">
                <p className="max-w-sm text-[15px] text-white">
                  {semanticEnabled
                    ? "No memories matched that description. Try another phrase or a suggestion above."
                    : "No keyword matches. Try on-device AI to search by what appears in the photos."}
                </p>
                {!semanticEnabled && media.length > 0 && !semanticError && (
                  <button
                    type="button"
                    onClick={toggleSemanticSearch}
                    className="mt-5 rounded-full border border-ink-600 bg-ink-800 px-5 py-2.5 text-[13px] font-medium text-white transition-transform active:scale-95"
                  >
                    Try AI search for this
                  </button>
                )}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="mb-5 flex items-center justify-between gap-3">
              <p className="text-[14px] text-white">
                <span className="font-medium text-white">{media.length}</span>{" "}
                {media.length === 1 ? "memory" : "memories"} in this space
              </p>

              {media.length > 0 && (
                <AspectToggle value={tileAspect} onChange={setTileAspect} />
              )}
            </div>

            {media.length > 0 ? (
              <UniformMediaGrid
                items={media}
                tileAspect={tileAspect}
                brokenIds={brokenIds}
                downloadingId={downloadingId}
                onMarkBroken={markBroken}
                onSelect={setLightboxIndex}
                onDownload={downloadItem}
              />
            ) : (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-ink-700 px-6 py-16 text-center">
                <p className="max-w-sm text-[14px] text-ink-300">
                  No memories have been added to this space yet.
                </p>
              </div>
            )}
          </>
        )}
      </section>

      <Lightbox
        items={displayedItems}
        index={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
      />

      <Modal
        open={showAIConsent}
        onClose={() => setShowAIConsent(false)}
        title="Use on-device AI search?"
      >
        <p className="text-[14px] leading-relaxed text-white">
          The first search may download about 150 MB of model weights, plus
          browser runtime files. Your browser analyzes event images on this
          device. The AI search index is saved only in this browser, and photos
          are not sent to an AI service.
        </p>
        <p className="mt-3 text-[13px] leading-relaxed text-white">
          You can keep using keyword search instead. The model is cached when
          possible, but your browser may clear cached files.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end sm:gap-3">
          <button
            type="button"
            onClick={() => setShowAIConsent(false)}
            className="w-full rounded-full border border-ink-600 px-4 py-2.5 text-[13px] text-white transition-colors hover:border-white sm:w-auto"
          >
            Not now
          </button>
          <button
            type="button"
            onClick={() => {
              saveAISearchConsent();
              setAIConsentAccepted(true);
              setShowAIConsent(false);
              enableSemanticSearch();
            }}
            className="w-full rounded-full border border-ink-600 bg-ink-800 px-4 py-2.5 text-[13px] font-medium text-white transition-transform active:scale-95 sm:w-auto"
          >
            Continue
          </button>
        </div>
      </Modal>
    </Container>
  );
}

function AspectToggle({
  value,
  onChange,
}: {
  value: "portrait" | "square";
  onChange: (next: "portrait" | "square") => void;
}) {
  return (
    <div
      className="flex shrink-0 items-center rounded-lg border border-ink-800 bg-ink-950/70 p-0.5"
      role="group"
      aria-label="Gallery tile ratio"
    >
      <button
        type="button"
        onClick={() => onChange("portrait")}
        className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
          value === "portrait"
            ? "bg-ink-800 text-cream-50"
            : "text-ink-400 hover:text-cream-50"
        }`}
      >
        4:5
      </button>
      <button
        type="button"
        onClick={() => onChange("square")}
        className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
          value === "square"
            ? "bg-ink-800 text-cream-50"
            : "text-ink-400 hover:text-cream-50"
        }`}
      >
        1:1
      </button>
    </div>
  );
}

function UniformMediaGrid({
  items,
  tileAspect,
  brokenIds,
  downloadingId,
  onMarkBroken,
  onSelect,
  onDownload,
}: {
  items: MediaItem[];
  tileAspect: "portrait" | "square";
  brokenIds: Record<string, boolean>;
  downloadingId: string | null;
  onMarkBroken: (id: string) => void;
  onSelect: (index: number) => void;
  onDownload: (item: DisplayMediaItem) => Promise<void>;
}) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-4 lg:gap-4">
      {items.map((rawItem, index) => {
        const item = rawItem as DisplayMediaItem;
        const isVideo = item.kind === "video";
        const { poster, mediaUrl, author } = resolveSources(item);
        const imageSrc = isVideo ? poster : mediaUrl || poster;
        const isBroken = !!brokenIds[item.id];
        const isDownloading = downloadingId === item.id;

        return (
          <article
            key={item.id}
            className="group overflow-hidden rounded-xl border border-ink-800/80 bg-ink-950 transition-colors hover:border-ink-600"
          >
            <button
              type="button"
              onClick={() => onSelect(index)}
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
                onError={() => onMarkBroken(item.id)}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            ) : (
              <img
                src={imageSrc}
                alt={author ? `Memory by ${author}` : "Event memory"}
                onError={() => onMarkBroken(item.id)}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            )}

            {isVideo && (
              <div className="pointer-events-none absolute left-2 top-2 flex items-center gap-1 rounded-full bg-ink-950/75 px-2 py-0.5 text-[10px] font-medium text-cream-50 backdrop-blur-sm">
                <svg className="h-2.5 w-2.5 fill-current" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
                Video
              </div>
            )}

            {author && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-950/80 via-ink-950/30 to-transparent px-2.5 pb-2 pt-6">
                <p className="truncate text-[11px] font-medium text-cream-50">
                  {author}
                </p>
              </div>
            )}
            </button>

            {item.status !== "uploading" && (
              <div className="flex min-h-11 items-center border-t border-ink-800/80 p-1">
                <button
                  type="button"
                  aria-label="Download memory"
                  disabled={isDownloading}
                  onClick={(e) => {
                    e.stopPropagation();
                    void onDownload(item);
                  }}
                  className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg text-[12px] font-medium text-ink-200 transition-colors hover:bg-ink-800 hover:text-cream-50 disabled:opacity-60"
                >
                  {isDownloading ? (
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-cream-50/30 border-t-cream-50" />
                  ) : (
                    <IconDownload className="h-3.5 w-3.5" />
                  )}
                  {isDownloading ? "Downloading…" : "Download"}
                </button>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
