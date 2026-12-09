import { createFileRoute, Link } from "@tanstack/react-router";
import { Download, Edit3, MessageCircle, Search, Users } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  AdminErrorBanner,
  AdminKpiCard,
  AdminPageHeader,
  AdminSegmentedFilter,
} from "@/components/admin-ui";
import { Button } from "@/components/ui";
import { listAdminCustomers, updateAdminCustomerCrm } from "@/lib/payments/admin-functions";
import { kes } from "@/lib/utils";

type Customer = Awaited<ReturnType<typeof listAdminCustomers>>[number];
type CustomerSegment = "all" | "repeat" | "corporate";

const LABEL_SUGGESTIONS = ["VIP Corporate", "School Account", "Government", "Repeat Buyer"];

function formatWaNumber(phone: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = `254${digits.slice(1)}`;
  return digits;
}

function csvCell(value: unknown) {
  const str = String(value ?? "");
  return /[",\n]/.test(str) ? `"${str.replaceAll('"', '""')}"` : str;
}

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
  const [segment, setSegment] = useState<CustomerSegment>("all");
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [crmDraft, setCrmDraft] = useState({ label: "", notes: "" });
  const [savingCrm, setSavingCrm] = useState(false);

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
    return customers.filter((customer) => {
      if (segment === "repeat" && customer.order_count < 2) return false;
      if (segment === "corporate" && !customer.company.trim() && customer.admin_label === "") {
        return false;
      }
      if (!normalizedQuery) return true;
      return [
        customer.name,
        customer.phone,
        customer.email,
        customer.company,
        customer.last_order_id,
        customer.admin_label,
        customer.admin_notes,
      ]
        .join(" ")
        .toLocaleLowerCase()
        .includes(normalizedQuery);
    });
  }, [customers, query, segment]);

  async function saveCrm(customerKey: string) {
    setSavingCrm(true);
    try {
      await updateAdminCustomerCrm({
        data: {
          customerKey,
          adminLabel: crmDraft.label,
          adminNotes: crmDraft.notes,
        },
      });
      toast.success("Customer CRM note saved.");
      setEditingKey(null);
      await refresh();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Could not save customer note.");
    } finally {
      setSavingCrm(false);
    }
  }

  function handleExportCsv() {
    const lines = [
      ["Name", "Organisation", "Phone", "Email", "Orders", "Paid (KES)", "Label", "Notes"].join(
        ",",
      ),
      ...visibleCustomers.map((c) =>
        [
          csvCell(c.name),
          csvCell(c.company),
          csvCell(c.phone),
          csvCell(c.email),
          c.order_count,
          c.total_paid_kes,
          csvCell(c.admin_label),
          csvCell(c.admin_notes),
        ].join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `touchawards-customers-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const repeatCustomers = customers.filter((customer) => customer.order_count > 1).length;
  const totalOrders = customers.reduce((sum, customer) => sum + customer.order_count, 0);

  return (
    <div className="grid gap-5">
      <AdminPageHeader
        eyebrow="Operations · customer directory"
        title="Customers & recipients"
        subtitle="Contacts grouped from orders with CRM labels, internal notes, WhatsApp outreach, and CSV export."
        onRefresh={() => void refresh()}
        refreshing={loading}
        actions={
          <Button
            type="button"
            variant="ghost"
            className="min-h-10 rounded-xl px-3.5 text-xs"
            disabled={visibleCustomers.length === 0}
            onClick={handleExportCsv}
          >
            <Download className="size-3.5" aria-hidden="true" />
            Export CSV
          </Button>
        }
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
                placeholder="Search name, phone, email, organisation, CRM label, or order ID"
                className="min-h-11 w-full rounded-xl border border-line bg-cream pr-4 pl-10 text-sm text-ink placeholder:text-stone focus:border-brass focus:outline-none"
              />
            </div>
            <AdminSegmentedFilter
              label="Filter customers"
              options={[
                { id: "all", label: "All contacts", count: customers.length },
                { id: "repeat", label: "Repeat buyers", count: repeatCustomers },
                {
                  id: "corporate",
                  label: "Corporate / Schools",
                  count: customers.filter((c) => c.company.trim() || c.admin_label).length,
                },
              ]}
              value={segment}
              onChange={setSegment}
            />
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
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate font-display text-xl">
                        {customer.name || "Unnamed contact"}
                      </h2>
                      {customer.admin_label ? (
                        <span className="rounded-full border border-brass/60 bg-paper px-2.5 py-0.5 text-[11px] font-semibold text-brass-deep">
                          {customer.admin_label}
                        </span>
                      ) : null}
                    </div>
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
                      {customer.admin_notes ? (
                        <p className="mt-1 rounded-lg border border-line/70 bg-paper px-2.5 py-1.5 text-xs text-ink-soft">
                          {customer.admin_notes}
                        </p>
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
                  <div className="flex flex-wrap gap-2">
                    {customer.phone ? (
                      <a
                        href={`https://wa.me/${formatWaNumber(customer.phone)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-ink px-3.5 text-xs font-medium text-cream"
                      >
                        <MessageCircle className="size-3.5" />
                        WhatsApp
                      </a>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => {
                        if (editingKey === customer.customer_key) {
                          setEditingKey(null);
                        } else {
                          setEditingKey(customer.customer_key);
                          setCrmDraft({
                            label: customer.admin_label,
                            notes: customer.admin_notes,
                          });
                        }
                      }}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-paper px-3 text-xs font-medium hover:border-brass"
                    >
                      <Edit3 className="size-3.5" />
                      CRM note
                    </button>
                    <Link
                      to="/admin/payments"
                      search={{
                        q:
                          customer.email ||
                          customer.phone ||
                          customer.name ||
                          customer.last_order_id,
                      }}
                      className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line bg-paper px-3.5 text-xs font-medium transition-colors hover:border-brass"
                    >
                      Open orders
                    </Link>
                  </div>

                  {editingKey === customer.customer_key ? (
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        void saveCrm(customer.customer_key);
                      }}
                      className="grid gap-3 border-t border-line pt-3 sm:col-span-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto] sm:items-end"
                    >
                      <label className="grid gap-1 text-xs font-medium text-ink-soft">
                        CRM Label
                        <input
                          type="text"
                          list="customer-label-suggestions"
                          maxLength={60}
                          value={crmDraft.label}
                          onChange={(e) =>
                            setCrmDraft((prev) => ({ ...prev, label: e.target.value }))
                          }
                          placeholder="e.g. VIP Corporate"
                          className="min-h-10 rounded-lg border border-line bg-paper px-3 text-sm text-ink"
                        />
                        <datalist id="customer-label-suggestions">
                          {LABEL_SUGGESTIONS.map((item) => (
                            <option key={item} value={item} />
                          ))}
                        </datalist>
                      </label>
                      <label className="grid gap-1 text-xs font-medium text-ink-soft">
                        Internal workshop / account notes
                        <input
                          type="text"
                          maxLength={2000}
                          value={crmDraft.notes}
                          onChange={(e) =>
                            setCrmDraft((prev) => ({ ...prev, notes: e.target.value }))
                          }
                          placeholder="Billing contact, brass logo file reference, delivery preference…"
                          className="min-h-10 rounded-lg border border-line bg-paper px-3 text-sm text-ink"
                        />
                      </label>
                      <div className="flex gap-2">
                        <Button
                          type="submit"
                          disabled={savingCrm}
                          className="min-h-10 rounded-xl px-4 text-xs"
                        >
                          {savingCrm ? "Saving…" : "Save"}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => setEditingKey(null)}
                          className="min-h-10 rounded-xl px-3 text-xs"
                        >
                          Cancel
                        </Button>
                      </div>
                    </form>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </>
      ) : null}
    </div>
  );
}
