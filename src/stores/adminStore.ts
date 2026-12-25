import { create } from "zustand";
import {
  subscribeUsers,
  subscribeAllEvents,
  subscribeAllMedia,
  setUserRole,
  setUserBanned,
  deleteUser,
  updateEventAdmin,
  deleteEventAdmin,
  deleteMediaAdmin,
} from "../services/admin";
import type { AdminUser, EventSpace, MediaItem } from "../types";

interface AdminState {
  users: AdminUser[];
  events: EventSpace[];
  media: MediaItem[];
  loading: boolean;
  error: string | null;

  init: (section: "users" | "events" | "media") => () => void;
  setUserRole: (uid: string, role: "admin" | "user") => Promise<void>;
  setUserBanned: (uid: string, isBanned: boolean) => Promise<void>;
  deleteUser: (uid: string) => Promise<void>;
  updateEvent: (id: string, patch: Partial<EventSpace>) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  deleteMedia: (eventId: string, mediaId: string) => Promise<void>;
}

export const useAdminStore = create<AdminState>((set) => ({
  users: [],
  events: [],
  media: [],
  loading: false,
  error: null,

  init: (section) => {
    set({ loading: true, error: null });

    const onError = (err: unknown) =>
      set({
        error: err instanceof Error ? err.message : "Unable to load admin data.",
        loading: false,
      });
    const withCleanup = (unsubscribe: () => void) => () => {
      unsubscribe();
      set({ loading: false });
    };

    if (section === "users") {
      return withCleanup(
        subscribeUsers(
          (users) => set({ users, loading: false }),
          onError
        )
      );
    }
    if (section === "events") {
      return withCleanup(
        subscribeAllEvents(
          (events) => set({ events, loading: false }),
          onError
        )
      );
    }
    return withCleanup(
      subscribeAllMedia(
        (media) => set({ media, loading: false }),
        onError
      )
    );
  },

  setUserRole: async (uid, role) => {
    set({ loading: true, error: null });
    try {
      await setUserRole(uid, role);
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    } finally {
      set({ loading: false });
    }
  },

  setUserBanned: async (uid, isBanned) => {
    set({ loading: true, error: null });
    try {
      await setUserBanned(uid, isBanned);
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    } finally {
      set({ loading: false });
    }
  },

  deleteUser: async (uid) => {
    set({ loading: true, error: null });
    try {
      await deleteUser(uid);
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    } finally {
      set({ loading: false });
    }
  },

  updateEvent: async (id, patch) => {
    set({ loading: true, error: null });
    try {
      await updateEventAdmin(id, patch);
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    } finally {
      set({ loading: false });
    }
  },

  deleteEvent: async (id) => {
    set({ loading: true, error: null });
    try {
      await deleteEventAdmin(id);
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    } finally {
      set({ loading: false });
    }
  },

  deleteMedia: async (eventId, mediaId) => {
    set({ loading: true, error: null });
    try {
      await deleteMediaAdmin(eventId, mediaId);
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    } finally {
      set({ loading: false });
    }
  },
}));
