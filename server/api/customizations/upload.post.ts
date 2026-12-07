import { randomUUID } from "node:crypto";
import { defineEventHandler, getHeader, readBody, setResponseStatus } from "h3";
import { env } from "@/lib/env.server";

const BUCKET = "customizations";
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

export default defineEventHandler(async (event) => {
  const fetchSite = getHeader(event, "sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    setResponseStatus(event, 403);
    return { error: "Forbidden cross-site upload request." };
  }

  const supabaseBase = validateSupabaseUrl(env("SUPABASE_URL"));
  const secretKey = env("SUPABASE_SECRET_KEY");
  if (!supabaseBase || !secretKey) {
    setResponseStatus(event, 503);
    return { error: "Customization upload storage is not configured." };
  }

  let body: { image?: unknown };
  try {
    body = (await readBody<{ image?: unknown }>(event)) ?? {};
  } catch {
    setResponseStatus(event, 400);
    return { error: "Invalid request payload." };
  }

  if (typeof body.image !== "string") {
    setResponseStatus(event, 400);
    return { error: "Missing PNG data URL." };
  }

  const match = DATA_URL_RE.exec(body.image.trim());
  if (!match) {
    setResponseStatus(event, 400);
    return { error: "Image must be a base64 PNG, JPEG, or WebP data URL." };
  }

  const mimeType = match[1];
  const ext = mimeType === "image/png" ? "png" : mimeType === "image/webp" ? "webp" : "jpg";
  const buffer = Buffer.from(match[2], "base64");
  if (!buffer.length || buffer.byteLength > MAX_UPLOAD_BYTES) {
    setResponseStatus(event, 413);
    return { error: "Artwork file exceeds the 5 MB upload limit." };
  }

  const filename = `custom-${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`;
  const objectUrl = new URL(`/storage/v1/object/${BUCKET}/${filename}`, supabaseBase);

  const upload = async () =>
    fetch(objectUrl, {
      method: "POST",
      headers: {
        authorization: `Bearer ${secretKey}`,
        apikey: secretKey,
        "content-type": mimeType,
        "x-upsert": "false",
      },
      body: buffer,
    });

  try {
    let response = await upload();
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
        response = await upload();
      } else {
        setResponseStatus(event, 502);
        return { error: detail.slice(0, 240) || "Storage upload failed." };
      }
    }

    if (!response.ok) {
      setResponseStatus(event, 502);
      return { error: "Storage upload failed after bucket check." };
    }

    const publicUrl = new URL(`/storage/v1/object/public/${BUCKET}/${filename}`, supabaseBase);
    return { url: publicUrl.toString() };
  } catch (error) {
    setResponseStatus(event, 502);
    return { error: error instanceof Error ? error.message : "Upload failed." };
  }
});
