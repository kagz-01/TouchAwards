import type { MaterialId, Product } from "@/lib/catalog";

export type BrandingMethodId =
  | "laser-etch"
  | "sandblast"
  | "co2-laser"
  | "laser-mark"
  | "uv-print";

type LogoTreatment = "frosted" | "burned" | "marked" | "color";

export type BrandingMethod = {
  id: BrandingMethodId;
  label: string;
  detail: string;
  treatment: LogoTreatment;
};

export type BrandingProfile = {
  surfaceLabel: string;
  surfaceNote: string;
  methods: BrandingMethod[];
};

const METHODS: Record<BrandingMethodId, BrandingMethod> = {
  "laser-etch": {
    id: "laser-etch",
    label: "Surface laser etch",
    detail: "A pale, frosted single-colour mark. Fine detail may need simplifying.",
    treatment: "frosted",
  },
  sandblast: {
    id: "sandblast",
    label: "Sandblasted frost",
    detail: "A frosted surface mark; it needs a flat, accessible face and a mask.",
    treatment: "frosted",
  },
  "co2-laser": {
    id: "co2-laser",
    label: "CO₂ laser engrave",
    detail: "A tonal mark; the result varies with the material, grain, and finish.",
    treatment: "burned",
  },
  "laser-mark": {
    id: "laser-mark",
    label: "Laser mark on plate",
    detail: "A monochrome mark; contrast depends on the plate alloy and coating.",
    treatment: "marked",
  },
  "uv-print": {
    id: "uv-print",
    label: "UV colour print",
    detail: "Keeps the logo colours on a compatible, flat face. Clear stock may need white ink beneath it.",
    treatment: "color",
  },
};

type SurfaceId = Exclude<MaterialId, "mixed">;

const SURFACES: Record<MaterialId, BrandingProfile> = {
  crystal: {
    surfaceLabel: "Crystal face",
    surfaceNote:
      "Surface etching or sandblasting makes a frosted monochrome mark; UV print is the colour option.",
    methods: [METHODS["laser-etch"], METHODS.sandblast, METHODS["uv-print"]],
  },
  glass: {
    surfaceLabel: "Glass face",
    surfaceNote:
      "Surface etching or sandblasting makes a frosted monochrome mark; UV print is the colour option.",
    methods: [METHODS["laser-etch"], METHODS.sandblast, METHODS["uv-print"]],
  },
  acrylic: {
    surfaceLabel: "Acrylic face",
    surfaceNote:
      "CO₂ laser engraving makes a tonal mark; UV print keeps the logo colours on a smooth face.",
    methods: [METHODS["co2-laser"], METHODS["uv-print"]],
  },
  wood: {
    surfaceLabel: "Wood face",
    surfaceNote:
      "Laser contrast changes with the species, grain, and finish. UV print needs a smooth, prepared face.",
    methods: [METHODS["co2-laser"], METHODS["uv-print"]],
  },
  metal: {
    surfaceLabel: "Metal plate",
    surfaceNote:
      "Laser-mark contrast depends on the exact alloy and coating; UV print is the colour option.",
    methods: [METHODS["laser-mark"], METHODS["uv-print"]],
  },
  marble: {
    surfaceLabel: "Natural stone",
    surfaceNote:
      "Stone varies too much to recommend a direct mark without testing. Confirm a suitable face or plate with the team.",
    methods: [],
  },
  mixed: {
    surfaceLabel: "Mixed-material face",
    surfaceNote:
      "This award has more than one material. Confirm the exact face and compatible method with the team before ordering.",
    methods: [],
  },
};

const PRODUCT_SURFACES: Record<
  string,
  { surface: SurfaceId; label: string; note: string }
> = {
  "m568-orbital-crystal-award": {
    surface: "crystal",
    label: "Clear crystal ring",
    note: "The preview targets the clear ring, not its base.",
  },
  "cr007-sovereign-crystal-award": {
    surface: "metal",
    label: "Visible metal faceplate",
    note: "The preview targets the faceplate; its coating determines the laser-mark contrast.",
  },
  "cr023-sovereign-crystal-award": {
    surface: "crystal",
    label: "Clear crystal column",
    note: "The preview targets the clear centre section, not the dark end pieces.",
  },
  "kny-4-pinnacle-crystal-award": {
    surface: "crystal",
    label: "Round crystal face",
    note: "The preview targets the clear face, not the base.",
  },
  "africrest-crystal-award": {
    surface: "crystal",
    label: "Crystal map face",
    note: "The preview targets the clear face; small details may need simplifying.",
  },
  "kny-14-valor-crystal-award": {
    surface: "metal",
    label: "Gold-tone faceplate",
    note: "The preview targets the plate, not the wood shield.",
  },
  "kny-20-excellence-crystal-award": {
    surface: "crystal",
    label: "Clear crystal face",
    note: "The preview targets the clear face, not the base.",
  },
  "verde-ring": {
    surface: "crystal",
    label: "Crystal centre",
    note: "The preview targets the clear centre; direct marking on the stone is not assumed.",
  },
};

export function getBrandingProfile(product: Product): BrandingProfile {
  const explicitSurface = PRODUCT_SURFACES[product.slug];
  if (explicitSurface) {
    const surfaceProfile = SURFACES[explicitSurface.surface];
    return {
      ...surfaceProfile,
      surfaceLabel: explicitSurface.label,
      surfaceNote: explicitSurface.note,
    };
  }
  return SURFACES[product.material];
}

export function getBrandingMethod(
  product: Product,
  selectedId?: BrandingMethodId,
): BrandingMethod | undefined {
  const methods = getBrandingProfile(product).methods;
  return methods.find((method) => method.id === selectedId) ?? methods[0];
}

export function getDefaultBrandingMethod(
  product: Product,
): BrandingMethodId | undefined {
  return getBrandingProfile(product).methods[0]?.id;
}
