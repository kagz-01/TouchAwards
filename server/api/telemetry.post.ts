import { defineEventHandler, getHeader, readBody, setResponseStatus } from "h3";
import { z } from "zod";
import { getSql } from "@/lib/db";

const telemetryPayloadSchema = z.object({
  sessionId: z.string().trim().min(6).max(80),
  eventType: z.enum(["page_view", "product_view", "cart_add", "checkout_start", "whatsapp_click"]),
  path: z.string().trim().min(1).max(200).default("/"),
  productSlug: z.string().trim().max(80).default(""),
  meta: z
    .object({
      qty: z.number().int().min(1).max(500).optional(),
      totalKes: z.number().int().min(0).max(100_000_000).optional(),
      itemsCount: z.number().int().min(0).max(200).optional(),
    })
    .optional(),
});

function detectDevice(ua: string | undefined): "mobile" | "tablet" | "desktop" {
  if (!ua) return "desktop";
  if (/ipad|tablet|playbook|silk/i.test(ua)) return "tablet";
  if (/mobi|iphone|android/i.test(ua)) return "mobile";
  return "desktop";
}

function decodeHeader(val: string | undefined): string {
  if (!val) return "";
  try {
    return decodeURIComponent(val).trim().slice(0, 80);
  } catch {
    return val.trim().slice(0, 80);
  }
}

export default defineEventHandler(async (event) => {
  const fetchSite = getHeader(event, "sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    setResponseStatus(event, 403);
    return { ok: false };
  }

  let rawBody: unknown;
  try {
    rawBody = await readBody(event);
  } catch {
    return { ok: true };
  }

  const parsed = telemetryPayloadSchema.safeParse(rawBody);
  if (!parsed.success) {
    return { ok: true };
  }

  const { sessionId, eventType, path, productSlug, meta } = parsed.data;
  if (path.startsWith("/admin")) {
    return { ok: true };
  }

  const device = detectDevice(getHeader(event, "user-agent"));
  const city = decodeHeader(getHeader(event, "x-vercel-ip-city"));
  const country = decodeHeader(getHeader(event, "x-vercel-ip-country"));

  try {
    const sql = await getSql();
    await sql.query(
      `INSERT INTO store_telemetry_events (session_id, event_type, path, product_slug, device, city, country, meta)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)`,
      [sessionId, eventType, path, productSlug, device, city, country, JSON.stringify(meta ?? {})],
    );
  } catch {
    // Telemetry is best-effort and must never fail storefront UX
  }

  return { ok: true };
});
