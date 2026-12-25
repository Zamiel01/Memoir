const CLOUD_NAME = "a5mkbwhw";
const UPLOAD_PRESET = "memoir_uploads";
const BASE_URL = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/upload`;

export interface CloudinaryResult {
  secure_url: string;
  public_id: string;
  width: number;
  height: number;
  format: string;
  duration?: number;
  bytes: number;
  resource_type: "image" | "video";
  version: string;
}

/** Upload a file directly to Cloudinary using the unsigned upload preset. */
export async function uploadToCloudinary(
  file: File | Blob,
  options?: { folder?: string; resource_type?: "image" | "video" }
): Promise<CloudinaryResult> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", UPLOAD_PRESET);
  if (options?.folder) formData.append("folder", options.folder);

  const res = await fetch(BASE_URL, { method: "POST", body: formData });
  if (!res.ok) {
    const body = await res.text();
    let detail = body;
    try {
      const response = JSON.parse(body) as {
        error?: { message?: unknown };
        message?: unknown;
      };
      const message = response.error?.message ?? response.message;
      if (typeof message === "string") detail = message;
    } catch {
      detail = body.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    }

    if (/preset/i.test(detail)) detail = `Upload preset problem: ${detail}`;
    if (!detail) detail = res.statusText || "The upload service returned an error.";
    if (detail.length > 280) detail = `${detail.slice(0, 277)}…`;
    throw new Error(`Cloudinary upload failed (${res.status}): ${detail}`);
  }

  const data = await res.json();

  return {
    secure_url: data.secure_url,
    public_id: data.public_id,
    width: data.width,
    height: data.height,
    format: data.format,
    duration: data.duration,
    bytes: data.bytes,
    resource_type: data.resource_type,
    version: data.version,
  };
}

/** Derive a Cloudinary image thumbnail URL from a video upload result. */
export function cloudinaryVideoThumbnail(result: CloudinaryResult): string {
  if (result.resource_type !== "video") return result.secure_url;
  return result.secure_url
    .replace(`/video/upload/${result.version}/`, `/image/upload/${result.version}/`)
    .replace(/\.(mp4|webm|mov)$/i, ".jpg");
}
