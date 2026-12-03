import { createServerFn } from "@tanstack/react-start";
import { adminMiddleware } from "@/lib/auth/middleware";
import {
  adminCatalogOccasionSchema,
  adminCatalogPackSchema,
  adminCatalogProductSchema,
} from "./input";

export const getPublicCatalog = createServerFn({ method: "GET" }).handler(async () => {
  const { getPublicCatalogData } = await import("./service.server");
  return getPublicCatalogData();
});

export const listAdminCatalog = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(async ({ context }) => {
    const { getAdminCatalog } = await import("./service.server");
    return getAdminCatalog(context.adminActor);
  });

export const saveAdminCatalogProduct = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(adminCatalogProductSchema)
  .handler(async ({ data, context }) => {
    const { saveAdminCatalogProduct: saveProduct } = await import("./service.server");
    return saveProduct(data, context.adminActor);
  });

export const listAdminCatalogPacks = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(async ({ context }) => {
    const { getAdminCatalogPacks } = await import("./service.server");
    return getAdminCatalogPacks(context.adminActor);
  });

export const saveAdminCatalogPack = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(adminCatalogPackSchema)
  .handler(async ({ data, context }) => {
    const { saveAdminCatalogPack: savePack } = await import("./service.server");
    return savePack(data, context.adminActor);
  });

export const listAdminCatalogOccasions = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(async ({ context }) => {
    const { getAdminCatalogOccasions } = await import("./service.server");
    return getAdminCatalogOccasions(context.adminActor);
  });

export const saveAdminCatalogOccasion = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(adminCatalogOccasionSchema)
  .handler(async ({ data, context }) => {
    const { saveAdminCatalogOccasion: saveOccasion } = await import("./service.server");
    return saveOccasion(data, context.adminActor);
  });
