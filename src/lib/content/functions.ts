import { createServerFn } from "@tanstack/react-start";
import { adminMiddleware } from "@/lib/auth/middleware";
import { saveSiteContentSchema } from "./input";

export const getPublicSiteContent = createServerFn({ method: "GET" }).handler(async () => {
  const { getPublishedSiteContent } = await import("./service.server");
  return getPublishedSiteContent();
});

export const getAdminSiteContent = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(async ({ context }) => {
    const { getAdminSiteContent: loadContent } = await import("./service.server");
    return loadContent(context.adminActor);
  });

export const saveAdminSiteContent = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(saveSiteContentSchema)
  .handler(async ({ data, context }) => {
    const { saveAdminSiteContent: saveContent } = await import("./service.server");
    return saveContent(data, context.adminActor);
  });
