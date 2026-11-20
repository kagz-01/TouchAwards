export type OccasionId = "corporate" | "school" | "sports" | "community" | "personal";
export type TypeId = "crystal" | "plaque" | "trophy" | "desk";
export type MaterialId =
  | "crystal"
  | "glass"
  | "acrylic"
  | "wood"
  | "metal"
  | "marble"
  | "mixed";
export type FontId = "classic" | "modern" | "caps";
export type AddonId = "box" | "card" | "ribbon";
export type PlaceId = "nairobi" | "upcountry" | "pickup";

export type Plate = {
  top: string;
  left: string;
  width: string;
  height?: string;
  ink: "ink" | "paper";
};

export type Product = {
  slug: string;
  sku: string;
  name: string;
  image: string;
  gallery: string[];
  blurb: string;
  story: string;
  ideal: string;
  occasions: OccasionId[];
  subs: string[];
  type: TypeId;
  material: MaterialId;
  prices: [number, number, number, number, number];
  cm: string;
  lead: number;
  ready?: boolean;
  kenyan?: boolean;
  best?: boolean;
  lines: 2 | 3;
  family?: string;
  sized?: boolean;
  plate: Plate;
};

export const QTY_BREAKS = [1, 5, 10, 25, 50] as const;

export const SIZES = [
  { id: "compact", label: "Compact", note: "The shorter piece in the set", factor: 0.84 },
  { id: "classic", label: "Classic", note: "The middle height, as the centre of the photo", factor: 1 },
  { id: "statement", label: "Statement", note: "The tallest piece in the set", factor: 1.18 },
] as const;

export const ADDONS: { id: AddonId; label: string; price: number; detail: string }[] = [
  {
    id: "box",
    label: "Presentation box",
    price: 800,
    detail: "A rigid box. The last thing the recipient remembers is the unboxing.",
  },
  {
    id: "card",
    label: "Citation card",
    price: 450,
    detail: "A printed card with the citation, slipped inside the box.",
  },
  {
    id: "ribbon",
    label: "Neck ribbon",
    price: 250,
    detail: "For discs and medals that will be worn on stage.",
  },
];

export const BUDGETS = [
  { id: "1500", label: "Under KSh 1,500", min: 0, max: 1500 },
  { id: "5000", label: "KSh 1,500 – 5,000", min: 1500, max: 5000 },
  { id: "15000", label: "KSh 5,000 – 15,000", min: 5000, max: 15000 },
  { id: "15000p", label: "KSh 15,000+", min: 15000, max: Number.POSITIVE_INFINITY },
] as const;

export const QTY_BANDS = [
  { id: "one", label: "A single gift", qty: 1 },
  { id: "group", label: "A small group, 2–20", qty: 10 },
  { id: "bulk", label: "Bulk, 20 or more", qty: 25 },
] as const;

export const OCCASIONS: {
  id: OccasionId;
  title: string;
  short: string;
  lede: string;
  image: string;
  subs: { id: string; label: string }[];
}[] = [
  {
    id: "corporate",
    title: "Corporate & employee",
    short: "Corporate",
    lede: "Recognise your people without the stress of a typo or a late box.",
    image: "/products/AWD-067-01.jpeg",
    subs: [
      { id: "employee-month", label: "Employee of the month" },
      { id: "long-service", label: "Long service" },
      { id: "retirement", label: "Retirement & farewell" },
      { id: "sales", label: "Sales & performance" },
      { id: "leadership", label: "Leadership" },
      { id: "client", label: "Client & partner" },
      { id: "gala", label: "Gala & industry" },
    ],
  },
  {
    id: "school",
    title: "School & education",
    short: "School",
    lede: "Prize-giving that still looks generous when you are ordering for a whole hall.",
    image: "/products/AWD-231.jpg",
    subs: [
      { id: "prize", label: "Prize-giving" },
      { id: "graduation", label: "Graduation" },
      { id: "cocurricular", label: "Music, drama, debate" },
      { id: "sports-day", label: "Sports day" },
    ],
  },
  {
    id: "sports",
    title: "Sports",
    short: "Sports",
    lede: "Bold, photogenic awards for the podium and for everyone who turned up.",
    image: "/products/AWD-029-02.jpeg",
    subs: [
      { id: "football", label: "Football" },
      { id: "rugby", label: "Rugby" },
      { id: "athletics", label: "Athletics" },
      { id: "tournament", label: "Tournament packs" },
    ],
  },
  {
    id: "community",
    title: "Community & faith",
    short: "Community",
    lede: "Appreciation that feels specific: church, SACCO, NGO, or the volunteers who stayed.",
    image: "/products/AWD-203.jpg",
    subs: [
      { id: "church", label: "Church & ministry" },
      { id: "sacco", label: "SACCO & associations" },
      { id: "ngo", label: "NGO recognition" },
      { id: "volunteer", label: "Volunteers" },
    ],
  },
  {
    id: "personal",
    title: "Personal & special",
    short: "Personal",
    lede: "For a mentor, a parent, a pastor, or a quiet anniversary of a life’s work.",
    image: "/products/AWD-059.jpeg",
    subs: [
      { id: "mentor", label: "Mentor & teacher" },
      { id: "parent", label: "Parent" },
      { id: "anniversary", label: "Anniversary" },
    ],
  },
];

export const TYPES: { id: TypeId; label: string }[] = [
  { id: "crystal", label: "Crystal & glass" },
  { id: "plaque", label: "Plaques & shields" },
  { id: "trophy", label: "Trophies" },
  { id: "desk", label: "Desk & executive" },
];

export const MATERIALS: { id: MaterialId; label: string }[] = [
  { id: "crystal", label: "Crystal" },
  { id: "glass", label: "Glass" },
  { id: "acrylic", label: "Acrylic" },
  { id: "wood", label: "Wood" },
  { id: "metal", label: "Metal" },
  { id: "marble", label: "Marble & stone" },
  { id: "mixed", label: "Mixed material" },
];

const trio = true;

function item(
  p: Omit<Product, "gallery"> & { gallery?: string[] },
): Product {
  return { ...p, gallery: p.gallery ?? [p.image] };
}

