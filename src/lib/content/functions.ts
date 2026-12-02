import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import { saveSiteContentSchema } from "./input";

export const getPublicSiteContent = createServerFn({ method: "GET" }).handler(async () => {
  const { getPublishedSiteContent } = await import("./service.server");
  return getPublishedSiteContent();
});

async function getAdminEmail(bearerToken?: string) {
  const { getSessionUser } = await import("@/lib/auth/verify.server");
  const user = await getSessionUser(bearerToken);
  if (!user?.email) {
    throw new Error("Sign in with an authorized admin account to continue.");
  }
  return user.email;
}

export const getAdminSiteContent = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const email = await getAdminEmail(context.bearerToken);
    const { getAdminSiteContent: loadContent } = await import("./service.server");
    return loadContent(email);
  });

export const saveAdminSiteContent = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(saveSiteContentSchema)
  .handler(async ({ data, context }) => {
    const email = await getAdminEmail(context.bearerToken);
    const { saveAdminSiteContent: saveContent } = await import("./service.server");
    return saveContent(data, email);
  });
