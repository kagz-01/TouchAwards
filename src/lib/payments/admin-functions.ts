import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import { adminOrderLookupSchema, adminStatusSchema } from "./input";

async function getAdminEmail(bearerToken?: string) {
  const { getSessionUser } = await import("@/lib/auth/verify.server");
  const user = await getSessionUser(bearerToken);
  if (!user?.email) {
    const { PaymentError } = await import("./service.server");
    throw new PaymentError("Sign in with an authorized admin account to continue.", 403);
  }
  return user.email;
}

export const listAdminPayments = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const email = await getAdminEmail(context.bearerToken);
    const { getAdminPayments } = await import("./service.server");
    return getAdminPayments(email);
  });

export const setAdminOrderStatus = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(adminStatusSchema)
  .handler(async ({ data, context }) => {
    const email = await getAdminEmail(context.bearerToken);
    const { updateAdminOrderStatus } = await import("./service.server");
    return updateAdminOrderStatus(data, email);
  });

export const resendAdminPaymentNotice = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(adminOrderLookupSchema)
  .handler(async ({ data, context }) => {
    const email = await getAdminEmail(context.bearerToken);
    const { retryAdminPaymentNotifications } = await import("./service.server");
    return retryAdminPaymentNotifications(data, email);
  });
