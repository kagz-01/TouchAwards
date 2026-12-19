import type { CartLine, OrderContact, OrderStatus } from "@/lib/store";

type PaymentStatus = "initializing" | "pending" | "success" | "failed";

export type AdminQueuePayment = {
  id: string;
  payment_reference: string;
  contact: OrderContact;
  lines: CartLine[];
  payment_status: PaymentStatus;
  fulfillment_status: OrderStatus | "awaiting_payment" | "cancelled" | "refunded";
};

export type QueueFilter =
  | "all"
  | "paid_active"
  | "payment_attention"
  | "failed"
  | "cancelled"
  | "refunded"
  | "manual_refund"
  | Exclude<OrderStatus, "received">;

export const queueFilters: { id: QueueFilter; label: string }[] = [
  { id: "all", label: "All orders" },
  { id: "paid_active", label: "Paid & active" },
  { id: "payment_attention", label: "Payment follow-up" },
  { id: "failed", label: "Failed payment" },
  { id: "manual_refund", label: "Manual refund needed" },
  { id: "proof", label: "Proof review" },
  { id: "change", label: "Changes requested" },
  { id: "approved", label: "Approved" },
  { id: "production", label: "In production" },
  { id: "check", label: "Quality check" },
  { id: "out", label: "Out for delivery" },
  { id: "delivered", label: "Delivered" },
  { id: "cancelled", label: "Cancelled" },
  { id: "refunded", label: "Refunded" },
];

export function matchesFilter(payment: AdminQueuePayment, filter: QueueFilter) {
  if (filter === "all") return true;
  if (filter === "paid_active") {
    return (
      payment.payment_status === "success" &&
      payment.fulfillment_status !== "delivered" &&
      payment.fulfillment_status !== "cancelled" &&
      payment.fulfillment_status !== "refunded"
    );
  }
  if (filter === "payment_attention") return payment.payment_status !== "success";
  if (filter === "failed") return payment.payment_status === "failed";
  if (filter === "manual_refund") {
    return (
      (payment as AdminQueuePayment & { refund_status?: string }).refund_status === "manual_required"
    );
  }
  return payment.fulfillment_status === filter;
}

export function matchesSearch(payment: AdminQueuePayment, query: string) {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  if (!normalizedQuery) return true;
  const searchText = [
    payment.id,
    payment.payment_reference,
    payment.contact.name,
    payment.contact.phone,
    payment.contact.email,
    payment.contact.company,
    ...payment.lines.flatMap((line) => [line.slug, ...line.names, ...line.engraving.lines]),
  ]
    .join(" ")
    .toLocaleLowerCase();
  return searchText.includes(normalizedQuery);
}

export function getOrderMetrics(payments: readonly AdminQueuePayment[]) {
  return [
    {
      label: "Payment follow-up",
      value: payments.filter((payment) => payment.payment_status !== "success").length,
    },
    {
      label: "Proof decisions",
      value: payments.filter(
        (payment) =>
          payment.fulfillment_status === "proof" || payment.fulfillment_status === "change",
      ).length,
    },
    {
      label: "Production & QC",
      value: payments.filter(
        (payment) =>
          payment.fulfillment_status === "approved" ||
          payment.fulfillment_status === "production" ||
          payment.fulfillment_status === "check",
      ).length,
    },
    {
      label: "Out for delivery",
      value: payments.filter((payment) => payment.fulfillment_status === "out").length,
    },
  ];
}
