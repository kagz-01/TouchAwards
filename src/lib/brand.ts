export const BRAND = {
  name: "Touchline Awards",
  line: "Awards worth being remembered for.",
  promise: "Engraved, proofed, delivered by your event date.",
  parent: "Touchline Branding Limited",
  sister: "TouchGift",
  email: "info@touchgiftshop.co.ke",
  phoneDisplay: "+254 183 172 111",
  phoneTel: "+254183172111",
  whatsapp: "254183172111",
  address: "Park Towers, Utalii Street, Nairobi",
  hours: "Mon–Fri 8:00–7:15 · Sat 9:00–5:00 · Sun closed",
  maps: "https://www.google.com/maps/search/?api=1&query=Park+Towers+Utalii+Street+Nairobi",
  sisterUrl: "https://touchgiftshop.co.ke/",
  parentUrl: "https://touchlineltd.co.ke/",
} as const;

export function waLink(text: string) {
  return `https://wa.me/${BRAND.whatsapp}?text=${encodeURIComponent(text)}`;
}
