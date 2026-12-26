import type { MediaItem } from "../types";

/** Trigger a browser download for a media URL. Fetches the resource as a blob
 *  and downloads from a same-origin object URL so the browser honors the
 *  filename even for cross-origin hosts like Cloudinary. */
export async function downloadMedia(url: string, filename: string): Promise<void> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch media: ${res.status}`);
  }
  const blob = await res.blob();
  const blobUrl = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}

export function getMediaFilename(
  media: Pick<MediaItem, "kind" | "caption" | "takenAt">,
  prefix = "memoir"
): string {
  const name = (media.caption || prefix)
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "_")
    .replace(/\s+/g, "_")
    .slice(0, 80);
  const extension = media.kind === "video" ? "mp4" : "jpg";
  return `${name || prefix}-${media.takenAt}.${extension}`;
}
