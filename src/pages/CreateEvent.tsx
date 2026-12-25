import { useMemo, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useAuthStore } from "../stores/authStore";
import { createEventFirestore } from "../services/events";
import { toast } from "../stores/toastStore";
import { Container } from "../components/layout/Container";
import { Button } from "../components/ui/Button";
import { Field, Input, Textarea } from "../components/ui/Field";
import { Switch } from "../components/ui/Switch";
import { cn, fileToDataUrl, generateJoinCode, slugify } from "../lib/utils";
import { fadeUp, staggerContainer } from "../lib/motion";
import { IconClose, IconRefresh } from "../components/icons";

const MAX_NAME_LENGTH = 60;
const MAX_DESC_LENGTH = 220;

export type EventCategory = "All" | "Tech" | "Community" | "Weddings" | "Meetings";

export interface CoverOption {
  id: string;
  label: string;
  category: Exclude<EventCategory, "All">;
  url: string;
}

export const COVER_OPTIONS: CoverOption[] = [
  {
    id: "tech-conference",
    label: "Tech Conference",
    category: "Tech",
    url: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "dev-summit",
    label: "Developer Summit",
    category: "Tech",
    url: "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "workshop-lab",
    label: "Hands-on Workshop",
    category: "Tech",
    url: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "community-meetup",
    label: "Community Meetup",
    category: "Community",
    url: "https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "wedding-reception",
    label: "Wedding Celebration",
    category: "Weddings",
    url: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80",
  },
  {
    id: "team-meeting",
    label: "Team Offsite",
    category: "Meetings",
    url: "https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1200&q=80",
  },
];

const CATEGORIES: EventCategory[] = ["All", "Tech", "Community", "Weddings", "Meetings"];

function parseDateParts(dateStr: string): { month: string; day: string; year: string } {
  if (!dateStr) return { month: "TBD", day: "--", year: "" };
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return { month: "TBD", day: "--", year: "" };
  return {
    month: parsed.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
    day: parsed.toLocaleDateString("en-US", { day: "2-digit" }),
    year: String(parsed.getFullYear()),
  };
}

