import { useEffect, useState } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { BrandingMethodId } from "@/lib/branding";
import type { AddonId, FontId, PlaceId } from "@/lib/catalog";
import { uid } from "@/lib/utils";

export type Engraving = {
  lines: [string, string, string];
  font: FontId;
  logo?: string;
  logoScale?: number;
  brandingMethod?: BrandingMethodId;
  customPreviewUrl?: string;
  customSummary?: string;
  customizationPayload?: {
    product_name: string;
    customization_type: string;
    text_elements: {
      text: string;
      font: string;
      size: number;
      color: string;
      x: number;
      y: number;
      bold: boolean;
      italic: boolean;
    }[];
    has_logo: boolean;
    bulk_names: string[];
    preview_url?: string | null;
  };
};

export type CartLine = {
  id: string;
  slug: string;
  qty: number;
  sizeId?: string;
  engraving: Engraving;
  names: string[];
  addons: AddonId[];
};

export type OrderStatus =
  "received" | "proof" | "change" | "approved" | "production" | "check" | "out" | "delivered";

export const ORDER_STAGES: { id: OrderStatus; label: string; detail: string }[] = [
  { id: "received", label: "Received", detail: "The order is in. Nothing is cut yet." },
  { id: "proof", label: "Proof sent", detail: "Check every name against the preview." },
  { id: "approved", label: "Approved", detail: "You signed the wording. This is the contract." },
  {
    id: "production",
    label: "In production",
    detail: "Engraving is underway from the approved proof.",
  },
  {
    id: "check",
    label: "Quality check",
    detail: "Spelling, finish, and the box, before it leaves.",
  },
  { id: "out", label: "Out for delivery", detail: "With the courier, or ready at Park Towers." },
  { id: "delivered", label: "Delivered", detail: "It should be in the room." },
];

export type OrderContact = {
  name: string;
  phone: string;
  email: string;
  company: string;
  kra: string;
  place: PlaceId;
  town: string;
  eventDate: string;
  note: string;
};

export type Order = {
  id: string;
  createdAt: string;
  lines: CartLine[];
  contact: OrderContact;
  pay: "mpesa" | "card" | "invoice" | "paystack";
  payDetail: string;
  total: number;
  dueNow: number;
  status: OrderStatus;
  proofNote: string;
  preDispatchPhotoUrl?: string;
  code?: string;
  paymentReference?: string;
  paymentStatus?: "initializing" | "pending" | "success" | "failed";
};

export type Quote = {
  id: string;
  at: string;
  summary: string;
};

type Draft = {
  eventDate: string;
  place: PlaceId;
  town: string;
  code: string;
};

type ShopState = {
  cart: CartLine[];
  orders: Order[];
  quotes: Quote[];
  compare: string[];
  reminder: string;
  draft: Draft;
  addLine: (line: Omit<CartLine, "id">) => string;
  updateLine: (id: string, patch: Partial<CartLine>) => void;
  removeLine: (id: string) => void;
  restoreLine: (line: CartLine) => void;
  clearCart: () => void;
  setDraft: (patch: Partial<Draft>) => void;
  placeOrder: (order: Omit<Order, "id" | "createdAt">) => string;
  savePaidOrder: (order: Order) => void;
  setStatus: (id: string, status: OrderStatus, proofNote?: string) => void;
  updateOrderLines: (id: string, lines: CartLine[]) => void;
  toggleCompare: (slug: string) => void;
  addQuote: (summary: string) => string;
  setReminder: (email: string) => void;
};

const emptyDraft: Draft = { eventDate: "", place: "nairobi", town: "Nairobi", code: "" };

