export type MediaKind = "photo" | "video";

export interface MediaItem {
  id: string;
  eventId: string;
  kind: MediaKind;
  /** Full-resolution source (remote URL or object URL for local captures). */
  src: string;
  /** Smaller variant used in grids and strips. */
  thumb: string;
  /** Optional poster frame for videos. */
  poster?: string;
  width: number;
  height: number;
  duration?: number;
  takenAt: number;
  uploader: string;
  uploaderUid?: string;
  caption?: string;
  tags: string[];
  status: "ready" | "uploading";
}

export interface EventSettings {
  allowUploads: boolean;
  faceSearch: boolean;
}

export interface EventSpace {
  id: string;
  slug: string;
  name: string;
  description: string;
  /** ISO date (yyyy-mm-dd) of the event day. */
  date: string;
  cover: string;
  organizerName: string;
  organizerUid?: string;
  /** Plaintext code — only present locally for the organizer or demo events. */
  joinCode?: string;
  /** SHA-256(eventId + ':' + code) — stored in Firestore instead of plaintext. */
  joinCodeHash?: string | null;
  settings: EventSettings;
  createdAt: number;
  demo?: boolean;
}

export type UploadStatus = "queued" | "uploading" | "done" | "failed";

export interface UploadTask {
  id: string;
  eventId: string;
  kind: MediaKind;
  name: string;
  src: string;
  thumb: string;
  blob?: Blob;
  /** Poster frame for video tasks. */
  poster?: string;
  width: number;
  height: number;
  duration?: number;
  progress: number;
  status: UploadStatus;
  createdAt: number;
  attempts?: number;
  error?: string;
}

export interface Organizer {
  name: string;
  email: string;
}

export interface AdminUser {
  uid: string;
  email: string;
  name: string;
  role: "admin" | "user";
  isBanned: boolean;
  createdAt: number;
  lastSignIn: number;
}