export function CreateEventPage() {
  const organizer = useAuthStore((s) => s.user);
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState("");
  const [selectedCover, setSelectedCover] = useState<CoverOption>(COVER_OPTIONS[0]);
  const [customCover, setCustomCover] = useState<string | null>(null);
  const [joinCodeEnabled, setJoinCodeEnabled] = useState(false);
  const [joinCode, setJoinCode] = useState(generateJoinCode);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const activeCoverUrl = customCover ?? selectedCover.url;
  const activeCoverLabel = customCover ? "Custom upload" : selectedCover.label;
  const activeCategory = customCover ? "Custom" : selectedCover.category;
  const previewSlug = slugify(name || "your-event");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Give your event space a name.");
      return;
    }
    if (!organizer || organizer.anonymous) {
      setError("Sign in as an organizer to create a space.");
      return;
    }

    setBusy(true);
    try {
      const event = await createEventFirestore(
        {
          name: name.trim(),
          description: description.trim(),
          date,
          cover: activeCoverUrl,
          joinCode: joinCodeEnabled ? joinCode : undefined,
          settings: { allowUploads: true, faceSearch: false },
        },
        organizer.uid,
        organizer.name
      );
      toast("Event space created. Share the link!");
      navigate(`/events/${event.id}`, { replace: true });
    } catch (err) {
      toast((err as Error).message || "Could not create the event space.", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Container className="py-10 sm:py-16">
      <div className="grid gap-10 lg:grid-cols-[1fr_392px] lg:gap-14">
        {/* Form Column */}
        <motion.div variants={staggerContainer} initial="initial" animate="animate">
          <motion.header variants={fadeUp} className="mb-8">
            <p className="eyebrow">New space</p>
            <h1 className="mt-2 font-display text-3xl font-medium tracking-tight sm:text-5xl">
              Create an event space
            </h1>
            <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-ink-400">
              One link, one QR code, and a shared gallery for everyone&apos;s memories.
            </p>
          </motion.header>

          <motion.form variants={fadeUp} onSubmit={handleSubmit} className="flex flex-col gap-6">
            {/* Section 1: Event Details */}
            <section className="rounded-2xl border border-ink-800 bg-ink-900/40 p-5 sm:p-6">
              <h2 className="mb-5 text-sm font-medium text-cream-50">Event details</h2>

              <div className="flex flex-col gap-5">
                <Field
                  label="Event name"
                  error={error}
                  hint={`${name.length}/${MAX_NAME_LENGTH}`}
                >
                  <Input
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (error) setError("");
                    }}
                    placeholder="Annual Tech Summit"
                    autoFocus
                    maxLength={MAX_NAME_LENGTH}
                    aria-invalid={Boolean(error)}
                  />
                </Field>

                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Event date">
                    <Input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                    />
                  </Field>
                </div>

                <Field
                  label="Description"
                  hint={`Optional · ${description.length}/${MAX_DESC_LENGTH}`}
                >
                  <Textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Share a quick note for everyone joining…"
                    maxLength={MAX_DESC_LENGTH}
                    rows={3}
                  />
                </Field>
              </div>
            </section>

            {/* Section 2: Cover Image */}
            <section className="rounded-2xl border border-ink-800 bg-ink-900/40 p-5 sm:p-6">
              <CoverPicker
                selectedId={selectedCover.id}
                customCover={customCover}
                onSelectPreset={(option) => {
                  setSelectedCover(option);
                  setCustomCover(null);
                }}
                onUploadCustom={setCustomCover}
                onClearCustom={() => setCustomCover(null)}
              />
            </section>

            {/* Section 3: Access & Privacy */}
            <section className="rounded-2xl border border-ink-800 bg-ink-900/40 p-5 sm:p-6">
              <PrivacySettings
                enabled={joinCodeEnabled}
                joinCode={joinCode}
                onToggle={setJoinCodeEnabled}
                onRegenerate={() => setJoinCode(generateJoinCode())}
              />
            </section>

            {/* Actions */}
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <Button type="submit" variant="primary" size="lg" disabled={busy}>
                {busy ? "Creating space…" : "Create event space"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="lg"
                onClick={() => navigate("/dashboard")}
                disabled={busy}
              >
                Cancel
              </Button>
            </div>
          </motion.form>
        </motion.div>

        {/* Live Preview Column */}
        <motion.aside
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="lg:block"
        >
          <div className="sticky top-24">
            <EventPreviewCard
              coverUrl={activeCoverUrl}
              coverLabel={activeCoverLabel}
              category={activeCategory}
              name={name}
              date={date}
              description={description}
              slug={previewSlug}
              isPrivate={joinCodeEnabled}
              joinCode={joinCode}
              organizerName={organizer?.name}
            />
          </div>
        </motion.aside>
      </div>
    </Container>
  );
}

/* -------------------------------------------------------------------------- */
/* Sub-components                                                             */
/* -------------------------------------------------------------------------- */

interface CoverPickerProps {
  selectedId: string;
  customCover: string | null;
  onSelectPreset: (cover: CoverOption) => void;
  onUploadCustom: (dataUrl: string) => void;
  onClearCustom: () => void;
}