export const PRODUCTS: Product[] = [
  item({
    slug: "rising-star",
    sku: "AWD-067",
    name: "Rising Star",
    image: "/products/AWD-067-01.jpeg",
    blurb: "A gold figure lifting a star through a crystal ring. For the person everyone already points to.",
    story: "This is the award you give when the room should understand, without a speech, that someone was seen.",
    ideal: "Employee of the month, sales champions, sports MVPs",
    occasions: ["corporate", "sports", "school"],
    subs: ["employee-month", "sales", "football", "prize"],
    type: "trophy",
    material: "mixed",
    prices: [10500, 9600, 8800, 7900, 7100],
    cm: "about 18 cm",
    lead: 5,
    best: true,
    sized: trio,
    lines: 2,
    family: "star",
    plate: { top: "18%", left: "38%", width: "24%", height: "22%", ink: "ink" },
  }),
  item({
    slug: "laurel-circle",
    sku: "AWD-029",
    name: "Laurel Circle",
    image: "/products/AWD-029-02.jpeg",
    blurb: "A full crystal disc held in a gold laurel. Classic podium language, without looking borrowed.",
    story: "Laurels still mean what they meant: this was earned, and other people watched.",
    ideal: "Sports finals, academic excellence, annual awards",
    occasions: ["sports", "school", "corporate"],
    subs: ["football", "athletics", "prize", "gala", "leadership"],
    type: "trophy",
    material: "mixed",
    prices: [9800, 9000, 8200, 7400, 6600],
    cm: "about 20 cm",
    lead: 5,
    best: true,
    sized: trio,
    lines: 3,
    family: "laurel",
    plate: { top: "14%", left: "37%", width: "26%", height: "28%", ink: "ink" },
  }),
  item({
    slug: "laurel-octagon",
    sku: "AWD-143",
    name: "Laurel Octagon",
    image: "/products/AWD-143.jpg",
    gallery: ["/products/AWD-143.jpg", "/products/AWD-143-01.jpg", "/products/AWD-143-02.jpg"],
    blurb: "Faceted crystal, a gold wreath, and a walnut base. The set photographs cleanly on a stage.",
    story: "Use one design across first, second, and third so the hierarchy is in the height, not a mismatch of styles.",
    ideal: "Matched podium sets, partner appreciation",
    occasions: ["sports", "school", "corporate"],
    subs: ["tournament", "prize", "leadership", "client"],
    type: "crystal",
    material: "mixed",
    prices: [9200, 8400, 7700, 6900, 6200],
    cm: "about 18 cm",
    lead: 5,
    best: true,
    sized: trio,
    lines: 3,
    family: "laurel",
    plate: { top: "28%", left: "40%", width: "20%", height: "24%", ink: "ink" },
  }),
  item({
    slug: "africa-crest",
    sku: "AWD-193",
    name: "Africa Crest",
    image: "/products/AWD-193-01.jpeg",
    blurb: "The continent, cut in crystal, on a black plinth. For guests, partners, and anyone who should take Kenya home.",
    story: "Give this when the award is also a welcome. It reads clearly across a boardroom table.",
    ideal: "Client gifts, conferences, visiting delegations",
    occasions: ["corporate", "community", "personal"],
    subs: ["client", "gala", "ngo"],
    type: "crystal",
    material: "crystal",
    prices: [11800, 10800, 9900, 8900, 8000],
    cm: "about 16 cm",
    lead: 6,
    best: true,
    kenyan: true,
    sized: trio,
    lines: 2,
    plate: { top: "28%", left: "39%", width: "22%", height: "28%", ink: "ink" },
  }),
  item({
    slug: "harambee",
    sku: "AWD-203",
    name: "Harambee",
    image: "/products/AWD-203.jpg",
    blurb: "A crystal obelisk edged in the Kenyan flag. The centre panel takes a name and a line of thanks.",
    story: "For the colleague, elder, or volunteer whose work was for other people, not for the photograph.",
    ideal: "National days, community leadership, corporate gala",
    occasions: ["community", "corporate"],
    subs: ["church", "ngo", "gala", "volunteer"],
    type: "crystal",
    material: "mixed",
    prices: [8900, 8200, 7500, 6800, 6100],
    cm: "about 22 cm",
    lead: 7,
    best: true,
    kenyan: true,
    lines: 3,
    plate: { top: "28%", left: "30%", width: "40%", height: "36%", ink: "paper" },
  }),
  item({
    slug: "ink-tower",
    sku: "AWD-208",
    name: "Ink Tower",
    image: "/products/AWD-208.jpeg",
    gallery: ["/products/AWD-208.jpeg", "/products/AWD-208-02.jpeg", "/products/AWD-208-01.jpeg"],
    blurb: "Black crystal column with a clear window for the name. Quiet enough for a board, tall enough for a stage.",
    story: "Executive awards fail when they shout. This one holds the name in a small clear band and lets the rest stay still.",
    ideal: "Leadership, long service, industry awards",
    occasions: ["corporate"],
    subs: ["leadership", "long-service", "gala", "retirement"],
    type: "desk",
    material: "mixed",
    prices: [18400, 16900, 15500, 14000, 12600],
    cm: "about 24 cm",
    lead: 7,
    best: true,
    sized: trio,
    lines: 3,
    plate: { top: "36%", left: "40%", width: "20%", height: "16%", ink: "ink" },
  }),
  item({
    slug: "heritage-shield",
    sku: "AWD-279",
    name: "Heritage Shield",
    image: "/products/AWD-279.jpeg",
    blurb: "Wood shield, gold plate, and a small medallion. The school and club classic, done without plastic shine.",
    story: "Parents photograph this one. Keep the plate short so the name is the largest thing on it.",
    ideal: "Prize-giving, sports day, church appreciation",
    occasions: ["school", "sports", "community"],
    subs: ["prize", "sports-day", "church", "football"],
    type: "plaque",
    material: "wood",
    prices: [3200, 2900, 2600, 2300, 2000],
    cm: "about 18 cm",
    lead: 2,
    ready: true,
    best: true,
    sized: trio,
    lines: 3,
    family: "shield",
    plate: { top: "46%", left: "36%", width: "28%", height: "22%", ink: "ink" },
  }),
  item({
    slug: "star-plaque",
    sku: "AWD-231",
    name: "Star Plaque",
    image: "/products/AWD-231.jpg",
    gallery: ["/products/AWD-231.jpg", "/products/AWD-231-01.jpg"],
    blurb: "A walnut plaque, a brushed star, and a plate for the name. The honest award when the hall is full.",
    story: "Volume should not look careless. This stays handsome at fifty, and at two hundred.",
    ideal: "Participation, class prizes, volunteers",
    occasions: ["school", "sports", "community"],
    subs: ["prize", "tournament", "sports-day", "volunteer", "church"],
    type: "plaque",
    material: "wood",
    prices: [1450, 1280, 1120, 980, 860],
    cm: "about 15 cm",
    lead: 2,
    ready: true,
    best: true,
    sized: trio,
    lines: 2,
    plate: { top: "70%", left: "38%", width: "24%", height: "10%", ink: "ink" },
  }),
  item({
    slug: "sail-plate",
    sku: "AWD-064",
    name: "Sail Plate",
    image: "/products/AWD-064.jpeg",
    gallery: ["/products/AWD-064.jpeg", "/products/AWD-064-01.jpeg"],
    blurb: "Brushed metal in a black sail. The engraved sample shows how a logo and four lines actually sit.",
    story: "Procurement officers trust what they can read. Send the proof, then we cut. Not the other way round.",
    ideal: "Promotions, retirements, partner awards",
    occasions: ["corporate"],
    subs: ["retirement", "client", "leadership", "long-service"],
    type: "plaque",
    material: "metal",
    prices: [11200, 10200, 9400, 8500, 7600],
    cm: "about 22 cm",
    lead: 5,
    sized: trio,
    lines: 3,
    plate: { top: "38%", left: "39%", width: "18%", height: "28%", ink: "ink" },
  }),
  item({
    slug: "arc-column",
    sku: "AWD-198",
    name: "Arc Column",
    image: "/products/AWD-198-01.jpeg",
    blurb: "A soft-corner crystal column on a Greek-key base. Three heights, one design, so tiers look related.",
    story: "Good, better, best should feel like a family. Height does the ranking. The engraving does the person.",
    ideal: "Staff awards with a clear first, second, and third",
    occasions: ["corporate"],
    subs: ["employee-month", "leadership", "client"],
    type: "crystal",
    material: "crystal",
    prices: [6500, 5900, 5400, 4800, 4300],
    cm: "about 18 cm",
    lead: 5,
    sized: trio,
    lines: 3,
    plate: { top: "22%", left: "38%", width: "24%", height: "30%", ink: "ink" },
  }),
  item({
    slug: "facet-column",
    sku: "AWD-180",
    name: "Facet Column",
    image: "/products/AWD-180.jpeg",
    blurb: "Octagonal crystal on a clear drum with a blue collar. Light does most of the work.",
    story: "For monthly recognition that should still feel like an object, not a certificate in disguise.",
    ideal: "Employee of the month, service milestones",
    occasions: ["corporate"],
    subs: ["employee-month", "long-service", "leadership"],
    type: "crystal",
    material: "crystal",
    prices: [7200, 6600, 6000, 5400, 4900],
    cm: "about 20 cm",
    lead: 5,
    sized: trio,
    lines: 3,
    plate: { top: "20%", left: "38%", width: "24%", height: "32%", ink: "ink" },
  }),
  item({
    slug: "slate-angle",
    sku: "AWD-187",
    name: "Slate Angle",
    image: "/products/AWD-187-02.jpeg",
    blurb: "A slant of black slate inside clear crystal. Architectural, and serious in a good way.",
    story: "Use it for leadership awards where a cup would feel like the wrong decade.",
    ideal: "Leadership, industry judging, partner gifts",
    occasions: ["corporate"],
    subs: ["leadership", "gala", "client"],
    type: "crystal",
    material: "mixed",
    prices: [10800, 9900, 9100, 8200, 7400],
    cm: "about 20 cm",
    lead: 6,
    sized: trio,
    lines: 3,
    plate: { top: "18%", left: "40%", width: "20%", height: "20%", ink: "paper" },
  }),
  item({
    slug: "bronze-fold",
    sku: "AWD-104",
    name: "Bronze Fold",
    image: "/products/AWD-104.jpeg",
    blurb: "A desk column in black and brushed bronze. It sits beside a monitor and does not apologise.",
    story: "Some awards are carried on stage. This one stays on the desk, which is where the work happened.",
    ideal: "Sales clubs, executive recognition",
    occasions: ["corporate"],
    subs: ["sales", "leadership"],
    type: "desk",
    material: "metal",
    prices: [8900, 8200, 7500, 6800, 6100],
    cm: "about 19 cm",
    lead: 5,
    sized: trio,
    lines: 3,
    plate: { top: "14%", left: "36%", width: "28%", height: "22%", ink: "paper" },
  }),
  item({
    slug: "peak-halo-gold",
    sku: "AWD-281G",
    name: "Peak Halo, Gold",
    image: "/products/AWD-281-02.jpeg",
    blurb: "A mountain held in a broken gold ring, on grey stone. For people who climbed something real.",
    story: "Pair it with the silver halo when you need two tiers that still belong together.",
    ideal: "Peak performance, founders, endurance events",
    occasions: ["corporate", "sports", "personal"],
    subs: ["sales", "leadership", "athletics", "mentor"],
    type: "trophy",
    material: "mixed",
    prices: [13600, 12500, 11400, 10300, 9300],
    cm: "about 18 cm",
    lead: 6,
    sized: trio,
    lines: 2,
    family: "peak",
    kenyan: true,
    plate: { top: "40%", left: "41%", width: "18%", height: "22%", ink: "ink" },
  }),
  item({
    slug: "peak-halo-silver",
    sku: "AWD-281S",
    name: "Peak Halo, Silver",
    image: "/products/AWD-281-01.jpeg",
    blurb: "The same mountain, in a brushed silver ring. The quieter twin of the gold halo.",
    story: "Second place should still feel chosen. Same design, different metal, no leftover stock look.",
    ideal: "Runners-up, department awards, partner gifts",
    occasions: ["corporate", "sports"],
    subs: ["leadership", "client", "tournament"],
    type: "trophy",
    material: "mixed",
    prices: [12400, 11400, 10400, 9400, 8500],
    cm: "about 18 cm",
    lead: 6,
    sized: trio,
    lines: 2,
    family: "peak",
    kenyan: true,
    plate: { top: "40%", left: "41%", width: "18%", height: "22%", ink: "ink" },
  }),
  item({
    slug: "orbit",
    sku: "AWD-280",
    name: "Orbit",
    image: "/products/AWD-280-01.jpeg",
    blurb: "A gold circle broken by a single bar. Modern, and readable from the third row.",
    story: "The bar is the horizon. Engrave above it, short, so the shape stays intact.",
    ideal: "Sales awards, design and tech teams, modern galas",
    occasions: ["corporate", "sports"],
    subs: ["sales", "employee-month", "gala"],
    type: "trophy",
    material: "mixed",
    prices: [7800, 7200, 6600, 5900, 5300],
    cm: "about 16 cm",
    lead: 5,
    sized: trio,
    lines: 2,
    plate: { top: "30%", left: "38%", width: "24%", height: "14%", ink: "ink" },
  }),
  item({
    slug: "signal",
    sku: "AWD-098R",
    name: "Signal",
    image: "/products/AWD-098-01.jpeg",
    blurb: "A clear panel in a red metal foot. Direct, graphic, and hard to ignore on a table of white boxes.",
    story: "Red is a decision. Use it when the award should be seen in the photograph, not only on the day.",
    ideal: "Campaign awards, sales sprints, sports day",
    occasions: ["corporate", "sports", "school"],
    subs: ["sales", "gala", "sports-day"],
    type: "crystal",
    material: "mixed",
    prices: [5400, 4900, 4500, 4000, 3600],
    cm: "about 14 cm",
    lead: 4,
    sized: trio,
    lines: 3,
    plate: { top: "16%", left: "42%", width: "18%", height: "28%", ink: "ink" },
  }),
  item({
    slug: "wreath-disc",
    sku: "AWD-028",
    name: "Wreath Disc",
    image: "/products/AWD-028-01.jpeg",
    blurb: "Crystal disc with an etched wreath, crystal spheres, and a thin blue bar for the name.",
    story: "The wreath is already the symbol. Your text only has to say who, and for what.",
    ideal: "Academic prizes, athletics, honour rolls",
    occasions: ["school", "sports"],
    subs: ["prize", "athletics", "graduation"],
    type: "crystal",
    material: "crystal",
    prices: [4500, 4100, 3700, 3300, 2900],
    cm: "about 16 cm",
    lead: 5,
    sized: trio,
    lines: 2,
    family: "laurel",
    plate: { top: "28%", left: "40%", width: "20%", height: "18%", ink: "ink" },
  }),
  item({
    slug: "current",
    sku: "AWD-081",
    name: "Current",
    image: "/products/AWD-081.jpeg",
    blurb: "A blue and black column with a cut wave. The year can live on the side; the name on the face.",
    story: "Useful when the programme repeats every year and you want the edition to be obvious.",
    ideal: "Annual sales leagues, employee of the year",
    occasions: ["corporate"],
    subs: ["sales", "employee-month", "gala"],
    type: "desk",
    material: "acrylic",
    prices: [4800, 4300, 3900, 3500, 3100],
    cm: "about 18 cm",
    lead: 2,
    ready: true,
    sized: trio,
    lines: 3,
    plate: { top: "28%", left: "60%", width: "14%", height: "30%", ink: "paper" },
  }),
  item({
    slug: "court-shield",
    sku: "AWD-078",
    name: "Court Shield",
    image: "/products/AWD-078.jpeg",
    blurb: "A shield of crystal between black spheres and a gold name bar. Formal, and a little ceremonial.",
    story: "Graduation and farewell both want this tone: respect, not noise.",
    ideal: "Graduation, retirement, head of school gifts",
    occasions: ["school", "corporate", "personal"],
    subs: ["graduation", "retirement", "leadership"],
    type: "crystal",
    material: "mixed",
    prices: [8600, 7900, 7200, 6500, 5800],
    cm: "about 20 cm",
    lead: 5,
    sized: trio,
    lines: 3,
    family: "shield",
    plate: { top: "30%", left: "40%", width: "20%", height: "28%", ink: "ink" },
  }),
  item({
    slug: "corner-plate",
    sku: "AWD-077",
    name: "Corner Plate",
    image: "/products/AWD-077.jpeg",
    blurb: "A brushed metal plaque with gold corners and a medallion. Sits flat, hangs well, ships safely.",
    story: "The practical award for clubs and classes. Engrave the plate, not the whole face.",
    ideal: "Participation, officials, long-serving volunteers",
    occasions: ["school", "sports", "community"],
    subs: ["sports-day", "volunteer", "tournament"],
    type: "plaque",
    material: "metal",
    prices: [2400, 2100, 1900, 1700, 1500],
    cm: "about 12 cm wide",
    lead: 2,
    ready: true,
    sized: trio,
    lines: 2,
    plate: { top: "42%", left: "38%", width: "24%", height: "18%", ink: "ink" },
  }),
  item({
    slug: "diamond-light",
    sku: "AWD-065",
    name: "Diamond Light",
    image: "/products/AWD-065-01.jpeg",
    gallery: ["/products/AWD-065-01.jpeg", "/products/AWD-065.jpeg"],
    blurb: "A diamond of crystal on a black plinth, flanked by cut spheres. Light, precise, gift-like.",
    story: "For a mentor or a quiet high performer who would rather not be handed a cup.",
    ideal: "Mentor gifts, personal excellence, department awards",
    occasions: ["corporate", "personal"],
    subs: ["leadership", "mentor", "employee-month"],
    type: "crystal",
    material: "crystal",
    prices: [6900, 6300, 5800, 5200, 4700],
    cm: "about 16 cm",
    lead: 5,
    sized: trio,
    lines: 2,
    plate: { top: "26%", left: "40%", width: "20%", height: "22%", ink: "ink" },
  }),
  item({
    slug: "timber-wedge",
    sku: "AWD-068",
    name: "Timber Wedge",
    image: "/products/AWD-068.jpeg",
    blurb: "A pale wood wedge in front of a frosted panel. The most restrained piece in the house.",
    story: "When the recipient’s taste is modern and a gold cup would embarrass you both.",
    ideal: "Design teams, architects, understated farewells",
    occasions: ["corporate", "personal"],
    subs: ["retirement", "client"],
    type: "desk",
    material: "wood",
    prices: [3600, 3300, 3000, 2700, 2400],
    cm: "about 14 cm",
    lead: 5,
    sized: trio,
    lines: 2,
    plate: { top: "22%", left: "36%", width: "28%", height: "36%", ink: "ink" },
  }),
  item({
    slug: "house-mark",
    sku: "AWD-066",
    name: "House Mark",
    image: "/products/AWD-066.jpeg",
    blurb: "A glass pentagon in a beech wedge. Simple enough for graduation, sharp enough for a firm.",
    story: "The shape is a small roof. It suits schools, new homes of teams, and first promotions.",
    ideal: "Graduation, house awards, promotions",
    occasions: ["school", "corporate", "personal"],
    subs: ["graduation", "prize", "employee-month"],
    type: "crystal",
    material: "mixed",
    prices: [4800, 4400, 4000, 3600, 3200],
    cm: "about 14 cm",
    lead: 4,
    sized: trio,
    lines: 3,
    plate: { top: "24%", left: "39%", width: "22%", height: "24%", ink: "ink" },
  }),
  item({
    slug: "ascent",
    sku: "AWD-063",
    name: "Ascent",
    image: "/products/AWD-063-01.jpeg",
    blurb: "Glass hexagon with a copper stair. For promotions, targets, and long climbs.",
    story: "Long service is not only years. Sometimes it is the staircase itself. Say which, on the glass.",
    ideal: "Promotions, five- and ten-year service, sales targets",
    occasions: ["corporate"],
    subs: ["sales", "leadership", "long-service"],
    type: "crystal",
    material: "mixed",
    prices: [6200, 5700, 5200, 4700, 4200],
    cm: "about 15 cm",
    lead: 5,
    sized: trio,
    lines: 3,
    plate: { top: "28%", left: "40%", width: "20%", height: "24%", ink: "ink" },
  }),
  item({
    slug: "star-block",
    sku: "AWD-062",
    name: "Star Block",
    image: "/products/AWD-062-02.jpeg",
    blurb: "A beech block, a star medallion, and a small glass pane for the name.",
    story: "Warm in the hand. Right for coaches, class teachers, and team captains.",
    ideal: "Coaches, teachers, club captains",
    occasions: ["school", "sports", "community"],
    subs: ["prize", "football", "volunteer"],
    type: "plaque",
    material: "wood",
    prices: [2800, 2500, 2200, 1950, 1700],
    cm: "about 14 cm",
    lead: 4,
    sized: trio,
    lines: 2,
    plate: { top: "8%", left: "37%", width: "26%", height: "16%", ink: "ink" },
  }),
  item({
    slug: "tide-ring",
    sku: "AWD-060",
    name: "Tide Ring",
    image: "/products/AWD-060.jpeg",
    blurb: "A crystal ring on a cast turquoise base, with a quiet etched wreath.",
    story: "Ceremonial without being gold-everywhere. Strong for galas that want colour.",
    ideal: "Gala tables, anniversaries, creative awards",
    occasions: ["corporate", "personal"],
    subs: ["gala", "anniversary"],
    type: "crystal",
    material: "mixed",
    prices: [9800, 9000, 8200, 7400, 6700],
    cm: "about 17 cm",
    lead: 6,
    sized: trio,
    lines: 2,
    plate: { top: "26%", left: "40%", width: "20%", height: "20%", ink: "ink" },
  }),
  item({
    slug: "north-star",
    sku: "AWD-059",
    name: "North Star",
    image: "/products/AWD-059.jpeg",
    blurb: "A tall glass pane, a wood fold, and a small gold star. Personal, and easy to live with.",
    story: "The right scale for a parent or a teacher. It does not need a stage to make sense.",
    ideal: "Parents, mentors, pastoral gifts",
    occasions: ["personal", "corporate"],
    subs: ["mentor", "parent", "retirement"],
    type: "crystal",
    material: "mixed",
    prices: [5600, 5100, 4600, 4100, 3700],
    cm: "about 18 cm",
    lead: 5,
    lines: 3,
    plate: { top: "16%", left: "18%", width: "20%", height: "28%", ink: "ink" },
  }),
  item({
    slug: "wave-frame",
    sku: "AWD-057",
    name: "Wave Frame",
    image: "/products/AWD-057-01.jpeg",
    blurb: "Beech above and below, a narrow glass pane between two waves.",
    story: "For long service: the wood is the years, the glass is the name you refuse to get wrong.",
    ideal: "10, 15, 20 years of service",
    occasions: ["corporate", "personal"],
    subs: ["long-service", "retirement"],
    type: "desk",
    material: "wood",
    prices: [5400, 4900, 4500, 4000, 3600],
    cm: "about 18 cm",
    lead: 5,
    sized: trio,
    lines: 3,
    plate: { top: "40%", left: "40%", width: "20%", height: "18%", ink: "ink" },
  }),
  item({
    slug: "night-glass",
    sku: "AWD-052",
    name: "Night Glass",
    image: "/products/AWD-052-02.jpeg",
    blurb: "A crystal block full of light, on a wood foot. It looks like a city after rain.",
    story: "A gala piece. Engrave low and short so the sparkle stays the first impression.",
    ideal: "Galas, VIP guest gifts, top performer of the year",
    occasions: ["corporate"],
    subs: ["gala", "client", "leadership"],
    type: "desk",
    material: "crystal",
    prices: [16800, 15400, 14100, 12800, 11500],
    cm: "about 18 cm",
    lead: 7,
    sized: trio,
    lines: 2,
    plate: { top: "62%", left: "38%", width: "24%", height: "12%", ink: "ink" },
  }),
  item({
    slug: "ridge-line",
    sku: "AWD-190",
    name: "Ridge Line",
    image: "/products/AWD-190-01.jpeg",
    blurb: "A wood landscape with a resin horizon and a glass peak. Highlands, without a cliché.",
    story: "For farewells and for visitors who should leave with a piece of the country, not a logo on a mug.",
    ideal: "Farewell, tourism boards, Kenyan corporate gifts",
    occasions: ["corporate", "personal", "community"],
    subs: ["retirement", "client", "anniversary"],
    type: "desk",
    material: "mixed",
    prices: [8400, 7700, 7000, 6300, 5700],
    cm: "about 14 cm",
    lead: 6,
    kenyan: true,
    sized: trio,
    lines: 2,
    plate: { top: "16%", left: "38%", width: "24%", height: "22%", ink: "ink" },
  }),
  item({
    slug: "stone-house",
    sku: "AWD-027",
    name: "Stone House",
    image: "/products/AWD-027.jpeg",
    gallery: ["/products/AWD-027.jpeg", "/products/AWD-027-01.jpeg"],
    blurb: "Green stone wedges holding a hexagon of glass. Heavy, cool, and deliberately plain.",
    story: "A firm that already has taste does not want extra gold. Give them stone and a precise name.",
    ideal: "Law, finance, architecture, partner gifts",
    occasions: ["corporate"],
    subs: ["leadership", "client", "gala"],
    type: "crystal",
    material: "marble",
    prices: [14200, 13000, 11900, 10800, 9800],
    cm: "about 16 cm",
    lead: 7,
    sized: trio,
    lines: 3,
    plate: { top: "18%", left: "40%", width: "20%", height: "26%", ink: "ink" },
  }),
  item({
    slug: "gilded-lens",
    sku: "AWD-050",
    name: "Gilded Lens",
    image: "/products/AWD-050.jpeg",
    blurb: "A brushed gold cylinder with an oval lens of crystal. Trophy weight, modern cut.",
    story: "It looks expensive because the metal is doing the talking. Keep the engraving inside the lens.",
    ideal: "Top sales, lifetime awards, conference best-in-show",
    occasions: ["corporate", "sports"],
    subs: ["sales", "gala", "athletics"],
    type: "trophy",
    material: "metal",
    prices: [15600, 14300, 13100, 11800, 10600],
    cm: "about 22 cm",
    lead: 7,
    sized: trio,
    lines: 3,
    plate: { top: "32%", left: "40%", width: "20%", height: "20%", ink: "ink" },
  }),
  item({
    slug: "together",
    sku: "AWD-046",
    name: "Together",
    image: "/products/AWD-046-01.jpeg",
    blurb: "Gold figures lifting a sphere over a crystal wedge. A team award that is obviously about more than one person.",
    story: "Engrave the team, not a single hero, unless the hero is the one who held the group together.",
    ideal: "Project teams, NGOs, volunteer crews",
    occasions: ["corporate", "community"],
    subs: ["leadership", "ngo", "volunteer"],
    type: "trophy",
    material: "acrylic",
    prices: [8900, 8200, 7500, 6800, 6100],
    cm: "about 12 cm",
    lead: 5,
    sized: trio,
    lines: 2,
    plate: { top: "48%", left: "38%", width: "28%", height: "16%", ink: "ink" },
  }),
  item({
    slug: "eclipse",
    sku: "AWD-139",
    name: "Eclipse",
    image: "/products/AWD-139-02.jpg",
    blurb: "A black disc over a crystal sphere and a smoked plinth. Formal, photographic, a little severe.",
    story: "For black-tie tables. The disc takes light engraving in a pale fill.",
    ideal: "Black-tie galas, chairperson’s award",
    occasions: ["corporate"],
    subs: ["gala", "leadership"],
    type: "desk",
    material: "acrylic",
    prices: [13200, 12100, 11100, 10000, 9000],
    cm: "about 20 cm",
    lead: 6,
    sized: trio,
    lines: 2,
    plate: { top: "12%", left: "40%", width: "20%", height: "18%", ink: "paper" },
  }),
  item({
    slug: "clear-round",
    sku: "AWD-042",
    name: "Clear Round",
    image: "/products/AWD-042-01.jpeg",
    blurb: "A plain crystal circle on a black block with two cut spheres. Nothing competes with the name.",
    story: "When you are unsure of taste, choose the round and write something specific. Specific beats ornate.",
    ideal: "Monthly staff awards, class prizes",
    occasions: ["corporate", "school"],
    subs: ["employee-month", "prize"],
    type: "crystal",
    material: "crystal",
    prices: [3800, 3400, 3100, 2700, 2400],
    cm: "about 15 cm",
    lead: 2,
    ready: true,
    sized: trio,
    lines: 3,
    family: "round",
    plate: { top: "18%", left: "40%", width: "20%", height: "24%", ink: "ink" },
  }),
  item({
    slug: "ice-peak",
    sku: "AWD-142",
    name: "Ice Peak",
    image: "/products/AWD-142-01.jpg",
    gallery: ["/products/AWD-142-01.jpg", "/products/AWD-142-02.jpg"],
    blurb: "A crystal peak with a fractured rim, on a black foot. Cold light, clean silhouette.",
    story: "Athletics and outdoor clubs understand this shape immediately. It is a summit.",
    ideal: "Athletics, climbing, outdoor tournaments",
    occasions: ["sports", "corporate"],
    subs: ["athletics", "tournament"],
    type: "crystal",
    material: "crystal",
    prices: [7600, 7000, 6400, 5800, 5200],
    cm: "about 16 cm",
    lead: 5,
    sized: trio,
    lines: 2,
    plate: { top: "36%", left: "40%", width: "20%", height: "20%", ink: "ink" },
  }),
  item({
    slug: "crescent",
    sku: "AWD-041",
    name: "Crescent",
    image: "/products/AWD-041.jpeg",
    gallery: ["/products/AWD-041.jpeg", "/products/AWD-041-01.jpeg"],
    blurb: "A gold crescent over a crystal circle, on a clear foot. Bright on camera.",
    story: "A useful second-tier beside a heavier gold trophy, so the family still matches.",
    ideal: "Sales awards, school colours, podiums",
    occasions: ["corporate", "school", "sports"],
    subs: ["sales", "prize", "tournament"],
    type: "trophy",
    material: "mixed",
    prices: [7400, 6800, 6200, 5600, 5000],
    cm: "about 16 cm",
    lead: 5,
    sized: trio,
    lines: 2,
    plate: { top: "50%", left: "40%", width: "18%", height: "16%", ink: "ink" },
  }),
  item({
    slug: "copper-range",
    sku: "AWD-144",
    name: "Copper Range",
    image: "/products/AWD-144.jpg",
    gallery: ["/products/AWD-144.jpg", "/products/AWD-144-01.jpg"],
    blurb: "Layered copper mountains with a white ridgeline. A Kenyan horizon, held upright.",
    story: "For people who crossed something: a range, a year, a hard season of work.",
    ideal: "End-of-year awards, tourism, personal milestones",
    occasions: ["corporate", "personal"],
    subs: ["retirement", "gala", "anniversary"],
    type: "desk",
    material: "mixed",
    prices: [9600, 8800, 8000, 7200, 6500],
    cm: "about 18 cm",
    lead: 6,
    kenyan: true,
    sized: trio,
    lines: 3,
    plate: { top: "48%", left: "38%", width: "24%", height: "16%", ink: "ink" },
  }),
  item({
    slug: "vee",
    sku: "AWD-164",
    name: "Vee",
    image: "/products/AWD-164-01.jpg",
    gallery: ["/products/AWD-164-01.jpg", "/products/AWD-164.jpg"],
    blurb: "An inverted crystal triangle in a wood and copper cradle. Sharp, and surprisingly warm.",
    story: "A modern desk award. The point is the idea. The base is what you can actually hold.",
    ideal: "Creative leadership, architecture, product teams",
    occasions: ["corporate"],
    subs: ["leadership", "gala"],
    type: "desk",
    material: "mixed",
    prices: [7000, 6400, 5800, 5200, 4700],
    cm: "about 16 cm",
    lead: 5,
    sized: trio,
    lines: 2,
    plate: { top: "28%", left: "40%", width: "20%", height: "22%", ink: "ink" },
  }),
  item({
    slug: "star-disc",
    sku: "AWD-013",
    name: "Star Disc",
    image: "/products/AWD-013.jpeg",
    gallery: ["/products/AWD-013.jpeg", "/products/AWD-013-01.jpeg"],
    blurb: "A crystal round with one gold star. The simplest way to say someone stood out.",
    story: "Works as a single gift or as a run of participation discs with different names.",
    ideal: "Employee of the month, participation, class stars",
    occasions: ["corporate", "school", "sports"],
    subs: ["employee-month", "prize", "tournament"],
    type: "crystal",
    material: "crystal",
    prices: [4200, 3800, 3400, 3000, 2600],
    cm: "about 15 cm",
    lead: 2,
    ready: true,
    sized: trio,
    lines: 2,
    family: "round",
    plate: { top: "40%", left: "39%", width: "22%", height: "18%", ink: "ink" },
  }),
  item({
    slug: "verde-ring",
    sku: "AWD-098V",
    name: "Verde Ring",
    image: "/products/AWD-098.jpg",
    gallery: ["/products/AWD-098.jpg", "/products/AWD-098-01.jpg", "/products/AWD-098-02.jpg"],
    blurb: "Green stone ring, crystal centre, stone base. The heaviest, quietest piece we sell.",
    story: "This is a chairperson’s award. It should feel slightly too nice to be ordinary, because the year was not.",
    ideal: "Chairperson, founder, lifetime contribution",
    occasions: ["corporate"],
    subs: ["leadership", "gala", "client", "long-service"],
    type: "desk",
    material: "marble",
    prices: [24600, 22600, 20700, 18800, 17000],
    cm: "about 22 cm",
    lead: 7,
    sized: trio,
    lines: 2,
    plate: { top: "38%", left: "40%", width: "20%", height: "18%", ink: "ink" },
  }),
  item({
    slug: "fan-light",
    sku: "AWD-008",
    name: "Fan Light",
    image: "/products/AWD-008.jpeg",
    blurb: "A fanned crystal pane with gold and crystal spheres on a black foot. Celebratory, still controlled.",
    story: "Graduation photos need an edge the light can catch. This one does that without a plastic figure.",
    ideal: "Graduation, opening nights, annual dinners",
    occasions: ["school", "corporate"],
    subs: ["graduation", "gala", "cocurricular"],
    type: "crystal",
    material: "crystal",
    prices: [5800, 5300, 4800, 4300, 3900],
    cm: "about 18 cm",
    lead: 5,
    sized: trio,
    lines: 3,
    plate: { top: "24%", left: "39%", width: "22%", height: "26%", ink: "ink" },
  }),
  item({
    slug: "inlay-block",
    sku: "AWD-004",
    name: "Inlay Block",
    image: "/products/AWD-004.jpeg",
    gallery: ["/products/AWD-004.jpeg", "/products/AWD-004-01.jpeg"],
    blurb: "A thick crystal block with a band of wood through the middle. Desk scale, boardroom manners.",
    story: "Engrave the upper crystal. The wood band is the pause between the name and the title.",
    ideal: "Client thank-yous, desk awards, anniversaries",
    occasions: ["corporate", "personal"],
    subs: ["client", "anniversary", "employee-month"],
    type: "desk",
    material: "mixed",
    prices: [6400, 5800, 5300, 4700, 4200],
    cm: "about 10 cm",
    lead: 5,
    sized: trio,
    lines: 2,
    plate: { top: "14%", left: "38%", width: "24%", height: "16%", ink: "ink" },
  }),
];

