import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Eyebrow } from "@/components/ui";
import { listAdminCustomers } from "@/lib/payments/admin-functions";
import { kes } from "@/lib/utils";

type Customer = Awaited<ReturnType<typeof listAdminCustomers>>[number];

export const Route = createFileRoute("/admin/customers")({
  component: AdminCustomersPage,
  head: () => ({
    meta: [
      { title: "Customers · TouchAwards Desk" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function AdminCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setCustomers(await listAdminCustomers());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Customer records could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const visibleCustomers = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    if (!normalizedQuery) return customers;
    return customers.filter((customer) =>
      [
        customer.name,
        customer.phone,
        customer.email,
        customer.company,
        customer.last_order_id,
      ]
        .join(" ")
        .toLocaleLowerCase()
        .includes(normalizedQuery),
    );
  }, [customers, query]);

  const repeatCustomers = customers.filter((customer) => customer.order_count > 1).length;
  const totalOrders = customers.reduce((sum, customer) => sum + customer.order_count, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Operations · customer directory</Eyebrow>
          <h1 className="mt-2 font-display text-4xl">Customers & recipients</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-soft">
            Contacts are grouped from saved orders by email, or by normalized phone when there is no
            email. This is an order-based directory, not a separate CRM profile.
          </p>
        </div>
        <Button variant="ghost" onClick={() => void refresh()} disabled={loading}>
          Refresh
        </Button>
      </div>

      {loading ? <p className="mt-8 text-sm text-stone">Loading customer records…</p> : null}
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

      {!loading && !error ? (
        <>
          <section aria-label="Customer summary" className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-3">
            <div className="border border-line bg-cream p-4">
              <p className="text-xs text-ink-soft">Unique contacts</p>
              <p className="mt-1 font-display text-3xl tabular-nums">{customers.length}</p>
            </div>
            <div className="border border-line bg-cream p-4">
              <p className="text-xs text-ink-soft">Repeat customers</p>
              <p className="mt-1 font-display text-3xl tabular-nums">{repeatCustomers}</p>
            </div>
            <div className="col-span-2 border border-line bg-cream p-4 lg:col-span-1">
              <p className="text-xs text-ink-soft">Orders represented</p>
              <p className="mt-1 font-display text-3xl tabular-nums">{totalOrders}</p>
            </div>
          </section>

          <section aria-label="Search customer records" className="mt-7">
            <label htmlFor="admin-customer-search" className="sr-only">
              Search customers by name, phone, email, organisation or order ID
            </label>
            <input
              id="admin-customer-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name, phone, email, organisation, or order ID"
              className="min-h-12 w-full border border-line bg-cream px-4 text-base text-ink placeholder:text-stone focus:border-brass focus:outline-none"
            />
            <p className="mt-3 text-sm text-ink-soft" aria-live="polite">
              {visibleCustomers.length} {visibleCustomers.length === 1 ? "customer" : "customers"}
            </p>
          </section>

          {customers.length === 0 ? (
            <p className="mt-5 border border-line bg-cream p-5 text-sm text-ink-soft">
              Customer records will appear after orders are saved.
            </p>
          ) : visibleCustomers.length === 0 ? (
            <p className="mt-5 border border-line bg-cream p-5 text-sm text-ink-soft">
              No customers match this search.
            </p>
          ) : (
            <ul className="mt-5 grid gap-3">
              {visibleCustomers.map((customer) => (
                <li
                  key={customer.customer_key}
                  className="grid gap-4 border border-line bg-cream p-4 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_auto] sm:items-center sm:p-5"
                >
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-xl">{customer.name || "Unnamed contact"}</h2>
                    <div className="mt-1 grid gap-1 text-sm text-ink-soft">
                      {customer.company ? <p>{customer.company}</p> : null}
                      {customer.phone ? (
                        <a className="w-fit underline" href={`tel:${customer.phone}`}>
                          {customer.phone}
                        </a>
                      ) : null}
                      {customer.email ? (
                        <a className="w-fit break-all underline" href={`mailto:${customer.email}`}>
                          {customer.email}
                        </a>
                      ) : null}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-stone">Orders</p>
                      <p className="mt-1 font-medium tabular-nums">{customer.order_count}</p>
                    </div>
                    <div>
                      <p className="text-xs text-stone">Paid</p>
                      <p className="mt-1 font-medium tabular-nums">{kes(customer.total_paid_kes)}</p>
                    </div>
                    <p className="col-span-2 text-xs text-stone">
                      Last order {new Date(customer.last_order_at).toLocaleDateString("en-KE")} ·{" "}
                      {customer.last_fulfillment_status.replaceAll("_", " ")}
                    </p>
                  </div>
                  <Link
                    to="/admin/payments"
                    className="inline-flex min-h-11 items-center justify-center rounded-md border border-line px-3 text-sm font-medium transition-colors hover:border-brass"
                  >
                    Open orders
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : null}
    </div>
  );
}
