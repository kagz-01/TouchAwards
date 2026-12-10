const whatsapp = (import.meta.env.VITE_WHATSAPP_NUMBER || "254142677898").replace(/\D/g, "");

export const BRAND = {
  name: "TouchAwards",
  line: "Awards worth being remembered for.",
  promise: "Engraved, proofed, delivered by your event date.",
  parent: "Touchline Branding Limited",
  sister: "TouchGift",
  email: import.meta.env.VITE_CONTACT_EMAIL || "touchawardske@gmail.com",
  phoneDisplay: import.meta.env.VITE_PHONE_DISPLAY || "+254 142 677 898",
  phoneTel: import.meta.env.VITE_PHONE_TEL || "+254142677898",
  whatsapp,
  address: "Park Towers, Utalii Street, Nairobi",
  hours: "Mon–Fri 8:00–7:15 · Sat 9:00–5:00 · Sun closed",
  maps: "https://www.google.com/maps/search/?api=1&query=Park+Towers+Utalii+Street+Nairobi",
  sisterUrl: "https://touchgiftshop.co.ke/",
  parentUrl: "https://touchlineltd.com/",
} as const;

export const WHATSAPP_ENQUIRY_TEMPLATE = [
  "Hello TouchAwards, I’m looking for an award.",
  "",
  "Occasion/event:",
  "Event date:",
  "Quantity:",
  "Budget per piece:",
  "Delivery town:",
  "",
  "Please recommend suitable options and confirm the lead time.",
].join("\n");

export function waLink(text: string) {
  return `https://wa.me/${BRAND.whatsapp}?text=${encodeURIComponent(text)}`;
}

export interface BulkWhatsAppInput {
  productName: string;
  sku: string;
  qty: number;
  sizeLabel?: string;
  methodLabel: string;
  sharedLine?: string;
  subtitleLine?: string;
  wordingMode: "shared" | "roster";
  names: string[];
  studioDesignReady?: boolean;
  unitKes: string;
  totalKes: string;
  savingsPct: number;
  productUrl?: string;
}

/** Formats a pre-filled WhatsApp message for bulk orders so buyers can attach logos and winner lists directly. */
export function buildBulkWhatsAppMessage(input: BulkWhatsAppInput) {
  const wordingSummary =
    input.wordingMode === "roster" && input.names.length > 0
      ? (() => {
          const sample = input.names.slice(0, 5).join(", ");
          const remainder = input.names.length - 5;
          return `${input.names.length} individual names (${sample}${remainder > 0 ? `, +${remainder} more` : ""})`;
        })()
      : input.wordingMode === "roster"
        ? "Individual winner names (attaching Excel / list next)"
        : "Uniform wording & logo across all pieces";

  const sharedParts = [input.sharedLine?.trim(), input.subtitleLine?.trim()].filter(Boolean);
  const priceLine =
    input.savingsPct > 0
      ? `${input.totalKes} (${input.unitKes}/pc · ${input.savingsPct}% bulk saving)`
      : `${input.totalKes} (${input.unitKes}/pc)`;

  const lines = [
    "Hello TouchAwards, I’d like to share our artwork & details for a bulk awards order:",
    "",
    `• Award: ${input.productName} (SKU: ${input.sku})`,
    `• Quantity: ${input.qty} pcs${input.sizeLabel ? ` · Size: ${input.sizeLabel}` : ""}`,
    `• Branding method: ${input.methodLabel}`,
    ...(sharedParts.length > 0 ? [`• Shared wording: ${sharedParts.join(" · ")}`] : []),
    `• Recipient list: ${wordingSummary}`,
    `• Artwork / studio status: ${
      input.studioDesignReady
        ? "Mockup saved in Live Studio (attaching original logo/crest file next)"
        : "Attaching logo/crest file (AI, PDF, PNG or SVG) next"
    }`,
    `• Estimated total: ${priceLine}`,
    ...(input.productUrl ? [`• Piece link: ${input.productUrl}`] : []),
    "",
    "I’m attaching our logo/artwork and recipient list below — please prepare our digital proof and confirm turnaround.",
  ];

  return lines.join("\n");
}
