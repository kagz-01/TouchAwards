import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import { quoteStatusSchema } from "@/lib/quotes/input";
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

export const getAdminOrderOverview = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const email = await getAdminEmail(context.bearerToken);
    const { getAdminOrderOverview: loadOverview } = await import("./service.server");
    return loadOverview(email);
  });

export const listAdminCustomers = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const email = await getAdminEmail(context.bearerToken);
    const { getAdminCustomers } = await import("./service.server");
    return getAdminCustomers(email);
  });

export const listAdminDeliveryOrders = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const email = await getAdminEmail(context.bearerToken);
    const { getAdminDeliveryOrders } = await import("./service.server");
    return getAdminDeliveryOrders(email);
  });

export const listAdminQuoteRequests = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const email = await getAdminEmail(context.bearerToken);
    const { getAdminQuoteRequests } = await import("@/lib/quotes/service.server");
    return getAdminQuoteRequests(email);
  });

export const setAdminQuoteStatus = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(quoteStatusSchema)
  .handler(async ({ data, context }) => {
    const email = await getAdminEmail(context.bearerToken);
    const { updateAdminQuoteStatus } = await import("@/lib/quotes/service.server");
    return updateAdminQuoteStatus(data, email);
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