export const WORDING: Record<string, { label: string; lines: [string, string, string][] }> = {
  "employee-month": {
    label: "Employee of the month",
    lines: [
      ["", "Employee of the Month", "For work the rest of us felt"],
      ["", "You were the standard", "This month"],
    ],
  },
  "long-service": {
    label: "Long service",
    lines: [
      ["", "Ten years of service", "With thanks"],
      ["", "For the years you stayed", "And the standard you kept"],
    ],
  },
  retirement: {
    label: "Retirement",
    lines: [
      ["", "With gratitude", "For a life’s work"],
      ["", "Go well", "You will be missed precisely"],
    ],
  },
  sales: {
    label: "Sales",
    lines: [
      ["", "Top performer", "This year"],
      ["", "For the number", "And how you got it"],
    ],
  },
  leadership: {
    label: "Leadership",
    lines: [
      ["", "For leadership", "People trusted"],
      ["", "Chairperson’s Award", ""],
    ],
  },
  client: {
    label: "Client",
    lines: [
      ["", "With appreciation", "For the partnership"],
      ["", "Thank you", "For building this with us"],
    ],
  },
  gala: {
    label: "Gala",
    lines: [
      ["", "Award of the evening", ""],
      ["", "In recognition", ""],
    ],
  },
  prize: {
    label: "Prize-giving",
    lines: [
      ["", "Academic excellence", ""],
      ["", "First overall", ""],
    ],
  },
  graduation: {
    label: "Graduation",
    lines: [
      ["", "Congratulations", "On your graduation"],
      ["", "Class of this year", "With pride"],
    ],
  },
  football: {
    label: "Football",
    lines: [
      ["", "Champions", ""],
      ["", "Player of the tournament", ""],
    ],
  },
  tournament: {
    label: "Tournament",
    lines: [
      ["", "First place", ""],
      ["", "Participation", "Thank you for playing"],
    ],
  },
  church: {
    label: "Ministry",
    lines: [
      ["", "For faithful service", ""],
      ["", "With thanks", "From the congregation"],
    ],
  },
  mentor: {
    label: "Mentor",
    lines: [
      ["", "For the doors you opened", ""],
      ["", "To a great teacher", ""],
    ],
  },
  parent: {
    label: "Parent",
    lines: [
      ["", "For everything uncounted", ""],
      ["", "With love", ""],
    ],
  },
  anniversary: {
    label: "Anniversary",
    lines: [
      ["", "Happy anniversary", ""],
      ["", "For the years together", ""],
    ],
  },
};

