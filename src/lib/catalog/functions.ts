import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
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

const catalogMediaUploadSchema = z.object({
  dataUrl: z.string().min(32).max(7_200_000),
  fileName: z.string().max(120).optional(),
  folder: z.string().max(48).optional(),
});

export const uploadAdminCatalogImage = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(catalogMediaUploadSchema)
  .handler(async ({ data, context }) => {
    const { uploadAdminCatalogMedia } = await import("./upload.server");
    return uploadAdminCatalogMedia(data, context.adminActor);
  });

export const bulkSetAdminCatalogPublish = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(
    z.object({
      slugs: z.array(z.string().min(1).max(80)).min(1).max(100),
      isPublished: z.boolean(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { bulkSetCatalogPublish } = await import("./service.server");
    return bulkSetCatalogPublish(data, context.adminActor);
  });

export const deleteAdminCatalogProduct = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(z.object({ slug: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const { deleteUnusedCatalogProduct } = await import("./service.server");
    return deleteUnusedCatalogProduct(data.slug, context.adminActor);
  });

export const importAdminCatalogCsv = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(z.object({ csv: z.string().min(5).max(500_000) }))
  .handler(async ({ data, context }) => {
    const { importCatalogFromCsv } = await import("./service.server");
    return importCatalogFromCsv(data.csv, context.adminActor);
  });

export const removeAdminCatalogPack = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(z.object({ id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const { deleteAdminCatalogPack } = await import("./service.server");
    return deleteAdminCatalogPack(data.id, context.adminActor);
  });
