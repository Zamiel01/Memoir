import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import type { MediaItem } from "../types";

export const mediaCol = (eventId: string) => collection(db, "events", eventId, "media");
export const mediaDoc = (eventId: string, mediaId: string) =>
  doc(db, "events", eventId, "media", mediaId);

export function subscribeEventMedia(
  eventId: string,
  onChange: (items: MediaItem[]) => void,
  onError: (err: unknown) => void = () => {}
): Unsubscribe {
  return onSnapshot(
    mediaCol(eventId),
    (snap) =>
      onChange(
        snap.docs
          .map((d) => d.data() as MediaItem)
          .sort((a, b) => b.takenAt - a.takenAt)
      ),
    (err) => {
      console.error(`subscribeEventMedia(${eventId}) error:`, err);
      onError(err);
    }
  );
}

/**
 * Writes a durable media record to Firestore. Sources are Cloudinary URLs
 * (shareable across devices).
 */
export async function addMediaDoc(
  eventId: string,
  media: MediaItem,
  cloudinary?: { public_id: string; resource_type: string; version: string; format: string }
): Promise<void> {
  const uploaderUid = auth.currentUser?.uid;
  if (!uploaderUid) {
    throw new Error("Sign in is required to save a memory to this event.");
  }
  const { poster, duration, caption, ...requiredFields } = media;
  await setDoc(mediaDoc(eventId, media.id), {
    ...requiredFields,
    eventId,
    uploaderUid,
    ...(poster !== undefined ? { poster } : {}),
    ...(duration !== undefined ? { duration } : {}),
    ...(caption !== undefined ? { caption } : {}),
    ...(cloudinary
      ? { cloudinary: { public_id: cloudinary.public_id, resource_type: cloudinary.resource_type, version: cloudinary.version, format: cloudinary.format } }
      : {}),
  });
}

export async function removeMediaDoc(eventId: string, mediaId: string): Promise<void> {
  await deleteDoc(mediaDoc(eventId, mediaId));
}