export const PACKS: {
  id: string;
  title: string;
  blurb: string;
  items: { slug: string; qty: number; note: string }[];
}[] = [
  {
    id: "football-podium",
    title: "Football podium pack",
    blurb: "First, second, third, and twenty participation plaques. One proof style, many names.",
    items: [
      { slug: "rising-star", qty: 1, note: "1st" },
      { slug: "orbit", qty: 1, note: "2nd" },
      { slug: "star-disc", qty: 1, note: "3rd" },
      { slug: "star-plaque", qty: 20, note: "Participation" },
    ],
  },
  {
    id: "athletics-set",
    title: "Athletics set",
    blurb: "A laurel for the winner, ice peaks for the places, discs for the field.",
    items: [
      { slug: "laurel-circle", qty: 1, note: "Winner" },
      { slug: "ice-peak", qty: 2, note: "Places" },
      { slug: "star-disc", qty: 12, note: "Finalists" },
    ],
  },
  {
    id: "prize-giving",
    title: "School prize-giving",
    blurb: "Shields for the top of the hall, plaques for everyone else who should still stand up.",
    items: [
      { slug: "heritage-shield", qty: 8, note: "Subject prizes" },
      { slug: "star-plaque", qty: 30, note: "Class awards" },
      { slug: "clear-round", qty: 3, note: "Head of school" },
    ],
  },
  {
    id: "staff-year",
    title: "Staff awards night",
    blurb: "One statement piece for the year, and a run of monthly-style discs you can keep using.",
    items: [
      { slug: "ink-tower", qty: 1, note: "Employee of the year" },
      { slug: "rising-star", qty: 3, note: "Department awards" },
      { slug: "clear-round", qty: 12, note: "Monthly recognition" },
    ],
  },
];

