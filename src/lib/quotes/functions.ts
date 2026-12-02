import { createServerFn } from "@tanstack/react-start";
import { quoteRequestSchema } from "./input";

export const submitQuoteRequest = createServerFn({ method: "POST" })
  .validator(quoteRequestSchema)
  .handler(async ({ data }) => {
    const { createQuoteRequest } = await import("./service.server");
    return createQuoteRequest(data);
  });
