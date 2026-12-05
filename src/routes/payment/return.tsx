import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { CeremonialLifecycle } from "@/components/lifecycle";
import { BackLink, Button, Eyebrow } from "@/components/ui";
import { waLink } from "@/lib/brand";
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
        <div className="mt-2 grid gap-6">
          <CeremonialLifecycle activeStep={2} />
          <div className="hero-obsidian-stage rounded-2xl border border-[#e5bf68]/30 p-6 text-[#fff8eb] shadow-[0_20px_48px_rgb(20_8_10/24%)] sm:p-7">
            <h1 className="font-display text-3xl text-[#fff8eb] sm:text-4xl">Payment confirmed.</h1>
            <p className="mt-3 text-sm leading-relaxed text-[#fff8eb]/82">
              We’ve recorded your order and payment{amountDue ? ` of ${kes(amountDue)}` : ""}. Your
              wording is not sent to production until you approve your engraving proof next.
            </p>
            {reference ? (
              <p className="mt-3 break-all font-mono text-xs text-[#f2d58e]/80">
                Payment reference: {reference}
              </p>
            ) : null}
            {paidOrderId ? (
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/proof/$orderId"
                  params={{ orderId: paidOrderId }}
                  search={{ reference }}
                  className="brass-sheen inline-flex min-h-11 items-center rounded-xl bg-[#c79a32] px-5 text-sm font-semibold text-[#230c0f] hover:bg-[#d8ab43]"
                >
                  Review &amp; approve proof
                </Link>
                <Link
                  to="/orders/$orderId"
                  params={{ orderId: paidOrderId }}
                  search={{ reference }}
                  className="inline-flex min-h-11 items-center rounded-xl border border-white/25 bg-white/[0.06] px-4 text-sm font-medium text-[#fff8eb] hover:border-[#e5bf68]"
                >
                  Track order status
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      ) : paymentStatus === "failed" ? (
        <div className="mt-2 rounded-2xl border border-line bg-cream p-5 sm:p-6">
          <h1 className="font-display text-3xl sm:text-4xl">Payment not completed.</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            Paystack did not confirm a successful payment. Your cart is still saved, and no proof
            has been sent for production.
          </p>
          <Link
            to="/checkout"
            className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-ink px-5 text-sm font-medium text-cream"
          >
            Return to checkout
          </Link>
        </div>
      ) : paymentStatus === "pending" ? (
        <div className="mt-2 rounded-2xl border border-line bg-cream p-5 sm:p-6">
          <h1 className="font-display text-3xl sm:text-4xl">Payment is still processing.</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            If you just completed an M-Pesa prompt or card authorization, wait a few seconds and
            tap below. We have not marked this order paid yet, and your cart remains saved.
          </p>
          {reference ? (
            <p className="mt-3 break-all text-xs text-stone">Payment reference: {reference}</p>
          ) : null}
          <div className="mt-6 flex flex-wrap gap-3">
            <Button className="rounded-xl" onClick={() => setAttempt((value) => value + 1)}>
              Check payment again
            </Button>
            <Link
              to="/checkout"
              className="inline-flex min-h-11 items-center rounded-xl border border-line bg-paper px-4 text-sm font-medium hover:border-brass"
            >
              Return to checkout
            </Link>
            {reference ? (
              <a
                href={waLink(
                  `Hello TouchAwards, please confirm my Paystack payment reference ${reference}.`,
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center rounded-xl border border-line bg-paper px-4 text-sm font-medium hover:border-brass"
              >
                Ask desk on WhatsApp
              </a>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="mt-2 rounded-2xl border border-line bg-cream p-5 sm:p-6">
          <h1 className="font-display text-3xl sm:text-4xl">We couldn’t verify the payment yet.</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            {errorMessage || "Please retry the secure payment check."} Your cart remains saved.
          </p>
          {reference ? (
            <p className="mt-3 break-all text-xs text-stone">Payment reference: {reference}</p>
          ) : null}
          <div className="mt-6 flex flex-wrap gap-3">
            <Button
              className="rounded-xl"
              onClick={() => setAttempt((value) => value + 1)}
              disabled={!reference}
            >
              Try verification again
            </Button>
            <Link
              to="/checkout"
              className="inline-flex min-h-11 items-center rounded-xl border border-line bg-paper px-4 text-sm font-medium hover:border-brass"
            >
              Return to checkout
            </Link>
            {reference ? (
              <a
                href={waLink(
                  `Hello TouchAwards, please help verify my Paystack payment reference ${reference}.`,
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center rounded-xl border border-line bg-paper px-4 text-sm font-medium hover:border-brass"
              >
                Ask desk on WhatsApp
              </a>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
