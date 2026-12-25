import { create } from "zustand";
import { onAuthStateChanged } from "firebase/auth";
import type { MediaItem, MediaKind, UploadTask } from "../types";
import { uid } from "../lib/utils";
import { getDisplayAlias } from "../lib/alias";
import { auth } from "../lib/firebase";
import { useEventStore } from "./eventStore";
import { addMediaDoc } from "../services/media";
import {
  deleteUploadRecord,
  getUploadRecord,
  listUploadRecords,
  saveUploadRecord,
  updateUploadRecord,
  type PersistedUpload,
} from "../services/uploadQueue";
import { uploadToCloudinary, cloudinaryVideoThumbnail } from "../lib/cloudinary";
import type { CloudinaryResult } from "../lib/cloudinary";
import { toast } from "./toastStore";

const MAX_AUTOMATIC_RETRIES = 4;

interface UploadState {
  tasks: UploadTask[];
  online: boolean;
  enqueue: (
    eventId: string,
    item: {
      blob: Blob;
      kind: MediaKind;
      width: number;
      height: number;
      duration?: number;
      poster?: string;
      name?: string;
    }
  ) => string;
  retry: (id: string) => void;
  clearCompleted: () => void;
  initialize: () => void;
  setOnline: (online: boolean) => void;
  resumeQueued: () => void;
}

function isOnline(): boolean {
  return typeof navigator === "undefined" || navigator.onLine;
}

function isTransientFailure(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String(err.code)
      : "";
  const cloudinaryStatus = message.match(/Cloudinary upload failed \((\d{3})\)/i);
  return (
    err instanceof TypeError ||
    code === "unavailable" ||
    /failed to fetch|networkerror|network request failed|load failed/i.test(message) ||
    Boolean(
      cloudinaryStatus &&
        (Number(cloudinaryStatus[1]) === 429 || Number(cloudinaryStatus[1]) >= 500)
    )
  );
}

function uploadFailureMessage(err: unknown): string {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String(err.code)
      : "";
  const errorName =
    typeof err === "object" && err !== null && "name" in err
      ? String(err.name)
      : "";

  if (code === "permission-denied") {
    return "This event denied the upload. Check that guest uploads are enabled and that you have access.";
  }
  if (errorName === "QuotaExceededError" || /quota/i.test(String(err))) {
    return "This device is low on storage. Free up space and retry the upload.";
  }

  const message = err instanceof Error ? err.message : String(err);
  if (code === "unavailable") {
    return "Event storage is temporarily unavailable. Your upload is saved and will retry automatically.";
  }
  const cloudinaryStatus = message.match(/Cloudinary upload failed \((\d{3})\)/i);
  if (cloudinaryStatus && (Number(cloudinaryStatus[1]) === 429 || Number(cloudinaryStatus[1]) >= 500)) {
    return `Cloudinary is temporarily unavailable (${cloudinaryStatus[1]}). Your upload is saved and will retry automatically.`;
  }
  if (
    err instanceof TypeError ||
    /failed to fetch|networkerror|network request failed|load failed/i.test(message)
  ) {
    return "The connection was interrupted. Your upload is saved and will retry automatically.";
  }
  return message.length > 320 ? `${message.slice(0, 317)}…` : message;
}

function toPersistedUpload(task: UploadTask, blob: Blob): PersistedUpload {
  return {
    id: task.id,
    eventId: task.eventId,
    kind: task.kind,
    name: task.name,
    blob,
    poster: task.poster,
    width: task.width,
    height: task.height,
    duration: task.duration,
    progress: task.progress,
    status: task.status,
    createdAt: task.createdAt,
    attempts: task.attempts ?? 0,
    error: task.error,
  };
}

function taskFromRecord(record: PersistedUpload): UploadTask {
  const src = URL.createObjectURL(record.blob);
  return {
    id: record.id,
    eventId: record.eventId,
    kind: record.kind,
    name: record.name,
    src,
    thumb: record.poster ?? src,
    blob: record.blob,
    poster: record.poster,
    width: record.width,
    height: record.height,
    duration: record.duration,
    progress: record.progress,
    status: record.status,
    createdAt: record.createdAt,
    attempts: record.attempts,
    error: record.error,
  };
}

