import { createServerFn } from "@tanstack/react-start";
import { adminMiddleware } from "@/lib/auth/middleware";
import { analyticsRangeSchema } from "./input";

export const getAdminAnalytics = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .validator(analyticsRangeSchema)
  .handler(async ({ data, context }) => {
    const { getAdminAnalytics: queryAnalytics } = await import("./queries.server");
    return queryAnalytics(data, context.adminActor);
  });
