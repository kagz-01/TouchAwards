import { randomUUID } from "node:crypto";
import { authorizeAdminActor, type AdminActor } from "@/lib/auth/admin-desk.server";
import { env } from "@/lib/env.server";

const BUCKET = "catalog-media";
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const DATA_URL_RE = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/;

function validateSupabaseUrl(raw: string | undefined): URL | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
      return null;
    }
    if (url.username || url.password) return null;
    return url;
  } catch {
    return null;
  }
}

function safeSegment(raw: string): string {
  return (
    raw
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "award"
  );
}

/**
 * Uploads an optimized award image data URL to Supabase Storage (`catalog-media`)
 * after verifying the caller is an authorized admin actor.
 */
export async function uploadAdminCatalogMedia(
  input: { dataUrl: string; fileName?: string; folder?: string },
  adminActor: AdminActor,
): Promise<{ url: string }> {
  if (!authorizeAdminActor(adminActor)) {
    throw new Error("Only authorized admins can upload catalog media.");
  }

  const supabaseBase = validateSupabaseUrl(env("SUPABASE_URL"));
  const secretKey = env("SUPABASE_SECRET_KEY");
  if (!supabaseBase || !secretKey) {
    throw new Error(
      "Product image storage requires SUPABASE_URL and SUPABASE_SECRET_KEY on the server.",
    );
  }

  const match = DATA_URL_RE.exec(input.dataUrl.trim());
  if (!match) {
    throw new Error("Image must be a PNG, JPEG, or WebP file.");
  }

  const mimeType = match[1];
  const ext = mimeType === "image/webp" ? "webp" : mimeType === "image/png" ? "png" : "jpg";
  const buffer = Buffer.from(match[2], "base64");
  if (!buffer.length || buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new Error("Uploaded photo exceeds the 5 MB limit.");
  }

  const folder = safeSegment(input.folder ?? "products");
  const baseName = safeSegment(input.fileName?.replace(/\.[^.]+$/, "") ?? "award");
  const objectPath = `${folder}/${baseName}-${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`;
  const uploadUrl = new URL(`/storage/v1/object/${BUCKET}/${objectPath}`, supabaseBase);

  const performUpload = () =>
    fetch(uploadUrl, {
      method: "POST",
      headers: {
        authorization: `Bearer ${secretKey}`,
        apikey: secretKey,
        "content-type": mimeType,
        "x-upsert": "false",
      },
      body: buffer,
    });

  let response = await performUpload();
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    if (response.status === 404 || detail.includes("Bucket not found")) {
      await fetch(new URL("/storage/v1/bucket", supabaseBase), {
        method: "POST",
        headers: {
          authorization: `Bearer ${secretKey}`,
          apikey: secretKey,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          id: BUCKET,
          name: BUCKET,
          public: true,
          file_size_limit: MAX_UPLOAD_BYTES,
          allowed_mime_types: ["image/png", "image/jpeg", "image/webp"],
        }),
      });
      response = await performUpload();
    } else {
      throw new Error(detail.slice(0, 200) || "Supabase image upload failed.");
    }
  }

  if (!response.ok) {
    throw new Error("Image upload failed after bucket verification.");
  }

  const publicUrl = new URL(`/storage/v1/object/public/${BUCKET}/${objectPath}`, supabaseBase);
  return { url: publicUrl.toString() };
}