export const ARTICLES: {
  slug: string;
  title: string;
  dek: string;
  minutes: number;
  body: string[];
}[] = [
  {
    slug: "choose-an-employee-award",
    title: "How to choose an employee recognition award",
    dek: "Start from the feeling you want in the room, then the quantity, then the object.",
    minutes: 4,
    body: [
      "The buyer is rarely the person who will hold the award. HR needs something a director will approve, the recipient needs to feel specifically seen, and the room needs to understand the moment from the back row. If you shop by material first, you will get a catalogue. If you shop by occasion, you get a decision.",
      "For a monthly award, choose something you can repeat without it feeling cheap by June. Clear Round and Star Disc are built for that. For employee of the year, step up in weight and stillness: Ink Tower, Verde Ring, or Rising Star. Do not mix five unrelated shapes on one table. A family of heights looks like a programme. A mix of leftovers looks like a rush.",
      "Write the line before you choose the size. A long citation needs a plaque. A name and four words need crystal. If you cannot say the achievement in one line, the award will not save the speech.",
      "Then check the date. A beautiful award that arrives on Monday for a Friday dinner is a failure. Stocked blanks can be engraved for the next working day in Nairobi after you approve the proof. Made-to-order crystal wants about five working days after that proof, plus delivery. Order the proof, not the wish.",
    ],
  },
  {
    slug: "words-to-engrave",
    title: "What to write on a trophy",
    dek: "Name, achievement, organisation. In that order. Then stop.",
    minutes: 3,
    body: [
      "Most engraving fails by trying to be a speech. The recipient already heard the speech. The award has to work in a photograph three years later, on a desk, without you there to explain it.",
      "A reliable pattern is three lines. Line one: the person’s name, spelled the way they sign it, including accents and the order of surnames. Line two: the award, short. “Employee of the Year”, “15 years”, “Champions”. Line three: who gave it, or the year. If you only have two lines of room, drop the slogan, never the name.",
      "Avoid “best employee ever” and avoid inside jokes that exclude the family who will see the piece at home. For long service, the number of years matters more than an adjective. For retirement, gratitude beats humour unless you know the person would want the joke cut into metal.",
      "Read every name out loud before you pay. Then read it again on the proof. We do not cut until you approve. If we miss what you approved, we remake it. If the proof was wrong and you approved it, the piece is yours.",
    ],
  },
  {
    slug: "long-service-by-year",
    title: "Long-service awards by year",
    dek: "Five, ten, fifteen, twenty, twenty-five. The years should be visible at a glance.",
    minutes: 4,
    body: [
      "A long-service programme feels fair when people can see the ladder. Five years should not receive the same object as twenty-five, and twenty-five should not receive a louder version of a novelty gift.",
      "A pattern that works in Kenyan companies: five years, a disc or a small plaque (Star Disc, Corner Plate). Ten years, a crystal with room for the number (Facet Column, Wave Frame). Fifteen and twenty, a heavier mixed piece (Ascent, Sail Plate, Court Shield). Twenty-five and retirement, something that can live on a sideboard (Ink Tower, Verde Ring, Ridge Line).",
      "Engrave the number. “10 years” is clearer than “a decade of excellence”. Add the date they joined if you have it and it fits. Keep gift cards and hampers separate. The award is the permanent thing. The hamper is gone by Sunday.",
      "If you run this every December, save the logo and the wording. Next year’s order should take minutes, not a new committee.",
    ],
  },
  {
    slug: "crystal-acrylic-wood",
    title: "Crystal, acrylic, or wood",
    dek: "Crystal for light, wood for warmth, acrylic when you need colour and a deadline.",
    minutes: 3,
    body: [
      "Crystal and optical glass take engraving cleanly and look correct under stage light. They are also the pieces people worry will arrive chipped. We pack them as if they will. If your event is upcountry, tell us. The extra day is cheaper than a crack.",
      "Wood reads as warmth. Shields, star blocks, and ridge pieces suit schools, churches, and farewells. They are kinder on a tight budget and they do not show fingerprints the way black acrylic does.",
      "Acrylic and metal-finish pieces (Current, Eclipse, Bronze Fold) are the modern desk awards. They suit brands that already use black, brass, or a strong colour. They are not “the cheap option”. Cheap is a muddy print on a cup. These are a material choice.",
      "If you cannot decide, order one of each family as a sample for the committee, on the condition you will still approve a proof for the real names. A sample with “Your Name” on it has started more arguments than it has ended. Use a real shortlist.",
    ],
  },
  {
    slug: "school-prize-giving",
    title: "Planning a school prize-giving on a budget",
    dek: "Spend on the top of the hall. Keep the rest consistent, spelled, and on time.",
    minutes: 4,
    body: [
      "Parents remember two things: whether their child was pronounced correctly, and whether the prize looked like the school meant it. They do not remember that you saved two hundred shillings on a shield.",
      "Put the money in the eight or ten subject prizes and the head of school awards. Heritage Shield and Clear Round carry that. For class positions and participation, Star Plaque is built for quantity. At fifty pieces it comes in under KSh 1,000 each, and it still looks like wood and metal, not a token.",
      "Collect names in a spreadsheet with one column for the name and one for the prize. Do it before the last week of term. The usual failure is a coach’s handwritten list, retyped badly, approved by nobody. Our bulk list does the opposite: you see every line before you pay, and you approve the proof.",
      "Nairobi schools can often work to a shorter clock if the blanks are in stock and the proof comes back the same day. Upcountry, add the courier. Do not promise Friday delivery on a Wednesday list. Promise the date we can actually hit.",
    ],
  },
  {
    slug: "how-far-ahead",
    title: "How far ahead should you order awards?",
    dek: "The date that matters is the proof, not the day you first thought about it.",
    minutes: 3,
    body: [
      "Work backwards from the ceremony. You want the box in the room the day before, not the morning of. In Nairobi, that means dispatch at least one working day prior. Upcountry, give the courier two to four days, longer if the piece is crystal and you want a buffer.",
      "Before dispatch, we need an approved proof. Stocked blanks: proof the same day if you order before 2pm, engraving on the next working day. Made-to-order crystal and stone: about five to seven working days after approval. Custom flag work and the heavier stone pieces sit at the long end.",
      "A sensible corporate calendar is three weeks before a dinner, four if names are still being argued. Schools should order at the start of the last month of term, not the last Friday. Tournaments: order when the draw is out, and keep a small blank buffer for a final you did not predict.",
      "If the date is already tight, say so on WhatsApp before you pay. We would rather change the piece than miss the photograph.",
    ],
  },
];

