import { useEffect } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEMO_EVENTS, getDemoMedia } from "../data/seed";
import type { EventSpace, MediaItem, Organizer } from "../types";
import { slugify, uid } from "../lib/utils";
import {
  useFirestoreStore,
  watchEvent,
  watchMedia,
  watchPublicEvents,
} from "./firestoreStore";

interface EventState {
  userEvents: EventSpace[];
  /** Media uploaded in this session/browser, keyed by eventId. */
  userMedia: Record<string, MediaItem[]>;
  organizer: Organizer | null;

  signIn: (email: string) => void;
  signOut: () => void;

  createEvent: (data: {
    name: string;
    description: string;
    date: string;
    cover: string;
    joinCode?: string;
    settings?: EventSpace["settings"];
  }) => EventSpace;
  updateEvent: (id: string, patch: Partial<Omit<EventSpace, "id" | "createdAt">>) => void;
  deleteEvent: (id: string) => void;

  addMedia: (eventId: string, media: MediaItem) => void;
  removeMedia: (eventId: string, mediaId: string) => void;
}

export const useEventStore = create<EventState>()(
  persist(
    (set, get) => ({
      userEvents: [],
      userMedia: {},
      organizer: null,

      signIn: (email) => {
        const name = email.split("@")[0].replace(/[._-]+/g, " ").trim() || "Organizer";
        set({ organizer: { email, name: name.charAt(0).toUpperCase() + name.slice(1) } });
      },

      signOut: () => set({ organizer: null }),

      createEvent: (data) => {
        const base = slugify(data.name);
        const existing = new Set([
          ...DEMO_EVENTS.map((e) => e.slug),
          ...get().userEvents.map((e) => e.slug),
        ]);
        let slug = base;
        let n = 2;
        while (existing.has(slug)) slug = `${base}-${n++}`;

        const event: EventSpace = {
          id: uid(),
          slug,
          name: data.name.trim(),
          description: data.description.trim(),
          date: data.date,
          cover: data.cover,
          organizerName: get().organizer?.name ?? "You",
          joinCode: data.joinCode || undefined,
          settings: data.settings ?? { allowUploads: true, faceSearch: false },
          createdAt: Date.now(),
        };
        set((s) => ({ userEvents: [event, ...s.userEvents] }));
        return event;
      },

      updateEvent: (id, patch) =>
        set((s) => ({
          userEvents: s.userEvents.map((e) => (e.id === id ? { ...e, ...patch } : e)),
        })),

      deleteEvent: (id) =>
        set((s) => ({
          userEvents: s.userEvents.filter((e) => e.id !== id),
          userMedia: Object.fromEntries(
            Object.entries(s.userMedia).filter(([key]) => key !== id)
          ),
        })),

      addMedia: (eventId, media) =>
        set((s) => ({
          userMedia: {
            ...s.userMedia,
            [eventId]: [media, ...(s.userMedia[eventId] ?? [])],
          },
        })),

      removeMedia: (eventId, mediaId) =>
        set((s) => ({
          userMedia: {
            ...s.userMedia,
            [eventId]: (s.userMedia[eventId] ?? []).filter((m) => m.id !== mediaId),
          },
        })),
    }),
    {
      name: "memoir-events-v1",
      version: 1,
      // Object URLs die on reload — only persist media with stable sources.
      partialize: (s) => ({
        userEvents: s.userEvents,
        userMedia: Object.fromEntries(
          Object.entries(s.userMedia).map(([eventId, items]) => [
            eventId,
            items.filter((m) => !m.src.startsWith("blob:")),
          ])
        ),
        organizer: s.organizer,
      }),
    }
  )
);

/* ---------- selectors (Firestore + local demo layer) ---------- */

export function useAllEvents(): EventSpace[] {
  const userEvents = useEventStore((s) => s.userEvents);
  const remote = useFirestoreStore((s) => s.events);
  useEffect(() => {
    watchPublicEvents();
  }, []);

  const bySlug = new Map<string, EventSpace>();
  for (const event of [...Object.values(remote), ...userEvents, ...DEMO_EVENTS]) {
    if (!bySlug.has(event.slug)) bySlug.set(event.slug, event);
  }
  return Array.from(bySlug.values());
}

export function useEventBySlug(
  slug: string | undefined,
  enabled = true
): EventSpace | undefined {
  const userEvents = useEventStore((s) => s.userEvents);
  const remote = useFirestoreStore((s) => (slug ? s.events[slug] : undefined));
  useEffect(() => {
    if (enabled && slug) watchEvent(slug);
  }, [enabled, slug]);

  if (!slug) return undefined;
  return (
    remote ??
    userEvents.find((e) => e.slug === slug) ??
    DEMO_EVENTS.find((e) => e.slug === slug)
  );
}

/** Real Firestore events use their slug as their document ID. */
export function useEventById(id: string | undefined): EventSpace | undefined {
  return useEventBySlug(id);
}

export function useEventMedia(eventId: string | undefined): MediaItem[] {
  const userMedia = useEventStore((s) => (eventId ? s.userMedia[eventId] : undefined));
  const remoteMedia = useFirestoreStore((s) => (eventId ? s.media[eventId] : undefined));
  useEffect(() => {
    if (eventId) watchMedia(eventId);
  }, [eventId]);

  const demo = eventId ? getDemoMedia()[eventId] : undefined;
  // Newest first; local and synced uploads at the top. Dedup by id since a
  // freshly uploaded item lives in both local userMedia and Firestore media.
  const byId = new Map<string, MediaItem>();
  for (const m of [...(demo ?? []), ...(remoteMedia ?? []), ...(userMedia ?? [])]) {
    if (!byId.has(m.id)) byId.set(m.id, m);
  }
  return Array.from(byId.values()).sort((a, b) => b.takenAt - a.takenAt);
}

export function countKinds(media: MediaItem[]): { photos: number; videos: number; people: number } {
  const photos = media.filter((m) => m.kind === "photo").length;
  const videos = media.length - photos;
  const people = new Set(media.map((m) => m.uploader)).size;
  return { photos, videos, people };
}