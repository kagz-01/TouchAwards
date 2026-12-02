import { createServerFn } from "@tanstack/react-start";
import { deliverySlotsQuerySchema } from "./input";

export const getCheckoutDeliverySlots = createServerFn({ method: "GET" })
  .validator(deliverySlotsQuerySchema)
  .handler(async ({ data }) => {
    const { getCheckoutDeliverySlots: getSlots } = await import("./service.server");
    return getSlots(data);
  });
