import { defineEventHandler, getHeader, readRawBody } from "h3";

export default defineEventHandler(async (event) => {
  const body = await readRawBody(event, "utf8");
  if (body === undefined) {
    return new Response("Request body is required.", { status: 400 });
  }
  const signature = getHeader(event, "x-paystack-signature");
  const request = new Request("https://touchawards.invalid/api/paystack/webhook", {
    method: "POST",
    headers: signature ? { "x-paystack-signature": signature } : undefined,
    body,
  });
  const { receivePaystackWebhook } = await import("@/lib/payments/service.server");
  return receivePaystackWebhook(request);
});
