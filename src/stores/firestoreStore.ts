import { create } from "zustand";
import { DEMO_EVENTS } from "../data/seed";
import type { EventSpace, MediaItem } from "../types";
import {
  subscribeEventDoc,
  subscribeEventSecret,
  subscribeMembership,
  subscribeMyEvents,
  subscribePublicEvents,
} from "../services/events";
import { subscribeEventMedia } from "../services/media";

const demoSlugs = new Set(DEMO_EVENTS.map((e) => e.slug));

const listeners = {
  events: new Map<string, () => void>(),
  media: new Map<string, { stop: () => void; retries: number }>(),
  membership: new Map<string, () => void>(),
  publicEvents: null as (() => void) | null,
  myEvents: null as (() => void) | null,
  myEventsUid: null as string | null,
};

export type EventLookupStatus = "loading" | "found" | "missing" | "error";
export type MyEventsStatus = "idle" | "loading" | "ready" | "error";

const MAX_MEDIA_RETRIES = 3;
const MEDIA_RETRY_DELAY_MS = 2000;

function mergeEvents(
  current: Record<string, EventSpace>,
  incoming: EventSpace[]
): Record<string, EventSpace> {
  if (incoming.length === 0) return current;
  const next = { ...current };
  for (const event of incoming) {
    next[event.id] = {
      ...event,
      ...(next[event.id]?.joinCode ? { joinCode: next[event.id].joinCode } : {}),
    };
  }
  return next;
}

interface FirestoreState {
  events: Record<string, EventSpace>;
  eventLookups: Record<string, EventLookupStatus>;
  media: Record<string, MediaItem[]>;
  myEventIds: string[];
  myEventsStatus: MyEventsStatus;
  memberships: Record<string, boolean>;

  watchPublicEvents: () => void;
  watchMyEvents: (uid: string) => void;
  watchEvent: (slug: string) => void;
  watchMedia: (eventId: string) => void;
  watchMembership: (eventId: string, uid: string) => void;
  reset: () => void;
}

export const useFirestoreStore = create<FirestoreState>((set) => ({
  events: {},
  eventLookups: {},
  media: {},
  myEventIds: [],
  myEventsStatus: "idle",
  memberships: {},

  watchPublicEvents: () => {
    if (listeners.publicEvents) return;
    listeners.publicEvents = subscribePublicEvents(
      (events, fromCache) =>
        set((s) => {
          const incomingIds = new Set(events.map((event) => event.id));
          const next = { ...s.events };
          if (!fromCache) {
            for (const event of Object.values(s.events)) {
              if (event.joinCodeHash === null && !incomingIds.has(event.id)) {
                delete next[event.id];
              }
            }
          }
          return { events: mergeEvents(next, events) };
        }),
      (err) => console.warn("watchPublicEvents error:", (err as { code?: string; message?: string }).code, (err as { code?: string; message?: string }).message)
    );
  },

  watchMyEvents: (uid) => {
    if (listeners.myEvents && listeners.myEventsUid === uid) return;
    listeners.myEvents?.();
    listeners.myEventsUid = uid;
    set({ myEventIds: [], myEventsStatus: "loading" });
    listeners.myEvents = subscribeMyEvents(
      uid,
      (events, fromCache) =>
        set((s) => ({
          events: mergeEvents(s.events, events),
          myEventIds: events.map((e) => e.id),
          myEventsStatus: events.length > 0 || !fromCache ? "ready" : "loading",
        })),
      (err) => {
        console.error("watchMyEvents error:", err);
        set({ myEventsStatus: "error" });
      }
    );
  },

  watchEvent: (slug) => {
    if (!slug || demoSlugs.has(slug) || listeners.events.has(slug)) return;
    set((s) => ({
      eventLookups: { ...s.eventLookups, [slug]: "loading" },
    }));
    const stopDoc = subscribeEventDoc(
      slug,
      (event, fromCache) =>
        set((s) => {
          const next = { ...s.events };
          if (event) {
            next[slug] = {
              ...event,
              ...(s.events[slug]?.joinCode ? { joinCode: s.events[slug].joinCode } : {}),
            };
          } else if (!fromCache) {
            delete next[slug];
          }
          return {
            events: next,
            eventLookups: {
              ...s.eventLookups,
              [slug]: event ? "found" : fromCache ? "loading" : "missing",
            },
          };
        }),
      (err) => {
        console.error(`watchEvent(${slug}) error:`, err);
        set((s) => ({
          eventLookups: { ...s.eventLookups, [slug]: "error" },
        }));
      }
    );
    const stopSecret = subscribeEventSecret(slug, (code) =>
      set((s) => {
        const existing = s.events[slug];
        if (!existing) return s;
        const updated = { ...existing };
        if (code) updated.joinCode = code;
        else delete updated.joinCode;
        return { events: { ...s.events, [slug]: updated } };
      })
    );
    listeners.events.set(slug, () => {
      stopDoc();
      stopSecret();
    });
  },

  watchMedia: (eventId) => {
    if (!eventId || demoSlugs.has(eventId)) return;
    const existing = listeners.media.get(eventId);
    if (existing) return;

    const start = (retries: number) => {
      const stop = subscribeEventMedia(
        eventId,
        (items) => {
          set((s) => ({ media: { ...s.media, [eventId]: items } }));
        },
        (err) => {
          // If the snapshot errors (e.g. auth not yet ready), retry a few times.
          if (retries < MAX_MEDIA_RETRIES) {
            listeners.media.set(eventId, { stop, retries: retries + 1 });
            window.setTimeout(() => {
              // Stop the failed listener before retrying.
              stop();
              listeners.media.delete(eventId);
              start(retries + 1);
            }, MEDIA_RETRY_DELAY_MS);
          } else {
            console.error(`subscribeEventMedia(${eventId}) failed after ${MAX_MEDIA_RETRIES} retries`, err);
            listeners.media.delete(eventId);
          }
        }
      );
      listeners.media.set(eventId, { stop, retries: 0 });
    };

    start(0);
  },

  watchMembership: (eventId, uid) => {
    if (!eventId || !uid) return;
    const key = `${eventId}_${uid}`;
    if (listeners.membership.has(key)) return;
    listeners.membership.set(
      key,
      subscribeMembership(eventId, uid, (isMember) =>
        set((s) => ({ memberships: { ...s.memberships, [eventId]: isMember } }))
      )
    );
  },

  reset: () => {
    listeners.events.forEach((stop) => stop());
    listeners.media.forEach(({ stop }) => stop());
    listeners.membership.forEach((stop) => stop());
    listeners.events.clear();
    listeners.media.clear();
    listeners.membership.clear();
    listeners.publicEvents?.();
    listeners.myEvents?.();
    listeners.publicEvents = null;
    listeners.myEvents = null;
    listeners.myEventsUid = null;
    set({
      events: {},
      eventLookups: {},
      media: {},
      myEventIds: [],
      myEventsStatus: "idle",
      memberships: {},
    });
  },
}));

/* ---------- module-level helpers for hooks ---------- */

export const watchPublicEvents = () => useFirestoreStore.getState().watchPublicEvents();
export const watchMyEvents = (uid: string) => useFirestoreStore.getState().watchMyEvents(uid);
export const watchEvent = (slug: string) => useFirestoreStore.getState().watchEvent(slug);
export const watchMedia = (eventId: string) => useFirestoreStore.getState().watchMedia(eventId);
export const watchMembership = (eventId: string, uid: string) =>
  useFirestoreStore.getState().watchMembership(eventId, uid);
