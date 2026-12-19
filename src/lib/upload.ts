import { env } from "@/lib/config";

/** MIME types accepted for profile photos (browsers report `.jpg` as image/jpeg). */
const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
/** Signup photos don't need to be bigger than this (ImgBB allows 32 MB). */
const MAX_BYTES = 5 * 1024 * 1024;

/** Shape of the ImgBB `/1/upload` response we consume. */
interface ImgbbResponse {
  success?: boolean;
  data?: { url?: string; display_url?: string };
  error?: { message?: string };
}

/**
 * Client-side validation for a picked profile photo.
 * Returns an error message, or `null` when the file is acceptable.
 */
export function validateImageFile(file: File): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    return "Use a PNG, JPG or WebP image.";
  }
  if (file.size > MAX_BYTES) {
    return "Image must be 5 MB or smaller.";
  }
  return null;
}

/**
 * Upload an image from the browser directly to ImgBB (client AGENTS §11 —
 * bytes never pass through the Express API). Resolves to the hosted HTTPS
 * URL, which signup stores as Better Auth's `user.image`.
 */
export async function uploadImage(file: File): Promise<string> {
  if (!env.imgbbKey) {
    throw new Error("Image uploads are not configured on this device.");
  }

  const form = new FormData();
  form.append("image", file);

  const res = await fetch(
    `https://api.imgbb.com/1/upload?key=${env.imgbbKey}`,
    { method: "POST", body: form },
  );
  const body: ImgbbResponse | null = await res.json().catch(() => null);

  if (!res.ok || !body?.success) {
    throw new Error(
      body?.error?.message ?? "Photo upload failed. Try a different image.",
    );
  }

  const url = body.data?.display_url ?? body.data?.url;
  if (!url) {
    throw new Error("Photo upload failed. Try a different image.");
  }
  return url;
}
