import Dexie, { type Table } from "dexie";
import type { CloudinaryResult } from "../lib/cloudinary";
import type { MediaKind, UploadStatus } from "../types";

export interface PersistedUpload {
  id: string;
  eventId: string;
  kind: MediaKind;
  name: string;
  blob: Blob;
  poster?: string;
  width: number;
  height: number;
  duration?: number;
  progress: number;
  status: UploadStatus;
  createdAt: number;
  attempts: number;
  error?: string;
  cloudinaryResult?: CloudinaryResult;
}

class UploadQueueDatabase extends Dexie {
  uploads!: Table<PersistedUpload, string>;

  constructor() {
    super("event-memory-upload-queue");
    this.version(1).stores({
      uploads: "id, eventId, status, createdAt",
    });
  }
}

const db = new UploadQueueDatabase();

export function saveUploadRecord(record: PersistedUpload): Promise<string> {
  return db.uploads.put(record);
}

export function getUploadRecord(id: string): Promise<PersistedUpload | undefined> {
  return db.uploads.get(id);
}

export function listUploadRecords(): Promise<PersistedUpload[]> {
  return db.uploads.orderBy("createdAt").toArray();
}

export async function updateUploadRecord(
  id: string,
  changes: Partial<PersistedUpload>
): Promise<void> {
  const updated = await db.uploads.update(id, changes);
  if (!updated) throw new Error("The saved upload could not be found on this device.");
}

export function deleteUploadRecord(id: string): Promise<void> {
  return db.uploads.delete(id);
}
