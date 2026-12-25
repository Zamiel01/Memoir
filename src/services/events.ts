import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  where,
  writeBatch,
  type DocumentData,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import { DEMO_EVENTS } from "../data/seed";
import { slugify } from "../lib/utils";
import type { EventSpace } from "../types";
import { ensureAnonymousGuest } from "./auth";

export const eventsCol = collection(db, "events");
export const eventDoc = (id: string) => doc(db, "events", id);
export const joinCodeDoc = (eventId: string, hash: string) =>
  doc(db, "joinCodes", `${eventId}_${hash}`);
export const secretDoc = (eventId: string) => doc(db, "eventSecrets", eventId);
export const memberDoc = (eventId: string, uid: string) =>
  doc(db, "eventMembers", `${eventId}_${uid}`);

/** SHA-256 of `${eventId}:${code}`. */
export async function hashJoinCode(eventId: string, code: string): Promise<string> {
  const input = `${eventId}:${code.trim().toUpperCase()}`;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function resolveSlug(name: string): Promise<string> {
  const base = slugify(name);
  const demos = new Set(DEMO_EVENTS.map((e) => e.slug));
  let candidate = base;
  let n = 2;
  while (demos.has(candidate) || (await getDoc(eventDoc(candidate))).exists()) {
    candidate = `${base}-${n++}`;
  }
  return candidate;
}

export interface CreateEventInput {
  name: string;
  description: string;
  date: string;
  cover: string;
  joinCode?: string;
  settings?: EventSpace["settings"];
}

/** The event doc ID equals the slug, so links and lookups are atomic. */
export async function createEventFirestore(
  data: CreateEventInput,
  organizerUid: string,
  organizerName: string
): Promise<EventSpace> {
  const slug = await resolveSlug(data.name);
  const code = data.joinCode?.trim().toUpperCase() || undefined;
  const hash = code ? await hashJoinCode(slug, code) : null;

  const event: EventSpace = {
    id: slug,
    slug,
    name: data.name.trim(),
    description: data.description.trim(),
    date: data.date,
    cover: data.cover,
    organizerName,
    organizerUid,
    joinCodeHash: hash,
    settings: data.settings ?? { allowUploads: true, faceSearch: false },
    createdAt: Date.now(),
  };

  // Commit the event first: joinCodes rules verify isOrganizer() via get(),
  // which cannot see docs from the same uncommitted batch.
  await setDoc(eventDoc(slug), event);
  if (code && hash) {
    const batch = writeBatch(db);
    batch.set(joinCodeDoc(slug, hash), { eventId: slug });
    batch.set(secretDoc(slug), { eventId: slug, joinCode: code });
    await batch.commit();
  }
  return { ...event, joinCode: code };
}

export async function updateEventFirestore(
  id: string,
  patch: Partial<EventSpace>
): Promise<void> {
  const { joinCode, organizerUid: _uid, id: _id, slug: _slug, ...rest } = patch;
  const batch = writeBatch(db);
  const changes: DocumentData = { ...rest };

  if ("joinCode" in patch) {
    const secret = await getDoc(secretDoc(id));
    const oldCode = secret.exists()
      ? (secret.data() as { joinCode?: string }).joinCode
      : undefined;
    if (oldCode) {
      batch.delete(joinCodeDoc(id, await hashJoinCode(id, oldCode)));
    }
    const code = joinCode?.trim().toUpperCase() || undefined;
    if (code) {
      const hash = await hashJoinCode(id, code);
      batch.set(joinCodeDoc(id, hash), { eventId: id });
      batch.set(secretDoc(id), { eventId: id, joinCode: code });
      changes.joinCodeHash = hash;
    } else {
      batch.delete(secretDoc(id));
      changes.joinCodeHash = null;
    }
  }

  if (Object.keys(changes).length > 0) {
    batch.update(eventDoc(id), changes);
  }
  await batch.commit();
}

export async function deleteMatching(path: string, field: string, value: string): Promise<void> {
  const snap = await getDocs(query(collection(db, path), where(field, "==", value)));
  for (let i = 0; i < snap.docs.length; i += 400) {
    const batch = writeBatch(db);
    snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
}

export async function deleteCollection(path: string): Promise<void> {
  const snap = await getDocs(collection(db, path));
  for (let i = 0; i < snap.docs.length; i += 400) {
    const batch = writeBatch(db);
    snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
}

export async function deleteEventFirestore(id: string): Promise<void> {
  const event = await getDoc(eventDoc(id));
  if (!event.exists()) {
    throw new Error("Event space no longer exists.");
  }
  const joinCodeHash = (event.data() as EventSpace).joinCodeHash;

  // Remove dependent docs while the event still exists (rules check organizer).
  await deleteCollection(`events/${id}/media`);
  await deleteMatching("eventMembers", "eventId", id);
  const batch = writeBatch(db);
  if (typeof joinCodeHash === "string") {
    batch.delete(joinCodeDoc(id, joinCodeHash));
  }
  batch.delete(secretDoc(id));
  batch.delete(eventDoc(id));
  await batch.commit();
}

/**
 * Records membership. The client never reads joinCodes: the eventMembers
 * create rule validates the code with exists().
 */
export async function joinEventWithCode(eventId: string, code: string): Promise<void> {
  const guest = await ensureAnonymousGuest();
  const hash = await hashJoinCode(eventId, code);
  try {
    await setDoc(memberDoc(eventId, guest.uid), {
      eventId,
      uid: guest.uid,
      codeHash: hash,
      joinedAt: Date.now(),
    });
  } catch (err) {
    // A rules rejection means the write was refused, usually a wrong code.
    // Other failures (e.g. unavailable) are passed through unchanged.
    if ((err as { code?: string }).code === "permission-denied") {
      throw new Error("Invalid join code.");
    }
    throw err;
  }
}

/* ---------- subscriptions ---------- */

type IgnoreError = (err?: unknown) => void;
const ignore: IgnoreError = () => {};

export function subscribeEventDoc(
  id: string,
  onChange: (event: EventSpace | undefined, fromCache: boolean) => void,
  onError: IgnoreError = ignore
): Unsubscribe {
  return onSnapshot(
    eventDoc(id),
    { includeMetadataChanges: true },
    (snap) => onChange(snap.exists() ? (snap.data() as EventSpace) : undefined, snap.metadata.fromCache),
    onError
  );
}

export function subscribeEventSecret(
  id: string,
  onChange: (joinCode: string | undefined) => void,
  onError: IgnoreError = ignore
): Unsubscribe {
  return onSnapshot(
    secretDoc(id),
    (snap) =>
      onChange(snap.exists() ? (snap.data() as { joinCode?: string }).joinCode : undefined),
    onError
  );
}

export function subscribePublicEvents(
  onChange: (events: EventSpace[], fromCache: boolean) => void,
  onError: (err: unknown) => void = ignore
): Unsubscribe {
  return onSnapshot(
    query(eventsCol, where("joinCodeHash", "==", null)),
    { includeMetadataChanges: true },
    (snap) => onChange(snap.docs.map((d) => d.data() as EventSpace), snap.metadata.fromCache),
    (err) => onError(err)
  );
}

export function subscribeMyEvents(
  uid: string,
  onChange: (events: EventSpace[], fromCache: boolean) => void,
  onError: IgnoreError = ignore
): Unsubscribe {
  return onSnapshot(
    query(eventsCol, where("organizerUid", "==", uid)),
    { includeMetadataChanges: true },
    (snap) => onChange(snap.docs.map((d) => d.data() as EventSpace), snap.metadata.fromCache),
    onError
  );
}

export function subscribeMembership(
  eventId: string,
  uid: string,
  onChange: (isMember: boolean) => void,
  onError: IgnoreError = ignore
): Unsubscribe {
  return onSnapshot(memberDoc(eventId, uid), (snap) => onChange(snap.exists()), onError);
}