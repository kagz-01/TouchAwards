import { createContext, useContext, type ReactNode } from "react";
import {
  MATERIALS,
  OCCASIONS,
  PACKS,
  PRODUCTS,
  TYPES,
  type AwardPack,
  type OccasionCategory,
  type Product,
} from "@/lib/catalog";

export type StoreCatalog = {
  products: Product[];
  occasions: OccasionCategory[];
  packs: AwardPack[];
  types: typeof TYPES;
  materials: typeof MATERIALS;
  source: "database" | "bundled";
};

const bundledCatalog: StoreCatalog = {
  products: PRODUCTS,
  occasions: OCCASIONS,
  packs: PACKS,
  types: TYPES,
  materials: MATERIALS,
  source: "bundled",
};

const CatalogContext = createContext<StoreCatalog>(bundledCatalog);

export function CatalogProvider({
  catalog,
  children,
}: {
  catalog: StoreCatalog;
  children: ReactNode;
}) {
  return <CatalogContext.Provider value={catalog}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  return useContext(CatalogContext);
}
