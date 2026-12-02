import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import {
  adminCatalogOccasionSchema,
  adminCatalogPackSchema,
  adminCatalogProductSchema,
} from "./input";

async function getAdminEmail(bearerToken?: string) {
  const { getSessionUser } = await import("@/lib/auth/verify.server");
  const user = await getSessionUser(bearerToken);
  if (!user?.email) {
    throw new Error("Sign in with an authorized admin account to continue.");
  }
  return user.email;
}

export const getPublicCatalog = createServerFn({ method: "GET" }).handler(async () => {
  const { getPublicCatalogData } = await import("./service.server");
  return getPublicCatalogData();
});

export const listAdminCatalog = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const email = await getAdminEmail(context.bearerToken);
    const { getAdminCatalog } = await import("./service.server");
    return getAdminCatalog(email);
  });

export const saveAdminCatalogProduct = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(adminCatalogProductSchema)
  .handler(async ({ data, context }) => {
    const email = await getAdminEmail(context.bearerToken);
    const { saveAdminCatalogProduct: saveProduct } = await import("./service.server");
    return saveProduct(data, email);
  });

export const listAdminCatalogPacks = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const email = await getAdminEmail(context.bearerToken);
    const { getAdminCatalogPacks } = await import("./service.server");
    return getAdminCatalogPacks(email);
  });

export const saveAdminCatalogPack = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(adminCatalogPackSchema)
  .handler(async ({ data, context }) => {
    const email = await getAdminEmail(context.bearerToken);
    const { saveAdminCatalogPack: savePack } = await import("./service.server");
    return savePack(data, email);
  });

export const listAdminCatalogOccasions = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const email = await getAdminEmail(context.bearerToken);
    const { getAdminCatalogOccasions } = await import("./service.server");
    return getAdminCatalogOccasions(email);
  });

export const saveAdminCatalogOccasion = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(adminCatalogOccasionSchema)
  .handler(async ({ data, context }) => {
    const email = await getAdminEmail(context.bearerToken);
    const { saveAdminCatalogOccasion: saveOccasion } = await import("./service.server");
    return saveOccasion(data, email);
  });