export function getProduct(slug: string) {
  return PRODUCTS.find((p) => p.slug === slug);
}

export function occasionById(id: string) {
  return OCCASIONS.find((o) => o.id === id);
}

export function subLabel(id: string) {
  for (const o of OCCASIONS) {
    const sub = o.subs.find((s) => s.id === id);
    if (sub) return sub.label;
  }
  return id;
}

export function unitPrice(product: Product, qty: number, sizeId?: string) {
  const factor = product.sized
    ? (SIZES.find((s) => s.id === (sizeId || "classic"))?.factor ?? 1)
    : 1;
  let price = product.prices[0];
  for (let i = 0; i < QTY_BREAKS.length; i += 1) {
    if (qty >= QTY_BREAKS[i]) price = product.prices[i];
  }
  return Math.round((price * factor) / 10) * 10;
}

export function lineTotal(
  product: Product,
  qty: number,
  sizeId: string | undefined,
  addons: AddonId[],
) {
  const unit = unitPrice(product, qty, sizeId);
  const extra = addons.reduce((sum, id) => sum + (ADDONS.find((a) => a.id === id)?.price ?? 0), 0);
  return (unit + extra) * qty;
}

export type ShopQuery = {
  q?: string;
  occasion?: string;
  sub?: string;
  type?: string;
  material?: string;
  budget?: string;
  qty?: string;
  ready?: string;
  kenyan?: string;
  bulk?: string;
  sort?: string;
};