function CoverPicker({
  selectedId,
  customCover,
  onSelectPreset,
  onUploadCustom,
  onClearCustom,
}: CoverPickerProps) {
  const [activeCategory, setActiveCategory] = useState<EventCategory>("All");
  const fileRef = useRef<HTMLInputElement>(null);

  const visibleCovers = useMemo(() => {
    if (activeCategory === "All") return COVER_OPTIONS;
    return COVER_OPTIONS.filter((item) => item.category === activeCategory);
  }, [activeCategory]);

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      onUploadCustom(dataUrl);
    } catch {
      toast("Could not read that image.", "error");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-medium text-cream-50">Cover image</h2>
          <p className="mt-0.5 text-[13px] text-ink-400">
            Choose a preset for your event type or upload your own banner.
          </p>
        </div>
        {customCover && (
          <button
            type="button"
            onClick={onClearCustom}
            className="flex items-center gap-1 rounded-md px-2 py-1 text-[12px] text-ink-400 transition-colors hover:bg-ink-800 hover:text-cream-50"
          >
            <IconClose className="h-3.5 w-3.5" />
            Remove custom
          </button>
        )}
      </div>

      <div className="mb-4 flex flex-wrap gap-1.5">
        {CATEGORIES.map((category) => {
          const isSelected = activeCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setActiveCategory(category)}
              aria-pressed={isSelected}
              className={cn(
                "rounded-full border px-3 py-1 text-[12px] font-medium transition-colors",
                isSelected
                  ? "border-cream-50 bg-cream-50 text-ink-950"
                  : "border-ink-800 bg-ink-950/60 text-ink-400 hover:border-ink-700 hover:text-cream-50"
              )}
            >
              {category}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {visibleCovers.map((option) => {
          const isActive = !customCover && selectedId === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onSelectPreset(option)}
              aria-label={`Choose ${option.label} cover`}
              aria-pressed={isActive}
              title={`${option.label} (${option.category})`}
              className={cn(
                "group relative aspect-[4/3] overflow-hidden rounded-xl border text-left transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cream-50",
                isActive
                  ? "border-cream-50 ring-2 ring-cream-50/30"
                  : "border-ink-700/80 opacity-80 hover:opacity-100"
              )}
            >
              <img
                src={option.url}
                alt={option.label}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-950/95 via-ink-950/55 to-transparent px-2.5 pb-2 pt-6">
                <span className="block truncate text-[11px] font-medium text-cream-50">
                  {option.label}
                </span>
                <span className="block text-[10px] text-ink-400">{option.category}</span>
              </div>
              {isActive && (
                <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-cream-50 text-[11px] font-semibold text-ink-950 shadow">
                  ✓
                </span>
              )}
            </button>
          );
        })}

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFileChange(e.target.files?.[0])}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className={cn(
            "relative flex aspect-[4/3] flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border border-dashed text-[12px] font-medium transition-all duration-200",
            customCover
              ? "border-cream-50 ring-2 ring-cream-50/30"
              : "border-ink-700 bg-ink-950/50 text-ink-400 hover:border-ink-500 hover:text-cream-50"
          )}
        >
          {customCover ? (
            <>
              <img src={customCover} alt="Custom cover" className="h-full w-full object-cover" />
              <span className="absolute inset-0 flex items-center justify-center bg-ink-950/55 text-[11px] text-cream-50 opacity-0 transition-opacity hover:opacity-100">
                Change banner
              </span>
            </>
          ) : (
            <>
              <span>+ Upload banner</span>
              <span className="text-[10px] font-normal text-ink-500">PNG, JPG, WebP</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

interface PrivacySettingsProps {
  enabled: boolean;
  joinCode: string;
  onToggle: (enabled: boolean) => void;
  onRegenerate: () => void;
}

function PrivacySettings({ enabled, joinCode, onToggle, onRegenerate }: PrivacySettingsProps) {
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(joinCode);
      toast("Join code copied.");
    } catch {
      toast("Could not copy join code.", "error");
    }
  };

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-medium text-cream-50">Private event</h2>
          <p className="mt-1 text-[13px] text-ink-400">
            Require a join code so only invited guests can view and upload.
          </p>
        </div>
        <Switch checked={enabled} onChange={onToggle} label="Require a join code" />
      </div>

      <AnimatePresence initial={false}>
        {enabled && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-ink-800/80 pt-5">
              <button
                type="button"
                onClick={handleCopy}
                title="Click to copy join code"
                className="rounded-xl border border-ink-700 bg-ink-950 px-4 py-2 font-display text-lg font-medium tracking-[0.22em] text-cream-50 transition-colors hover:border-ink-500"
              >
                {joinCode}
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="text-[13px] text-ink-400 transition-colors hover:text-cream-50"
              >
                Copy
              </button>
              <span className="text-ink-700">·</span>
              <button
                type="button"
                onClick={onRegenerate}
                className="flex items-center gap-1.5 text-[13px] text-ink-400 transition-colors hover:text-cream-50"
              >
                <IconRefresh className="h-4 w-4" />
                New code
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface EventPreviewCardProps {
  coverUrl: string;
  coverLabel: string;
  category: string;
  name: string;
  date: string;
  description: string;
  slug: string;
  isPrivate: boolean;
  joinCode: string;
  organizerName?: string;
}

function EventPreviewCard({
  coverUrl,
  coverLabel,
  category,
  name,
  date,
  description,
  slug,
  isPrivate,
  joinCode,
  organizerName,
}: EventPreviewCardProps) {
  const { month, day, year } = parseDateParts(date);
  const fullUrl = `memoir.app/e/${slug}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(`https://${fullUrl}`);
      toast("Event link copied.");
    } catch {
      toast("Could not copy link.", "error");
    }
  };

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="eyebrow">Live preview</p>
        <span className="text-[11px] text-ink-500">Guest pass view</span>
      </div>

      <article className="group overflow-hidden rounded-3xl border border-ink-800/90 bg-ink-900 shadow-2xl shadow-black/35">
        {/* Clean Media Header */}
        <div className="relative aspect-[16/10] overflow-hidden bg-ink-850">
          <img
            src={coverUrl}
            alt={coverLabel}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/30 to-transparent" />

          {/* Bottom title + date chip */}
          <div className="absolute inset-x-4 bottom-3.5 flex items-end gap-3">
            <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl border border-white/15 bg-ink-950/80 text-center backdrop-blur-md">
              <span className="text-[9px] font-semibold tracking-widest text-ink-400">
                {month}
              </span>
              <span className="font-display text-base font-semibold leading-none text-cream-50">
                {day}
              </span>
            </div>

            <div className="min-w-0 flex-1">
              {year && (
                <p className="text-[11px] font-medium text-ink-300/90">{year}</p>
              )}
              <h3 className="truncate font-display text-xl font-medium tracking-tight text-cream-50">
                {name.trim() || "Untitled event"}
              </h3>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-5">
          <div className="mb-3 flex items-center gap-2 text-[11px] font-medium text-ink-400">
            <span>{category}</span>
            <span className="text-ink-700">·</span>
            <span className={cn(isPrivate && "text-amber-200/90")}>
              {isPrivate ? `Code · ${joinCode}` : "Open space"}
            </span>
          </div>

          {description.trim() ? (
            <p className="line-clamp-2 text-[13px] leading-relaxed text-ink-300">
              {description.trim()}
            </p>
          ) : (
            <p className="text-[13px] leading-relaxed text-ink-500">
              Add a short note for attendees — guests can upload photos without creating an account.
            </p>
          )}

          {/* Host & Link Strip */}
          <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-ink-800/90 bg-ink-950/70 px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-ink-500">Space URL</p>
              <p className="truncate text-[12px] text-ink-300">{fullUrl}</p>
            </div>
            <button
              type="button"
              onClick={handleCopyLink}
              className="shrink-0 rounded-lg border border-ink-700 bg-ink-900 px-2.5 py-1 text-[11px] font-medium text-cream-50 transition-colors hover:border-ink-500 hover:bg-ink-800"
            >
              Copy
            </button>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-ink-800/70 pt-3.5 text-[12px] text-ink-400">
            <span className="truncate">
              Host: <strong className="font-medium text-cream-50">{organizerName ?? "You"}</strong>
            </span>
            <span className="text-ink-500">QR ready</span>
          </div>
        </div>
      </article>
    </div>
  );
}
