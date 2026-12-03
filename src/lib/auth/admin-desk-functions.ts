import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { optionalBearerMiddleware } from "./middleware";

const deskUnlockSchema = z.object({
  password: z.string().min(1, "Enter the TouchAwards Desk password.").max(200),
});

export const getAdminDeskSession = createServerFn({ method: "GET" })
  .middleware([optionalBearerMiddleware])
  .handler(async ({ context }) => {
    const { getDeskSessionSummary } = await import("./admin-desk.server");
    return getDeskSessionSummary(context.bearerToken);
  });

export const unlockAdminDesk = createServerFn({ method: "POST" })
  .validator(deskUnlockSchema)
  .handler(async ({ data }) => {
    const { assertSameSiteRequest } = await import("./isolation.server");
    const { signInWithDeskPassword } = await import("./admin-desk.server");
    assertSameSiteRequest();
    return signInWithDeskPassword(data.password);
  });

export const lockAdminDesk = createServerFn({ method: "POST" }).handler(async () => {
  const { assertSameSiteRequest } = await import("./isolation.server");
  const { signOutDeskAdmin } = await import("./admin-desk.server");
  assertSameSiteRequest();
  return signOutDeskAdmin();
});
