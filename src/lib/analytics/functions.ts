import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import { analyticsRangeSchema } from "./input";

export const getAdminAnalytics = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .validator(analyticsRangeSchema)
  .handler(async ({ data, context }) => {
    const { getSessionUser } = await import("@/lib/auth/verify.server");
    const user = await getSessionUser(context.bearerToken);
    if (!user?.email) {
      throw new Error("Sign in with an authorized admin account to view analytics.");
    }
    const { getAdminAnalytics: queryAnalytics } = await import("./queries.server");
    return queryAnalytics(data, user.email);
  });
