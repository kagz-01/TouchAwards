export type CraftShowcaseItem = {
  id: string;
  label: string;
  method: string;
  caption: string;
  rawImage: string;
  brandedImage: string;
  productSlug: string;
};

export const DEFAULT_CRAFT_SHOWCASE: CraftShowcaseItem[] = [
  {
    id: "crystal",
    label: "Crystal · M568 Orbital",
    method: "Deep Crystal Sandblast",
    caption: "Optical bevelled crystal with frosted sub-surface logo and recipient lettering.",
    rawImage: "/products/AWD-067-01.webp",
    brandedImage: "/products/AWD-067-01.webp",
    productSlug: "m568-orbital-crystal-award",
  },
  {
    id: "africrest",
    label: "Kenyan · AfriCrest",
    method: "Full Color UV",
    caption: "Vibrant edge-to-edge full-colour emblem paired with crisp title hierarchy.",
    rawImage: "/products/AWD-193.webp",
    brandedImage: "/products/AWD-193.webp",
    productSlug: "africrest-crystal-award",
  },
  {
    id: "hardwood",
    label: "Hardwood · KNY-14 Valor",
    method: "Gold Foil Stamp",
    caption: "Architectural timber shield fitted with brushed gold metallic face.",
    rawImage: "/products/AWD-279.webp",
    brandedImage: "/products/AWD-279.webp",
    productSlug: "kny-14-valor-crystal-award",
  },
];

export const DEFAULT_SITE_CONTENT = {
  announcement: {
    mobile: "Proof before engraving",
    desktop: "Proof approval before engraving · Timing confirmed for your event date",
  },
  homeHero: {
    eyebrow: "Trophies & custom awards · Nairobi",
    title: "Make recognition feel personal.",
    description:
      "Choose a trophy, plaque or custom award for your team, school or occasion. Add names, review a proof, then confirm timing around your event.",
  },
  contactBar: {
    whatsappLabel: "Nairobi Workshop · Park Towers",
    hours: "Mon–Sat · 8:30 AM – 5:30 PM EAT",
    leadTimeNote: "Typical proof in 4 hours · engraving within 48 hours after sign-off",
  },
  seoMeta: {
    siteTagline: "Trophies, Engraved Plaques & Custom Awards in Kenya",
    defaultDescription:
      "Order crystal trophies, wooden plaques, and engraved corporate or school awards across Kenya. Preview engraving before you pay.",
  },
  craftShowcase: DEFAULT_CRAFT_SHOWCASE,
};

export type StorefrontContent = typeof DEFAULT_SITE_CONTENT;
