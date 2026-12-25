import {
  collectionGroup,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  onSnapshot,
  query,
  setDoc,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import { deleteCollection, deleteMatching } from "./events";
import type { AdminUser, EventSpace, MediaItem } from "../types";

const usersCol = collection(db, "users");
const eventsCol = collection(db, "events");
const adminLogsCol = collection(db, "adminLogs");

export interface AdminOverviewStats {
  users: number;
  admins: number;
  banned: number;
  events: number;
  media: number;
}

/** Get overview totals without downloading every profile, event, and media document. */
export async function getAdminOverviewStats(): Promise<AdminOverviewStats> {
  const [users, admins, banned, events, media] = await Promise.all([
    getCountFromServer(usersCol),
    getCountFromServer(query(usersCol, where("role", "==", "admin"))),
    getCountFromServer(query(usersCol, where("isBanned", "==", true))),
    getCountFromServer(eventsCol),
    getCountFromServer(collectionGroup(db, "media")),
  ]);

  return {
    users: users.data().count,
    admins: admins.data().count,
    banned: banned.data().count,
    events: events.data().count,
    media: media.data().count,
  };
}

/** Subscribe to all user profile docs. Admin-only in rules. */
export function subscribeUsers(
  onChange: (users: AdminUser[]) => void,
  onError: (err: unknown) => void = () => {}
): Unsubscribe {
  return onSnapshot(
    query(usersCol),
    (snap) =>
      onChange(
        snap.docs.map((d) => ({ id: d.id, ...(d.data() as AdminUser) } as AdminUser))
      ),
    onError
  );
}

/** Subscribe to every event doc across the project. Admin-only in rules. */
export function subscribeAllEvents(
  onChange: (events: EventSpace[]) => void,
  onError: (err: unknown) => void = () => {}
): Unsubscribe {
  return onSnapshot(
    query(eventsCol),
    (snap) =>
      onChange(snap.docs.map((d) => d.data() as EventSpace)),
    onError
  );
}

/** Subscribe to all media across all events (nested subcollections). */
export function subscribeAllMedia(
  onChange: (media: MediaItem[]) => void,
  onError: (err: unknown) => void = () => {}
): Unsubscribe {
  const stops = new Map<string, () => void>();
  const mediaByEvent = new Map<string, MediaItem[]>();
  const unsubEvents = onSnapshot(
    query(eventsCol),
    (eventSnap) => {
      const active = new Set(eventSnap.docs.map((d) => d.id));

      // Stop listeners for removed events.
      for (const [eventId, stop] of stops) {
        if (!active.has(eventId)) {
          stop();
          stops.delete(eventId);
          mediaByEvent.delete(eventId);
        }
      }

      // Start listeners for new events.
      eventSnap.docs.forEach((eventDoc) => {
        const eventId = eventDoc.id;
        if (stops.has(eventId)) return;
        const stop = onSnapshot(
          collection(db, "events", eventId, "media"),
          (mediaSnap) => {
            mediaByEvent.set(eventId, mediaSnap.docs.map((d) => d.data() as MediaItem));
            const all: MediaItem[] = [];
            mediaByEvent.forEach((items) => all.push(...items));
            onChange(all);
          },
          onError
        );
        stops.set(eventId, stop);
      });

      if (eventSnap.empty) onChange([]);
    },
    onError
  );

  return () => {
    unsubEvents();
    stops.forEach((stop) => stop());
  };
}

export async function setUserRole(uid: string, role: "admin" | "user"): Promise<void> {
  await setDoc(doc(db, "users", uid), { role }, { merge: true });
  await writeAdminLog("set_user_role", uid, { role });
}

export async function setUserBanned(uid: string, isBanned: boolean): Promise<void> {
  await setDoc(doc(db, "users", uid), { isBanned }, { merge: true });
  await writeAdminLog("set_user_banned", uid, { isBanned });
}

export async function deleteUser(uid: string): Promise<void> {
  // Remove membership docs for this user.
  await deleteMatching("eventMembers", "uid", uid);
  await setDoc(doc(db, "users", uid), { isBanned: true, deletedAt: Date.now() }, { merge: true });
  await writeAdminLog("delete_user", uid, {});
}

export async function updateEventAdmin(
  id: string,
  patch: Partial<EventSpace>
): Promise<void> {
  const { joinCode, organizerUid: _uid, id: _id, slug: _slug, ...rest } = patch;
  const changes: Record<string, unknown> = { ...rest };

  if (Object.keys(changes).length > 0) {
    await setDoc(doc(db, "events", id), changes, { merge: true });
  }
  await writeAdminLog("update_event", id, { patch: Object.keys(changes) });
}

export async function deleteEventAdmin(id: string): Promise<void> {
  const event = await getDoc(doc(db, "events", id));
  if (!event.exists()) {
    throw new Error("Event space no longer exists.");
  }
  await deleteCollection(`events/${id}/media`);
  await deleteMatching("eventMembers", "eventId", id);
  await deleteDoc(doc(db, "events", id));
  await writeAdminLog("delete_event", id, {});
}

export async function deleteMediaAdmin(eventId: string, mediaId: string): Promise<void> {
  await deleteDoc(doc(db, "events", eventId, "media", mediaId));
  await writeAdminLog("delete_media", mediaId, { eventId });
}

async function writeAdminLog(action: string, targetId: string, details: Record<string, unknown>): Promise<void> {
  const uid = auth.currentUser?.uid;
  const id = `${action}_${targetId}_${Date.now()}`;
  await setDoc(doc(adminLogsCol, id), {
    action,
    targetId,
    details,
    actorUid: uid ?? null,
    createdAt: Date.now(),
  });
}
