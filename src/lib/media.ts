import type { MediaKind } from "../types";

export interface ReadMediaResult {
  blob: Blob;
  kind: MediaKind;
  width: number;
  height: number;
  duration?: number;
  /** JPEG data URL poster frame for videos. */
  poster?: string;
}

/** Grabs a frame from a video blob and returns it as a small JPEG data URL. */
export function createVideoPoster(blob: Blob, timeoutMs = 2500): Promise<string | undefined> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const video = document.createElement("video");
    video.preload = "auto";
    video.muted = true;
    video.playsInline = true;

    let settled = false;
    const finish = (result?: string) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      URL.revokeObjectURL(url);
      resolve(result);
    };

    const capture = () => {
      try {
        const w = video.videoWidth || 480;
        const h = video.videoHeight || 640;
        const scale = Math.min(1, 640 / w);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) return finish(undefined);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        finish(canvas.toDataURL("image/jpeg", 0.72));
      } catch {
        finish(undefined);
      }
    };

    video.onloadeddata = () => {
      try {
        const duration = Number.isFinite(video.duration) ? video.duration : 0;
        const target = duration > 0.4 ? Math.min(0.25, duration / 2) : 0;
        if (target > 0) video.currentTime = target;
        else capture();
      } catch {
        capture();
      }
    };
    video.onseeked = capture;
    video.onerror = () => finish(undefined);

    const timer = window.setTimeout(() => {
      // Some recorded streams never fire seeked — try the current frame, else give up.
      if (video.readyState >= 2) capture();
      else finish(undefined);
    }, timeoutMs);

    video.src = url;
  });
}

function readVideoMeta(file: Blob): Promise<Omit<ReadMediaResult, "poster">> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.onloadedmetadata = () => {
      const result = {
        blob: file,
        kind: "video" as const,
        width: video.videoWidth || 1280,
        height: video.videoHeight || 720,
        duration: Number.isFinite(video.duration) ? video.duration : undefined,
      };
      URL.revokeObjectURL(url);
      resolve(result);
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Unsupported video format"));
    };
    video.src = url;
  });
}

/** Reads dimensions/duration (and a poster for videos) without uploading. */
export async function readMediaFile(file: File): Promise<ReadMediaResult> {
  if (file.type.startsWith("video")) {
    const meta = await readVideoMeta(file);
    const poster = await createVideoPoster(file);
    return { ...meta, poster };
  }

  const url = URL.createObjectURL(file);
  const meta = await new Promise<ReadMediaResult>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({
        blob: file,
        kind: "photo",
        width: img.naturalWidth,
        height: img.naturalHeight,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Unsupported image format"));
    };
    img.src = url;
  });
  return meta;
}