export const useShop = create<ShopState>()(
  persist(
    (set, get) => ({
      cart: [],
      orders: [],
      quotes: [],
      compare: [],
      reminder: "",
      draft: emptyDraft,
      addLine: (line) => {
        const id = uid("LN");
        set({ cart: [...get().cart, { ...line, id }] });
        if (typeof window !== "undefined") {
          void import("@/lib/telemetry")
            .then(({ trackTelemetryEvent }) =>
              trackTelemetryEvent({
                eventType: "cart_add",
                productSlug: line.slug,
                meta: { qty: line.names.length > 1 ? line.names.length : line.qty },
              }),
            )
            .catch(() => {});
        }
        return id;
      },
      updateLine: (id, patch) =>
        set({
          cart: get().cart.map((line) => (line.id === id ? { ...line, ...patch } : line)),
        }),
      removeLine: (id) => set({ cart: get().cart.filter((line) => line.id !== id) }),
      restoreLine: (line) => set({ cart: [...get().cart, line] }),
      clearCart: () => set({ cart: [] }),
      setDraft: (patch) => set({ draft: { ...get().draft, ...patch } }),
      placeOrder: (order) => {
        const id = uid("TL");
        const next: Order = { ...order, id, createdAt: new Date().toISOString() };
        set({ orders: [next, ...get().orders], cart: [] });
        return id;
      },
      savePaidOrder: (order) =>
        set({
          orders: [order, ...get().orders.filter((item) => item.id !== order.id)],
          cart: get().cart.filter(
            (line) => !order.lines.some((orderLine) => orderLine.id === line.id),
          ),
        }),
      setStatus: (id, status, proofNote) =>
        set({
          orders: get().orders.map((order) =>
            order.id === id ? { ...order, status, proofNote: proofNote ?? order.proofNote } : order,
          ),
        }),
      updateOrderLines: (id, lines) =>
        set({
          orders: get().orders.map((order) => (order.id === id ? { ...order, lines } : order)),
        }),
      toggleCompare: (slug) => {
        const current = get().compare;
        if (current.includes(slug)) {
          set({ compare: current.filter((item) => item !== slug) });
          return;
        }
        if (current.length >= 3) return;
        set({ compare: [...current, slug] });
      },
      addQuote: (summary) => {
        const id = uid("QT");
        set({
          quotes: [{ id, at: new Date().toISOString(), summary }, ...get().quotes],
        });
        return id;
      },
      setReminder: (email) => set({ reminder: email }),
    }),
    {
      name: "touchline-awards-v1",
      skipHydration: true,
      storage: createJSONStorage(() => localStorage),
    },
  ),
);

export function blankEngraving(): Engraving {
  return { lines: ["", "", ""], font: "classic", logoScale: 1 };
}

export type StudioSavedDetailLike = {
  imageUrl: string | null;
  text: string;
  lines: [string, string, string];
  brandingMethodId: BrandingMethodId;
  fulfillmentPayload: {
    product_name: string;
    customization_type: string;
    text_elements: {
      text: string;
      font: string;
      size: number;
      color: string;
      x: number;
      y: number;
      bold: boolean;
      italic: boolean;
    }[];
    has_logo: boolean;
    bulk_names: string[];
    preview_url?: string | null;
  };
};

export function applyStudioDetailToEngraving(
  current: Engraving,
  detail: StudioSavedDetailLike,
): Engraving {
  return {
    ...current,
    lines: detail.lines,
    brandingMethod: detail.brandingMethodId,
    customPreviewUrl: detail.imageUrl ?? undefined,
    customSummary: detail.text,
    customizationPayload: {
      product_name: detail.fulfillmentPayload.product_name,
      customization_type: detail.fulfillmentPayload.customization_type,
      text_elements: detail.fulfillmentPayload.text_elements,
      has_logo: detail.fulfillmentPayload.has_logo,
      bulk_names: detail.fulfillmentPayload.bulk_names,
      preview_url: detail.fulfillmentPayload.preview_url,
    },
  };
}

export function sanitizeLinesForServer(lines: CartLine[]): CartLine[] {
  return lines.map((line) => {
    const previewUrl =
      line.engraving.customPreviewUrl &&
      /^https?:\/\//.test(line.engraving.customPreviewUrl) &&
      line.engraving.customPreviewUrl.length <= 500
        ? line.engraving.customPreviewUrl
        : undefined;
    const payload = line.engraving.customizationPayload
      ? {
          ...line.engraving.customizationPayload,
          preview_url: previewUrl ?? null,
        }
      : undefined;
    return {
      ...line,
      engraving: {
        lines: line.engraving.lines,
        font: line.engraving.font,
        logoScale: line.engraving.logoScale,
        brandingMethod: line.engraving.brandingMethod,
        ...(previewUrl ? { customPreviewUrl: previewUrl } : {}),
        ...(line.engraving.customSummary ? { customSummary: line.engraving.customSummary } : {}),
        ...(payload ? { customizationPayload: payload } : {}),
      },
    };
  });
}

export function useShopReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const unsub = useShop.persist.onFinishHydration(() => setReady(true));
    if (useShop.persist.hasHydrated()) setReady(true);
    else void useShop.persist.rehydrate();
    return unsub;
  }, []);
  return ready;
}

export const CODES: Record<string, number> = {
  EARLY10: 0.1,
  WELCOME5: 0.05,
};