function matchesToken(product: Product, token: string) {
  const hay = [
    product.name,
    product.blurb,
    product.story,
    product.ideal,
    product.material,
    product.type,
    product.sku,
    ...product.subs,
    ...product.occasions,
  ]
    .join(" ")
    .toLowerCase();
  if (hay.includes(token)) return true;
  const syn: Record<string, boolean> = {
    employee: product.subs.includes("employee-month"),
    staff: product.occasions.includes("corporate"),
    trophy: product.type === "trophy" || product.type === "crystal",
    trophies: product.type === "trophy",
    medal: product.type === "plaque" || product.subs.includes("tournament"),
    medals: product.type === "plaque",
    kenya: Boolean(product.kenyan),
    kenyan: Boolean(product.kenyan),
    nairobi: true,
    school: product.occasions.includes("school"),
    football: product.subs.includes("football"),
    soccer: product.subs.includes("football"),
    retirement: product.subs.includes("retirement"),
    farewell: product.subs.includes("retirement"),
    crystal: product.material === "crystal" || product.type === "crystal",
    plaque: product.type === "plaque",
    service: product.subs.includes("long-service"),
    bulk: true,
    gift: product.occasions.includes("personal"),
  };
  return syn[token] ?? false;
}

export function filterProducts(query: ShopQuery) {
  const band = QTY_BANDS.find((b) => b.id === query.qty);
  const qty = band?.qty ?? 1;
  return PRODUCTS.filter((product) => {
    if (query.occasion && !product.occasions.includes(query.occasion as OccasionId)) return false;
    if (query.sub && !product.subs.includes(query.sub)) return false;
    if (query.type && product.type !== query.type) return false;
    if (query.material && product.material !== query.material) return false;
    if (query.ready === "1" && !product.ready) return false;
    if (query.kenyan === "1" && !product.kenyan) return false;
    if (query.bulk === "1" && product.prices[3] > product.prices[0] * 0.85) return false;
    if (query.budget) {
      const budget = BUDGETS.find((b) => b.id === query.budget);
      const price = unitPrice(product, qty);
      if (budget && (price < budget.min || price >= budget.max)) return false;
    }
    if (query.q) {
      const tokens = query.q.toLowerCase().split(/\s+/).filter(Boolean);
      if (!tokens.every((token) => matchesToken(product, token))) return false;
    }
    return true;
  });
}

export function sortProducts(list: Product[], sort?: string) {
  const copy = [...list];
  if (sort === "price-asc") copy.sort((a, b) => a.prices[0] - b.prices[0]);
  else if (sort === "price-desc") copy.sort((a, b) => b.prices[0] - a.prices[0]);
  else if (sort === "fast") copy.sort((a, b) => a.lead - b.lead || a.prices[0] - b.prices[0]);
  else copy.sort((a, b) => Number(Boolean(b.best)) - Number(Boolean(a.best)));
  return copy;
}

export function relatedProducts(product: Product) {
  const scored = PRODUCTS.filter((other) => other.slug !== product.slug).map((other) => {
    let score = 0;
    if (product.family && other.family === product.family) score += 5;
    if (other.type === product.type) score += 2;
    if (other.occasions.some((id) => product.occasions.includes(id))) score += 1;
    return { other, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 4).map((row) => row.other);
}

export function materialLabel(id: string) {
  return MATERIALS.find((m) => m.id === id)?.label ?? id;
}

export function typeLabel(id: string) {
  return TYPES.find((t) => t.id === id)?.label ?? id;
}
