import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  checkoutInputSchema,
  customerOrderLookupSchema,
  customerResolveActionSchema,
  paymentReferenceSchema,
  proofDecisionSchema,
} from "./input";

export const startCheckout = createServerFn({ method: "POST" })
  .validator(checkoutInputSchema)
  .handler(async ({ data }) => {
    const { startPaystackCheckout } = await import("./service.server");
    return startPaystackCheckout(data);
  });

export const confirmPayment = createServerFn({ method: "POST" })
  .validator(paymentReferenceSchema)
  .handler(async ({ data }) => {
    const { confirmPaystackPayment } = await import("./service.server");
    return confirmPaystackPayment(data);
  });

export const getCustomerOrder = createServerFn({ method: "POST" })
  .validator(customerOrderLookupSchema)
  .handler(async ({ data }) => {
    const { getCustomerPaymentOrder } = await import("./service.server");
    return getCustomerPaymentOrder(data);
  });

export const saveProofDecision = createServerFn({ method: "POST" })
  .validator(proofDecisionSchema)
  .handler(async ({ data }) => {
    const { recordCustomerProofDecision } = await import("./service.server");
    return recordCustomerProofDecision(data);
  });

export const getConciergeResolution = createServerFn({ method: "GET" })
  .validator(z.object({ orderId: z.string().uuid(), token: z.string().min(8).max(120) }))
  .handler(async ({ data }) => {
    const { getCustomerConciergeResolution } = await import("./service.server");
    return getCustomerConciergeResolution(data.orderId, data.token);
  });

export const submitConciergeResolution = createServerFn({ method: "POST" })
  .validator(customerResolveActionSchema)
  .handler(async ({ data }) => {
    const { applyCustomerConciergeResolution } = await import("./service.server");
    return applyCustomerConciergeResolution(data);
  });
