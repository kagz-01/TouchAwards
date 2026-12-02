import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { BackLink, Button, Eyebrow } from "@/components/ui";
import { confirmPayment } from "@/lib/payments/functions";
import { useShop } from "@/lib/store";
import { kes } from "@/lib/utils";

export const Route = createFileRoute("/payment/return")({
  validateSearch: z.object({
    reference: z.string().max(80).optional(),
    trxref: z.string().max(80).optional(),
  }),
  component: PaymentReturnPage,
  head: () => ({
    meta: [
      { title: "Payment update · TouchAwards" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function PaymentReturnPage() {
  const search = Route.useSearch();
  const reference = search.reference ?? search.trxref;
  const savePaidOrder = useShop((state) => state.savePaidOrder);
  const [paymentStatus, setPaymentStatus] = useState<
    "checking" | "pending" | "failed" | "success" | "error"
  >("checking");
  const [amountDue, setAmountDue] = useState<number | null>(null);
  const [paidOrderId, setPaidOrderId] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!reference) {
      setPaymentStatus("error");
      setErrorMessage("We could not find a payment reference in this return link.");
      return;
    }
    let active = true;
    setPaymentStatus("checking");
    setErrorMessage("");
    void confirmPayment({ data: { reference } })
      .then((result) => {
        if (!active) return;
        setAmountDue(result.amountDueKes);
        setPaymentStatus(
          result.paymentStatus === "initializing" ? "pending" : result.paymentStatus,
        );
        if (result.paymentStatus === "success" && result.order) {
          savePaidOrder(result.order);
          setPaidOrderId(result.order.id);
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        setPaymentStatus("error");
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "We couldn't confirm the payment just yet. Please try again.",
        );
      });
    return () => {
      active = false;
    };
  }, [reference, attempt, savePaidOrder]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <BackLink to="/shop" label="Back to shop" className="mb-6" preferHistory={false} />
      <Eyebrow>Paystack payment</Eyebrow>
      {paymentStatus === "checking" ? (
        <>
          <h1 className="mt-2 font-display text-4xl">Checking your payment…</h1>
          <p className="mt-3 text-sm text-ink-soft">
            Please keep this page open while we confirm the transaction securely with Paystack.
          </p>
        </>
      ) : paymentStatus === "success" ? (
        <>
          <h1 className="mt-2 font-display text-4xl">Payment confirmed.</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            We’ve recorded your order and payment{amountDue ? ` of ${kes(amountDue)}` : ""}. Your
            wording is not sent to production until you approve the proof.
          </p>
          {reference ? (
            <p className="mt-3 break-all text-xs text-stone">Payment reference: {reference}</p>
          ) : null}
          {paidOrderId ? (
            <Link
              to="/proof/$orderId"
              params={{ orderId: paidOrderId }}
              search={{ reference }}
              className="mt-6 inline-flex min-h-11 items-center bg-ink px-5 text-sm text-cream"
            >
              Open your engraving proof
            </Link>
          ) : null}
        </>
      ) : paymentStatus === "failed" ? (
        <>
          <h1 className="mt-2 font-display text-4xl">Payment not completed.</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            Paystack did not confirm a successful payment. Your cart is still saved, and no proof
            has been sent for production.
          </p>
          <Link
            to="/checkout"
            className="mt-6 inline-flex min-h-11 items-center bg-ink px-5 text-sm text-cream"
          >
            Return to checkout
          </Link>
        </>
      ) : paymentStatus === "pending" ? (
        <>
          <h1 className="mt-2 font-display text-4xl">Payment is still processing.</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            We have not marked this order as paid. Check again in a moment; your cart remains saved.
          </p>
          <Button className="mt-6" onClick={() => setAttempt((value) => value + 1)}>
            Check payment again
          </Button>
        </>
      ) : (
        <>
          <h1 className="mt-2 font-display text-4xl">We couldn’t verify the payment yet.</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            {errorMessage || "Please retry the secure payment check."} Your cart remains saved.
          </p>
          <Button
            className="mt-6"
            onClick={() => setAttempt((value) => value + 1)}
            disabled={!reference}
          >
            Try verification again
          </Button>
        </>
      )}
    </div>
  );
}
