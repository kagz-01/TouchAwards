import { createServerFn } from "@tanstack/react-start";
import {
  checkoutInputSchema,
  customerOrderLookupSchema,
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
