export type TelemetryEventType =
  "page_view" | "product_view" | "cart_add" | "checkout_start" | "whatsapp_click";

function getSessionId(): string {
  if (typeof window === "undefined") return "";
  try {
    const existing = window.sessionStorage.getItem("ta_sid");
    if (existing && existing.length >= 6) return existing;
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID().replace(/-/g, "").slice(0, 24)
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem("ta_sid", generated);
    return generated;
  } catch {
    return `ta${Date.now().toString(36)}`;
  }
}

/** Fires non-blocking first-party storefront analytics events without storing PII. */
export function trackTelemetryEvent(input: {
  eventType: TelemetryEventType;
  path?: string;
  productSlug?: string;
  meta?: { qty?: number; totalKes?: number; itemsCount?: number };
}) {
  if (typeof window === "undefined") return;
  const path = input.path ?? window.location.pathname;
  if (path.startsWith("/admin")) return;

  const sessionId = getSessionId();
  if (!sessionId) return;

  const payload = JSON.stringify({
    sessionId,
    eventType: input.eventType,
    path: path.slice(0, 200),
    productSlug: (input.productSlug ?? "").slice(0, 80),
    meta: input.meta,
  });

  try {
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([payload], { type: "application/json" });
      if (navigator.sendBeacon("/api/telemetry", blob)) return;
    }
    void fetch("/api/telemetry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    });
  } catch {
    // Never interrupt shopping flows if telemetry fails
  }
}
