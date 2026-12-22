import { upload } from "@vercel/blob/client";
import { getIdToken } from "@/lib/firebase";
import type { Cover } from "@/types";

// Browser-side helpers for cover images (admin only).

const MAX_EDGE = 2000;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

export const acceptedImageTypes = ACCEPTED.join(",");

// Re-draws the photo onto a canvas: scales it to at most 2000px on the long
// edge, applies the camera's rotation, and re-encodes it as JPEG. Re-encoding
// also drops all metadata, including a phone photo's GPS location.
export async function prepareImage(
  file: File
): Promise<{ blob: Blob; width: number; height: number }> {
  if (!ACCEPTED.includes(file.type)) {
    throw new Error("Use a JPEG, PNG or WebP image.");
  }
  if (file.size > 30 * 1024 * 1024) {
    throw new Error("That image is over 30 MB. Try a smaller one.");
  }
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser can't process images.");
  // JPEG has no transparency: put transparent PNGs on white, not black.
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.85)
  );
  if (!blob) throw new Error("Couldn't process that image.");
  return { blob, width, height };
}

export async function uploadCover(file: File): Promise<Omit<Cover, "alt">> {
  const { blob, width, height } = await prepareImage(file);
  const token = await getIdToken();
  const result = await upload("covers/cover.jpg", blob, {
    access: "public",
    handleUploadUrl: "/api/images",
    headers: { Authorization: `Bearer ${token}` },
    contentType: "image/jpeg",
  });
  return { url: result.url, pathname: result.pathname, width, height };
}

// Best effort: a failed delete only leaves an unused file in the store.
export async function deleteImage(url: string): Promise<void> {
  try {
    const token = await getIdToken();
    await fetch("/api/images", {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    });
  } catch (error) {
    console.error("Couldn't delete image", error);
  }
}
