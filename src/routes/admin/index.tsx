import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Button, Eyebrow } from "@/components/ui";
import { getAdminOrderOverview } from "@/lib/payments/admin-functions";
import { kes } from "@/lib/utils";

type Overview = Awaited<ReturnType<typeof getAdminOrderOverview>>;

export const Route = createFileRoute("/admin/")({
  component: AdminHomePage,
  head: () => ({
    meta: [
      { title: "Command Hub · TouchAwards Desk" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function AdminHomePage() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setOverview(await getAdminOrderOverview());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The order summary could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const queues = overview
    ? [
        {
          label: "Payment follow-up",
          value: overview.payment_follow_up,
          detail: "Orders that are not yet confirmed as paid",
          to: "/admin/payments" as const,
        },
        {
          label: "Proof decisions",
          value: overview.proof_decisions,
          detail: "Proofs awaiting approval or a change",
          to: "/admin/payments" as const,
        },
        {
          label: "Production & QC",
          value: overview.production_and_qc,
          detail: "Approved awards being prepared or checked",
          to: "/admin/payments" as const,
        },
        {
          label: "Out for delivery",
          value: overview.out_for_delivery,
          detail: "Orders awaiting delivery confirmation",
          to: "/admin/delivery" as const,
        },
        {
          label: "Quote follow-up",
          value: overview.quote_follow_up,
          detail: "New and contacted requests to respond to",
          to: "/admin/quotes" as const,
        },
      ]
    : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Touch Line Ltd · order desk</Eyebrow>
          <h1 className="mt-2 font-display text-4xl">Command Hub</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-soft">
            A live overview of payments and award production from the order database.
          </p>
        </div>
        <Button variant="ghost" onClick={() => void refresh()} disabled={loading}>
          Refresh
        </Button>
      </div>

      {loading ? <p className="mt-8 text-sm text-stone">Loading order summary…</p> : null}
      {error ? (
        <p role="alert" className="mt-8 border border-brass bg-cream p-4 text-sm">
          {error}
          {error.includes("authorized admin") ||
          error.includes("not allowed") ||
          error.includes("Unauthorized") ||
          error.includes("Auth is disabled")
            ? " Enable production sign-in and configure the ADMIN_EMAILS allowlist."
            : ""}
          {error.includes("authorized admin") ||
          error.includes("Unauthorized") ||
          error.includes("Auth is disabled") ? (
            <Link to="/login" className="ml-1 underline">
              Sign in
            </Link>
          ) : null}
        </p>
      ) : null}

      {!loading && !error && overview ? (
        <>
          <section aria-label="Order totals" className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="border border-line bg-cream p-5">
              <p className="text-sm text-ink-soft">All orders</p>
              <p className="mt-2 font-display text-4xl tabular-nums">{overview.total_orders}</p>
            </div>
            <div className="border border-line bg-cream p-5">
              <p className="text-sm text-ink-soft">Payments received</p>
              <p className="mt-2 font-display text-3xl tabular-nums">{kes(overview.paid_kes)}</p>
            </div>
          </section>

          <section aria-labelledby="admin-queues-heading" className="mt-10">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="admin-queues-heading" className="font-display text-2xl">
                  Needs attention
                </h2>
                <p className="mt-1 text-sm text-ink-soft">
                  Keep payment confirmation separate from proof and production decisions.
                </p>
              </div>
              <Link
                to="/admin/payments"
                className="inline-flex min-h-11 items-center rounded-md border border-line px-4 text-sm font-medium transition-colors hover:border-brass"
              >
                View all orders
              </Link>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {queues.map((queue) => (
                <Link
                  key={queue.label}
                  to={queue.to}
                  className="group flex min-h-28 items-center justify-between gap-4 border border-line bg-cream p-5 transition-colors hover:border-brass focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass"
                >
                  <span>
                    <span className="block font-medium">{queue.label}</span>
                    <span className="mt-1 block text-sm text-ink-soft">{queue.detail}</span>
                  </span>
                  <span className="font-display text-4xl tabular-nums group-hover:text-brass-deep">
                    {queue.value}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
