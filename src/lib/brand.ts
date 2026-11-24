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
