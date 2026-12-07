import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, Users } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminErrorBanner, AdminKpiCard, AdminPageHeader } from "@/components/admin-ui";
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
      [customer.name, customer.phone, customer.email, customer.company, customer.last_order_id]
        .join(" ")
        .toLocaleLowerCase()
        .includes(normalizedQuery),
    );
  }, [customers, query]);

  const repeatCustomers = customers.filter((customer) => customer.order_count > 1).length;
  const totalOrders = customers.reduce((sum, customer) => sum + customer.order_count, 0);

  return (
    <div className="grid gap-5">
      <AdminPageHeader
        eyebrow="Operations · customer directory"
        title="Customers & recipients"
        subtitle="Contacts grouped from saved orders by email, or by normalized phone when there is no email."
        onRefresh={() => void refresh()}
        refreshing={loading}
      />

      <AdminErrorBanner error={error} />

      {loading ? <p className="text-sm text-stone">Loading customer records…</p> : null}

      {!loading && !error ? (
        <>
          <section aria-label="Customer summary" className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <AdminKpiCard
              label="Unique contacts"
              value={customers.length}
              icon={<Users className="size-4" />}
            />
            <AdminKpiCard label="Repeat customers" value={repeatCustomers} />
            <div className="col-span-2 lg:col-span-1">
              <AdminKpiCard label="Orders represented" value={totalOrders} />
            </div>
          </section>

          <section aria-label="Search customer records" className="grid gap-2.5">
            <div className="relative">
              <label htmlFor="admin-customer-search" className="sr-only">
                Search customers by name, phone, email, organisation or order ID
              </label>
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-stone" />
              <input
                id="admin-customer-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search name, phone, email, organisation, or order ID"
                className="min-h-11 w-full rounded-xl border border-line bg-cream pr-4 pl-10 text-sm text-ink placeholder:text-stone focus:border-brass focus:outline-none"
              />
            </div>
            <p className="text-xs text-ink-soft" aria-live="polite">
              {visibleCustomers.length} {visibleCustomers.length === 1 ? "customer" : "customers"}
            </p>
          </section>

          {customers.length === 0 ? (
            <p className="rounded-2xl border border-line bg-cream p-6 text-sm text-ink-soft">
              Customer records will appear after orders are saved.
            </p>
          ) : visibleCustomers.length === 0 ? (
            <p className="rounded-2xl border border-line bg-cream p-6 text-sm text-ink-soft">
              No customers match this search.
            </p>
          ) : (
            <ul className="grid gap-3">
              {visibleCustomers.map((customer) => (
                <li
                  key={customer.customer_key}
                  className="grid gap-4 rounded-2xl border border-line bg-cream p-4 shadow-(--shadow-border) sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_auto] sm:items-center sm:p-5"
                >
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-xl">
                      {customer.name || "Unnamed contact"}
                    </h2>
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
                  <div className="grid grid-cols-2 gap-3 rounded-xl border border-line/70 bg-paper p-3 text-sm">
                    <div>
                      <p className="text-[11px] text-stone uppercase">Orders</p>
                      <p className="mt-0.5 font-semibold tabular-nums">{customer.order_count}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-stone uppercase">Paid</p>
                      <p className="mt-0.5 font-semibold tabular-nums">
                        {kes(customer.total_paid_kes)}
                      </p>
                    </div>
                    <p className="col-span-2 text-xs text-stone">
                      Last order {new Date(customer.last_order_at).toLocaleDateString("en-KE")} ·{" "}
                      {customer.last_fulfillment_status.replaceAll("_", " ")}
                    </p>
                  </div>
                  <Link
                    to="/admin/payments"
                    search={{
                      q:
                        customer.email || customer.phone || customer.name || customer.last_order_id,
                    }}
                    className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line bg-paper px-3.5 text-sm font-medium transition-colors hover:border-brass"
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