export const useUploadStore = create<UploadState>()((set, get) => {
  let initialized = false;
  let processingQueue = false;
  let queueTimer: number | undefined;

  const patch = (id: string, partial: Partial<UploadTask>) =>
    set((state) => ({
      tasks: state.tasks.map((task) =>
        task.id === id ? { ...task, ...partial } : task
      ),
    }));

  let processQueue = async () => {};

  const scheduleQueue = (delay = 0) => {
    if (
      typeof window === "undefined" ||
      queueTimer !== undefined ||
      !isOnline() ||
      !auth.currentUser
    ) {
      return;
    }
    queueTimer = window.setTimeout(() => {
      queueTimer = undefined;
      void processQueue();
    }, delay);
  };

  const finish = async (id: string, result: CloudinaryResult) => {
    const task = get().tasks.find((item) => item.id === id);
    if (!task) return;

    const thumb =
      task.kind === "video" ? cloudinaryVideoThumbnail(result) : result.secure_url;
    const uploaderUid = auth.currentUser?.uid;
    const media: MediaItem = {
      id: task.id,
      eventId: task.eventId,
      kind: task.kind,
      src: result.secure_url,
      thumb,
      ...(task.kind === "video" ? { poster: thumb } : {}),
      width: result.width || task.width,
      height: result.height || task.height,
      duration:
        task.kind === "video" ? (result.duration ?? task.duration) : task.duration,
      takenAt: task.createdAt,
      uploader: getDisplayAlias() || "You",
      ...(uploaderUid ? { uploaderUid } : {}),
      status: "ready",
      tags: [],
    };

    await addMediaDoc(task.eventId, media, {
      public_id: result.public_id,
      resource_type: result.resource_type,
      version: result.version,
      format: result.format,
    });
    await updateUploadRecord(id, {
      status: "done",
      progress: 100,
      error: undefined,
      cloudinaryResult: result,
    });

    useEventStore.getState().addMedia(task.eventId, media);
    patch(id, { progress: 100, status: "done", error: undefined });

    window.setTimeout(() => {
      set((state) => ({
        tasks: state.tasks.filter((item) => item.id !== id),
      }));
      void deleteUploadRecord(id).catch((err: unknown) => {
        console.error(`Could not clear completed upload ${id}:`, err);
      });
      URL.revokeObjectURL(task.src);
    }, 4000);
  };

  const runTask = async (id: string) => {
    const task = get().tasks.find((item) => item.id === id);
    if (!task || task.status === "done") return;
    if (!isOnline()) {
      patch(id, { status: "queued", error: undefined });
      return;
    }

    try {
      let record = await getUploadRecord(id);
      if (!record && task.blob) {
        record = toPersistedUpload(task, task.blob);
        await saveUploadRecord(record);
      }
      if (!record) {
        throw new Error("The upload file is no longer saved on this device. Select it again.");
      }

      const attempts = (record.attempts ?? 0) + 1;
      record = {
        ...record,
        status: "uploading",
        progress: 0,
        attempts,
        error: undefined,
      };
      patch(id, { status: "uploading", progress: 0, attempts, error: undefined });
      await saveUploadRecord(record);

      let result = record.cloudinaryResult;
      if (!result) {
        const file = new File([record.blob], record.name, {
          type:
            record.blob.type ||
            (record.kind === "video" ? "video/mp4" : "image/jpeg"),
        });
        result = await uploadToCloudinary(file, {
          resource_type: record.kind === "video" ? "video" : "image",
        });
        record = { ...record, cloudinaryResult: result };
        await saveUploadRecord(record);
      }

      await finish(id, result);
    } catch (err) {
      const message = uploadFailureMessage(err);
      const attempts = get().tasks.find((item) => item.id === id)?.attempts ?? 1;
      const offline = !isOnline();
      const transient = isTransientFailure(err);
      const exhausted = !offline && transient && attempts >= MAX_AUTOMATIC_RETRIES;
      const status = offline || (transient && !exhausted) ? "queued" : "failed";
      const error = exhausted
        ? `The connection is still unstable after ${attempts} attempts. Retry when you're ready.`
        : status === "failed"
          ? message
          : undefined;

      patch(id, { status, error });
      try {
        await updateUploadRecord(id, { status, error });
      } catch (persistErr) {
        console.error(`Could not update saved upload ${id}:`, persistErr);
        const saveError = `Upload state could not be saved on this device. ${uploadFailureMessage(persistErr)}`;
        patch(id, { status: "failed", error: saveError });
        toast(saveError, "error");
        return;
      }

      if (status === "queued" && !offline) {
        scheduleQueue(Math.min(30_000, 1000 * 2 ** Math.max(0, attempts - 1)));
      } else if (status === "failed") {
        toast(error ?? message, "error");
      }
    }
  };

  processQueue = async () => {
    if (processingQueue || !isOnline() || !auth.currentUser) return;
    processingQueue = true;
    const pendingIds = get()
      .tasks.filter((task) => task.status === "queued")
      .sort((a, b) => a.createdAt - b.createdAt)
      .map((task) => task.id);

    try {
      for (const id of pendingIds) {
        if (!isOnline()) break;
        await runTask(id);
      }
    } finally {
      processingQueue = false;
      if (
        isOnline() &&
        auth.currentUser &&
        get().tasks.some((task) => task.status === "queued")
      ) {
        scheduleQueue();
      }
    }
  };

  return {
    tasks: [],
    online: isOnline(),

    enqueue: (eventId, item) => {
      const id = uid();
      const src = URL.createObjectURL(item.blob);
      const task: UploadTask = {
        id,
        eventId,
        kind: item.kind,
        name: item.name ?? `${item.kind}-${id}.${item.kind === "video" ? "mp4" : "jpg"}`,
        src,
        thumb: item.poster ?? src,
        blob: item.blob,
        poster: item.poster,
        width: item.width,
        height: item.height,
        duration: item.duration,
        progress: 0,
        status: "queued",
        createdAt: Date.now(),
        attempts: 0,
      };
      set((state) => ({ tasks: [task, ...state.tasks] }));

      void saveUploadRecord(toPersistedUpload(task, item.blob))
        .then(() => scheduleQueue())
        .catch((err: unknown) => {
          const message = `Could not save this upload on your device. ${uploadFailureMessage(err)}`;
          patch(id, { status: "failed", error: message });
          toast(message, "error");
        });
      return id;
    },

    retry: (id) => {
      const task = get().tasks.find((item) => item.id === id);
      if (!task || task.status === "done") return;

      patch(id, { status: "queued", progress: 0, attempts: 0, error: undefined });
      void (async () => {
        try {
          let record = await getUploadRecord(id);
          if (!record && task.blob) record = toPersistedUpload(task, task.blob);
          if (!record) {
            throw new Error("The upload file is no longer saved on this device. Select it again.");
          }
          await saveUploadRecord({
            ...record,
            status: "queued",
            progress: 0,
            attempts: 0,
            error: undefined,
          });
          scheduleQueue();
        } catch (err) {
          const message = uploadFailureMessage(err);
          patch(id, { status: "failed", error: message });
          toast(message, "error");
        }
      })();
    },

    clearCompleted: () => {
      const completed = get().tasks.filter((task) => task.status === "done");
      set((state) => ({
        tasks: state.tasks.filter((task) => task.status !== "done"),
      }));
      completed.forEach((task) => URL.revokeObjectURL(task.src));
      void Promise.all(completed.map((task) => deleteUploadRecord(task.id))).catch(
        (err: unknown) => {
          console.error("Could not clear completed upload records:", err);
          toast("Completed uploads could not be cleared from this device.", "error");
        }
      );
    },

    initialize: () => {
      if (initialized || typeof window === "undefined") return;
      initialized = true;

      void (async () => {
        try {
          const records = await listUploadRecords();
          const restored: UploadTask[] = [];
          for (const stored of records) {
            if (stored.status === "done") {
              await deleteUploadRecord(stored.id);
              continue;
            }
            const record =
              stored.status === "uploading"
                ? {
                    ...stored,
                    status: "queued" as const,
                    progress: 0,
                    error: undefined,
                  }
                : stored;
            if (record !== stored) await saveUploadRecord(record);
            restored.push(taskFromRecord(record));
          }

          set((state) => {
            const existingIds = new Set(state.tasks.map((task) => task.id));
            return {
              tasks: [
                ...restored
                  .filter((task) => !existingIds.has(task.id))
                  .sort((a, b) => b.createdAt - a.createdAt),
                ...state.tasks,
              ],
            };
          });
          scheduleQueue();
        } catch (err) {
          initialized = false;
          console.error("Could not restore saved uploads:", err);
          toast(
            "Saved uploads could not be restored from this device. Check browser storage and refresh.",
            "error"
          );
        }
      })();
    },

    setOnline: (online) => set({ online }),
    resumeQueued: () => {
      if (queueTimer !== undefined) {
        window.clearTimeout(queueTimer);
        queueTimer = undefined;
      }
      scheduleQueue();
    },
  };
});

if (typeof window !== "undefined") {
  onAuthStateChanged(auth, (user) => {
    if (user) useUploadStore.getState().resumeQueued();
  });
  window.addEventListener("online", () => {
    const store = useUploadStore.getState();
    store.setOnline(true);
    store.resumeQueued();
  });
  window.addEventListener("offline", () => {
    useUploadStore.getState().setOnline(false);
  });
  useUploadStore.getState().initialize();
}

export function selectActiveTasks(tasks: UploadTask[], eventId?: string): UploadTask[] {
  return tasks.filter(
    (task) =>
      (eventId === undefined || task.eventId === eventId) &&
      (task.status === "queued" || task.status === "uploading" || task.status === "failed")
  );
}
