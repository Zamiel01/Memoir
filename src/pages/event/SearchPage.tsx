import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import type { EventSpace, MediaItem } from "../../types";
import { useEventMedia } from "../../stores/eventStore";
import { searchMedia, SEARCH_SUGGESTIONS } from "../../lib/search";
import { MasonryGallery } from "../../components/media/MasonryGallery";
import { Lightbox } from "../../components/media/Lightbox";
import { Container } from "../../components/layout/Container";
import { Chip } from "../../components/ui/Badge";
import { Modal } from "../../components/ui/Modal";
import { IconSearch } from "../../components/icons";
import { fadeUp } from "../../lib/motion";
import {
  SemanticSearchClient,
  type SemanticSearchProgress,
} from "../../services/semanticSearch";

const AI_SEARCH_CONSENT_KEY = "memoir-ai-search-consent-v1";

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

export function SearchPage() {
  const { event } = useOutletContext<{ event: EventSpace }>();
  const media = useEventMedia(event.id);
  const [params, setParams] = useSearchParams();

  const initial = params.get("q") ?? "";
  const [input, setInput] = useState(initial);
  const [query, setQuery] = useState(initial);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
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

  useEffect(
    () => () => {
      requestNumber.current++;
      semanticClient.current?.dispose();
      semanticClient.current = null;
    },
    []
  );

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
            `${result.skippedImages} ${result.skippedImages === 1 ? "memory could" : "memories could"} not be analyzed. Check your connection and image access, then search again.`
          );
        }
      })
      .catch((error: unknown) => {
        if (requestNumber.current !== currentRequest) return;
        if (
          error instanceof DOMException &&
          error.name === "AbortError"
        ) {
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
    <Container className="py-8 sm:py-10">
      <motion.header
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        <h1 className="font-display text-3xl font-medium tracking-tight text-white sm:text-4xl">
          Search memories
        </h1>
        <p className="mt-1.5 max-w-md text-[14px] text-white">
          Describe a moment in plain language, or search by words and captions.
        </p>

        <form onSubmit={onSubmit} className="relative mt-6">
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

      <section className="mt-10">
        {query ? (
          <>
            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
              <motion.p variants={fadeUp} initial="initial" animate="animate" className="text-[14px] text-white">
                <span className="font-medium text-white">{results.length}</span>{" "}
                {results.length === 1 ? "memory" : "memories"} matching{" "}
                <span className="font-display italic">“{query}”</span>
              </motion.p>
              <p className="text-[12px] text-white">
                {semanticEnabled && hasSemanticResult
                  ? "Ranked by on-device AI"
                  : semanticEnabled
                    ? "Keyword matches while AI search runs"
                    : "Keyword matching"}
              </p>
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
                AI search could not run: {semanticError} Showing keyword matches instead.
              </p>
            )}
            {semanticWarning && (
              <p className="mb-5 text-[13px] text-cream-50" role="status">
                {semanticWarning}
              </p>
            )}
            {results.length > 0 ? (
              <MasonryGallery items={results} onSelect={(i) => setLightboxIndex(i)} />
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
            <div className="mb-5 flex items-baseline justify-between">
              <p className="text-[14px] text-white">
                <span className="font-medium text-white">{media.length}</span>{" "}
                {media.length === 1 ? "memory" : "memories"} in this space
              </p>
            </div>
            <MasonryGallery items={media} onSelect={(i) => setLightboxIndex(i)} />
          </>
        )}
      </section>

      <Lightbox
        items={query ? results : media}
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
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setShowAIConsent(false)}
            className="rounded-full border border-ink-600 px-4 py-2.5 text-[13px] text-white transition-colors hover:border-white"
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
            className="rounded-full border border-ink-600 bg-ink-800 px-4 py-2.5 text-[13px] font-medium text-white transition-transform active:scale-95"
          >
            Continue
          </button>
        </div>
      </Modal>
    </Container>
  );
}