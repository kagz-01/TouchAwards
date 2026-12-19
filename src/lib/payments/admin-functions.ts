import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { adminMiddleware } from "@/lib/auth/middleware";
import {
  deliveryAssignmentSchema,
  deliveryRiderSchema,
  deliverySlotSchema,
} from "@/lib/delivery/input";
import { quoteMetaSchema, quoteOfferSchema, quoteStatusSchema } from "@/lib/quotes/input";
import {
  adminConciergeOfferSchema,
  adminCustomerNoteSchema,
  adminOrderListSchema,
  adminOrderLookupSchema,
  adminPreDispatchPhotoSchema,
  adminReconcileSchema,
  adminReversalSchema,
  adminStatusSchema,
} from "./input";

export const listAdminPayments = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .validator(adminOrderListSchema)
  .handler(async ({ data, context }) => {
    const { getAdminPayments } = await import("./service.server");
    return getAdminPayments(context.adminActor, data);
  });

export const getAdminOrderOverview = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(async ({ context }) => {
    const { getAdminOrderOverview: loadOverview } = await import("./service.server");
    return loadOverview(context.adminActor);
  });

export const listAdminCustomers = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(async ({ context }) => {
    const { getAdminCustomers } = await import("./service.server");
    return getAdminCustomers(context.adminActor);
  });

export const listAdminDeliveryWorkspace = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(async ({ context }) => {
    const { getAdminDeliveryWorkspace } = await import("@/lib/delivery/service.server");
    return getAdminDeliveryWorkspace(context.adminActor);
  });

export const saveAdminDeliveryRider = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(deliveryRiderSchema)
  .handler(async ({ data, context }) => {
    const { saveAdminDeliveryRider: saveRider } = await import("@/lib/delivery/service.server");
    return saveRider(data, context.adminActor);
  });

export const saveAdminDeliverySlot = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(deliverySlotSchema)
  .handler(async ({ data, context }) => {
    const { saveAdminDeliverySlot: saveSlot } = await import("@/lib/delivery/service.server");
    return saveSlot(data, context.adminActor);
  });

export const assignAdminDeliveryOrder = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(deliveryAssignmentSchema)
  .handler(async ({ data, context }) => {
    const { assignAdminDeliveryOrder: assignOrder } = await import("@/lib/delivery/service.server");
    return assignOrder(data, context.adminActor);
  });

export const listAdminQuoteRequests = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(async ({ context }) => {
    const { getAdminQuoteRequests } = await import("@/lib/quotes/service.server");
    return getAdminQuoteRequests(context.adminActor);
  });

export const setAdminQuoteStatus = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(quoteStatusSchema)
  .handler(async ({ data, context }) => {
    const { updateAdminQuoteStatus } = await import("@/lib/quotes/service.server");
    return updateAdminQuoteStatus(data, context.adminActor);
  });

export const saveAdminQuoteOffer = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(quoteOfferSchema)
  .handler(async ({ data, context }) => {
    const { saveAdminQuoteOffer: saveOffer } = await import("@/lib/quotes/service.server");
    return saveOffer(data, context.adminActor);
  });

export const setAdminOrderStatus = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(adminStatusSchema)
  .handler(async ({ data, context }) => {
    const { updateAdminOrderStatus } = await import("./service.server");
    return updateAdminOrderStatus(data, context.adminActor);
  });

export const resendAdminPaymentNotice = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(adminOrderLookupSchema)
  .handler(async ({ data, context }) => {
    const { retryAdminPaymentNotifications } = await import("./service.server");
    return retryAdminPaymentNotifications(data, context.adminActor);
  });

export const verifyAdminOrderPayment = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(adminOrderLookupSchema)
  .handler(async ({ data, context }) => {
    const { verifyAdminPaystackPayment } = await import("./service.server");
    return verifyAdminPaystackPayment(data, context.adminActor);
  });

export const getAdminPaystackSummary = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(async ({ context }) => {
    const { getAdminPaystackSettlements } = await import("./service.server");
    return getAdminPaystackSettlements(context.adminActor);
  });

export const reverseAdminOrder = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(adminReversalSchema)
  .handler(async ({ data, context }) => {
    const { reverseAdminOrderStatus } = await import("./service.server");
    return reverseAdminOrderStatus(data, context.adminActor);
  });

export const attachAdminPreDispatchPhoto = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(adminPreDispatchPhotoSchema)
  .handler(async ({ data, context }) => {
    const { setAdminPreDispatchPhoto } = await import("./service.server");
    return setAdminPreDispatchPhoto(data, context.adminActor);
  });

export const removeAdminUnpaidOrder = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(adminOrderLookupSchema)
  .handler(async ({ data, context }) => {
    const { deleteUnpaidAdminOrder } = await import("./service.server");
    return deleteUnpaidAdminOrder(data.orderId, context.adminActor);
  });

export const updateAdminCustomerCrm = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(adminCustomerNoteSchema)
  .handler(async ({ data, context }) => {
    const { saveAdminCustomerNote } = await import("./service.server");
    return saveAdminCustomerNote(data, context.adminActor);
  });

export const removeAdminDeliveryRider = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(z.object({ id: z.string().min(1).max(120) }))
  .handler(async ({ data, context }) => {
    const { deleteAdminDeliveryRider } = await import("@/lib/delivery/service.server");
    return deleteAdminDeliveryRider(data.id, context.adminActor);
  });

export const removeAdminDeliverySlot = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(z.object({ id: z.string().min(1).max(120) }))
  .handler(async ({ data, context }) => {
    const { deleteAdminDeliverySlot } = await import("@/lib/delivery/service.server");
    return deleteAdminDeliverySlot(data.id, context.adminActor);
  });

export const saveAdminQuoteMeta = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(quoteMetaSchema)
  .handler(async ({ data, context }) => {
    const { updateAdminQuoteMeta } = await import("@/lib/quotes/service.server");
    return updateAdminQuoteMeta(data, context.adminActor);
  });

export const quickSearchAdminDesk = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .validator(z.object({ query: z.string().max(120) }))
  .handler(async ({ data, context }) => {
    const { searchAdminDesk } = await import("./service.server");
    return searchAdminDesk(data.query, context.adminActor);
  });

export const reconcileAdminOrder = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(adminReconcileSchema)
  .handler(async ({ data, context }) => {
    const { reconcileAdminOrderStatus } = await import("./service.server");
    return reconcileAdminOrderStatus(data, context.adminActor);
  });

export const cleanupUnpaidOrders = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .handler(async ({ context }) => {
    const { cleanupUnpaidAdminOrders } = await import("./service.server");
    return cleanupUnpaidAdminOrders(context.adminActor);
  });

export const saveAdminConciergeOffer = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .validator(adminConciergeOfferSchema)
  .handler(async ({ data, context }) => {
    const { saveAdminConciergeResolution } = await import("./service.server");
    return saveAdminConciergeResolution(data, context.adminActor);
  });
