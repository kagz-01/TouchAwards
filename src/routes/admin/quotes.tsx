import { createFileRoute } from "@tanstack/react-router";
import { Copy, Download, Mail, MessageCircle, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  AdminErrorBanner,
  AdminKpiCard,
  AdminPageHeader,
  AdminSegmentedFilter,
} from "@/components/admin-ui";
import { Button } from "@/components/ui";
import {
  listAdminQuoteRequests,
  saveAdminQuoteMeta,
  saveAdminQuoteOffer,
  setAdminQuoteStatus,
} from "@/lib/payments/admin-functions";
import { nextQuoteStatuses, type QuoteStatus } from "@/lib/quotes/input";
import { kes } from "@/lib/utils";

function csvCell(value: unknown) {
  const str = String(value ?? "");
  return /[",\n]/.test(str) ? `"${str.replaceAll('"', '""')}"` : str;
}

type QuoteRequest = Awaited<ReturnType<typeof listAdminQuoteRequests>>[number];
type QuoteFilter = "all" | QuoteRequest["status"];

const quoteFilters: { id: QuoteFilter; label: string }[] = [
  { id: "all", label: "All requests" },
  { id: "new", label: "New" },
  { id: "contacted", label: "Contacted" },
  { id: "quoted", label: "Quote sent" },
  { id: "won", label: "Won" },
  { id: "closed", label: "Closed" },
];

const statusLabels: Record<QuoteRequest["status"], string> = {
  new: "New request",
  contacted: "Contacted",
  quoted: "Quote sent",
  won: "Won",
  closed: "Closed",
};

function matchesSearch(quote: QuoteRequest, query: string) {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  if (!normalizedQuery) return true;
  return [
    quote.id,
    quote.organisation,
    quote.name,
    quote.phone,
    quote.email,
    quote.quantity,
    quote.interest,
    quote.message,
    quote.context,
  ]
    .join(" ")
    .toLocaleLowerCase()
    .includes(normalizedQuery);
}

function quoteMessage(quote: QuoteRequest, offer: QuoteRequest["offers"][number]) {
  return [
    `Hello ${quote.name},`,
    "",
    `Here is the TouchAwards quote for request ${quote.id}.`,
    `Total: ${kes(offer.totalKes)}`,
    offer.validUntil ? `Valid until: ${offer.validUntil}` : "",
    offer.notes ? `Details: ${offer.notes}` : "",
    "",
    "Reply to this message if you would like us to proceed.",
  ]
    .filter(Boolean)
    .join("\n");
}

function quoteWhatsAppHref(phone: string, message: string) {
  let number = phone.replace(/\D/g, "");
  if (number.startsWith("00")) number = number.slice(2);
  else if (number.startsWith("0")) number = `254${number.slice(1)}`;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export const Route = createFileRoute("/admin/quotes")({
  component: AdminQuotesPage,
  head: () => ({
    meta: [
      { title: "Quote requests · TouchAwards Desk" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function AdminQuotesPage() {
  const [quotes, setQuotes] = useState<QuoteRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyQuote, setBusyQuote] = useState("");
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<QuoteFilter>("all");
  const [query, setQuery] = useState("");
  const [offerDrafts, setOfferDrafts] = useState<
    Record<string, { totalKes: string; notes: string; validUntil: string }>
  >({});
  const [metaDrafts, setMetaDrafts] = useState<
    Record<string, { assignee: string; internalNotes: string }>
  >({});

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setQuotes(await listAdminQuoteRequests());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Quote requests could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const visibleQuotes = useMemo(
    () =>
      quotes.filter(
        (quote) => (filter === "all" || quote.status === filter) && matchesSearch(quote, query),
      ),
    [quotes, filter, query],
  );

  async function changeStatus(quoteId: string, status: QuoteStatus) {
    setBusyQuote(quoteId);
    try {
      await setAdminQuoteStatus({ data: { quoteId, status } });
      toast.success("Quote request status updated.");
      await refresh();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Quote status could not be updated.");
    } finally {
      setBusyQuote("");
    }
  }

  async function saveOffer(quote: QuoteRequest) {
    const savedOffer = quote.offers[quote.offers.length - 1];
    const draft = offerDrafts[quote.id] ?? {
      totalKes: savedOffer ? String(savedOffer.totalKes) : "",
      notes: savedOffer?.notes ?? "",
      validUntil: savedOffer?.validUntil ?? "",
    };
    setBusyQuote(quote.id);
    try {
      await saveAdminQuoteOffer({
        data: {
          quoteId: quote.id,
          totalKes: Number(draft.totalKes),
          notes: draft.notes,
          validUntil: draft.validUntil,
        },
      });
      setOfferDrafts((current) => {
        const next = { ...current };
        delete next[quote.id];
        return next;
      });
      toast.success("Priced offer saved. Review and send it to the customer.");
      await refresh();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "The quote offer could not be saved.");
    } finally {
      setBusyQuote("");
    }
  }

  async function saveMeta(quote: QuoteRequest) {
    const draft = metaDrafts[quote.id] ?? {
      assignee: quote.assignee,
      internalNotes: quote.internalNotes,
    };
    setBusyQuote(quote.id);
    try {
      await saveAdminQuoteMeta({
        data: {
          quoteId: quote.id,
          assignee: draft.assignee,
          internalNotes: draft.internalNotes,
        },
      });
      toast.success("Quote assignee and notes saved.");
      await refresh();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Could not save quote notes.");
    } finally {
      setBusyQuote("");
    }
  }

  function handleExportCsv() {
    const rows = [
      [
        "ID",
        "Date",
        "Status",
        "Contact",
        "Organisation",
        "Phone",
        "Email",
        "Qty",
        "Latest Offer (KES)",
        "Assignee",
      ].join(","),
      ...visibleQuotes.map((q) => {
        const latest = q.offers[q.offers.length - 1];
        return [
          csvCell(q.id),
          csvCell(q.created_at.slice(0, 10)),
          csvCell(q.status),
          csvCell(q.name),
          csvCell(q.organisation),
          csvCell(q.phone),
          csvCell(q.email),
          csvCell(q.quantity),
          latest ? latest.totalKes : "",
          csvCell(q.assignee),
        ].join(",");
      }),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `touchawards-quotes-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="grid gap-5">
      <AdminPageHeader
        eyebrow="Operations · bulk & bespoke"
        title="Quote requests"
        subtitle="Manage inbound corporate & school requests, save versioned KES offers, assign reps, and export CSV."
        onRefresh={() => void refresh()}
        refreshing={loading}
        actions={
          <Button
            type="button"
            variant="ghost"
            className="min-h-10 rounded-xl px-3.5 text-xs"
            disabled={visibleQuotes.length === 0}
            onClick={handleExportCsv}
          >
            <Download className="size-3.5" aria-hidden="true" />
            Export CSV
          </Button>
        }
      />

      <AdminErrorBanner error={error} />

      {loading ? <p className="text-sm text-stone">Loading quote requests…</p> : null}

      {!loading && !error ? (
        <>
          <section
            aria-label="Quote queue summary"
            className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
          >
            {quoteFilters
              .filter((option) => option.id !== "all")
              .map((option) => (
                <AdminKpiCard
                  key={option.id}
                  label={option.label}
                  value={quotes.filter((quote) => quote.status === option.id).length}
                />
              ))}
          </section>

          <section aria-label="Search and filter quote requests" className="grid gap-3">
            <div className="relative">
              <label htmlFor="admin-quote-search" className="sr-only">
                Search quote requests by contact, organisation, or request details
              </label>
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-stone" />
              <input
                id="admin-quote-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search name, phone, email, organisation, or request details"
                className="min-h-11 w-full rounded-xl border border-line bg-cream pr-4 pl-10 text-sm text-ink placeholder:text-stone focus:border-brass focus:outline-none"
              />
            </div>
            <AdminSegmentedFilter
              label="Filter quote status"
              options={quoteFilters.map((option) => ({
                ...option,
                count: quotes.filter((quote) => option.id === "all" || quote.status === option.id)
                  .length,
              }))}
              value={filter}
              onChange={setFilter}
            />
            {quotes.length === 200 ? (
              <p className="text-xs text-stone">
                Showing the latest 200 requests; older requests are not included in this view.
              </p>
            ) : null}
            <p className="text-xs text-ink-soft" aria-live="polite">
              {visibleQuotes.length} {visibleQuotes.length === 1 ? "request" : "requests"} shown
            </p>
          </section>

          {quotes.length === 0 ? (
            <p className="rounded-2xl border border-line bg-cream p-6 text-sm text-ink-soft">
              No quote requests have been submitted yet.
            </p>
          ) : visibleQuotes.length === 0 ? (
            <p className="rounded-2xl border border-line bg-cream p-6 text-sm text-ink-soft">
              No quote requests match this search and status.
            </p>
          ) : (
            <ul className="grid gap-3.5">
              {visibleQuotes.map((quote) => {
                const transitions = nextQuoteStatuses[quote.status] ?? [];
                const latestOffer = quote.offers[quote.offers.length - 1];
                const offerDraft = offerDrafts[quote.id] ?? {
                  totalKes: latestOffer ? String(latestOffer.totalKes) : "",
                  notes: latestOffer?.notes ?? "",
                  validUntil: latestOffer?.validUntil ?? "",
                };
                const offerText = latestOffer ? quoteMessage(quote, latestOffer) : "";
                return (
                  <li
                    key={quote.id}
                    className="rounded-2xl border border-line bg-cream p-4 shadow-(--shadow-border) sm:p-5"
                  >
                    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] lg:items-center">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-xl">{quote.name}</h2>
                          <span className="rounded-full border border-brass/60 bg-paper px-2.5 py-0.5 text-xs font-medium text-brass-deep">
                            {statusLabels[quote.status]}
                          </span>
                          {latestOffer ? (
                            <span className="rounded-full bg-ink px-2.5 py-0.5 text-xs font-semibold tabular-nums text-cream">
                              Offer {kes(latestOffer.totalKes)}
                            </span>
                          ) : null}
                          {quote.assignee ? (
                            <span className="rounded-full border border-line bg-paper px-2.5 py-0.5 text-[11px] font-medium text-ink-soft">
                              Rep: {quote.assignee}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 break-all text-xs text-stone">
                          {quote.id} · {new Date(quote.created_at).toLocaleString("en-KE")}
                        </p>
                        <p className="mt-2 text-sm text-ink-soft">
                          {quote.organisation || "Individual request"}
                          {quote.quantity ? ` · ${quote.quantity}` : ""}
                          {quote.interest ? ` · ${quote.interest}` : ""}
                          {quote.budget ? ` · Budget ${quote.budget}` : ""}
                        </p>
                        {quote.context ? (
                          <p className="mt-2 line-clamp-2 rounded-xl border border-line/70 bg-paper px-3 py-1.5 text-xs text-ink-soft">
                            {quote.context}
                          </p>
                        ) : null}
                      </div>
                      <div className="grid gap-1 text-sm text-ink-soft">
                        <a className="w-fit underline" href={`tel:${quote.phone}`}>
                          {quote.phone}
                        </a>
                        {quote.email ? (
                          <a className="w-fit break-all underline" href={`mailto:${quote.email}`}>
                            {quote.email}
                          </a>
                        ) : null}
                        {quote.eventDate ? <p>Event date: {quote.eventDate}</p> : null}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {latestOffer ? (
                          <>
                            <a
                              href={quoteWhatsAppHref(quote.phone, offerText)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-ink px-3 text-xs font-medium text-cream"
                            >
                              <MessageCircle className="size-3.5" />
                              WhatsApp
                            </a>
                            {quote.email ? (
                              <a
                                href={`mailto:${encodeURIComponent(quote.email)}?subject=${encodeURIComponent(
                                  `TouchAwards quote ${quote.id}`,
                                )}&body=${encodeURIComponent(offerText)}`}
                                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line bg-paper px-3 text-xs font-medium hover:border-brass"
                              >
                                <Mail className="size-3.5" />
                                Email
                              </a>
                            ) : null}
                          </>
                        ) : null}
                        {transitions.length ? (
                          <label className="flex min-h-10 items-center gap-2 text-sm">
                            <span className="sr-only">Move quote request to next status</span>
                            <select
                              aria-label={`Move quote ${quote.id} to next status`}
                              value=""
                              disabled={busyQuote === quote.id}
                              onChange={(event) => {
                                const next = event.target.value as QuoteStatus;
                                if (next) void changeStatus(quote.id, next);
                              }}
                              className="min-h-10 w-full rounded-xl border border-line bg-paper px-3 text-xs font-medium sm:w-auto"
                            >
                              <option value="" disabled>
                                Next step…
                              </option>
                              {transitions.map((status) => (
                                <option
                                  key={status}
                                  value={status}
                                  disabled={status === "quoted" && !latestOffer}
                                >
                                  {status === "quoted" && !latestOffer
                                    ? "Prepare an offer first"
                                    : statusLabels[status]}
                                </option>
                              ))}
                            </select>
                          </label>
                        ) : (
                          <p className="text-xs text-stone">Closed</p>
                        )}
                      </div>
                    </div>

                    <details className="mt-4 border-t border-line pt-3">
                      <summary className="min-h-11 cursor-pointer content-center text-sm font-medium text-ink-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-brass">
                        View request details & activity
                      </summary>
                      <div className="mt-3 grid gap-5 border-t border-line pt-4 sm:grid-cols-2">
                        <section aria-label="Quote details">
                          <h3 className="text-sm font-medium">Request details</h3>
                          <dl className="mt-2 grid gap-2 text-sm text-ink-soft">
                            <div>
                              <dt className="text-xs text-stone">Organisation</dt>
                              <dd>{quote.organisation || "Not provided"}</dd>
                            </div>
                            <div>
                              <dt className="text-xs text-stone">Quantity</dt>
                              <dd>{quote.quantity || "Not provided"}</dd>
                            </div>
                            <div>
                              <dt className="text-xs text-stone">Budget</dt>
                              <dd>{quote.budget || "Not provided"}</dd>
                            </div>
                            <div>
                              <dt className="text-xs text-stone">Interest</dt>
                              <dd className="whitespace-pre-wrap">
                                {quote.interest || "Not provided"}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-xs text-stone">Message</dt>
                              <dd className="whitespace-pre-wrap">
                                {quote.message || "Not provided"}
                              </dd>
                            </div>
                            {quote.context ? (
                              <div>
                                <dt className="text-xs text-stone">Configured award details</dt>
                                <dd className="whitespace-pre-wrap">{quote.context}</dd>
                              </div>
                            ) : null}
                          </dl>
                        </section>
                        <section aria-label="Prepare customer quote">
                          <h3 className="text-sm font-medium">Priced offer</h3>
                          {quote.status === "won" || quote.status === "closed" ? (
                            <p className="mt-2 text-sm text-ink-soft">
                              This request is closed. Existing offer history remains available.
                            </p>
                          ) : (
                            <>
                              <form
                                className="mt-3 grid gap-3"
                                onSubmit={(event) => {
                                  event.preventDefault();
                                  void saveOffer(quote);
                                }}
                              >
                                <label className="grid gap-1 text-sm">
                                  <span>Total quote (KES)</span>
                                  <input
                                    type="number"
                                    min="1"
                                    max="100000000"
                                    step="1"
                                    required
                                    value={offerDraft.totalKes}
                                    onChange={(event) =>
                                      setOfferDrafts((current) => ({
                                        ...current,
                                        [quote.id]: { ...offerDraft, totalKes: event.target.value },
                                      }))
                                    }
                                    className="min-h-11 border border-line bg-paper px-3"
                                  />
                                </label>
                                <label className="grid gap-1 text-sm">
                                  <span>Valid until (optional)</span>
                                  <input
                                    type="date"
                                    value={offerDraft.validUntil}
                                    onChange={(event) =>
                                      setOfferDrafts((current) => ({
                                        ...current,
                                        [quote.id]: {
                                          ...offerDraft,
                                          validUntil: event.target.value,
                                        },
                                      }))
                                    }
                                    className="min-h-11 border border-line bg-paper px-3"
                                  />
                                </label>
                                <label className="grid gap-1 text-sm">
                                  <span>What the price includes</span>
                                  <textarea
                                    maxLength={2000}
                                    rows={3}
                                    value={offerDraft.notes}
                                    onChange={(event) =>
                                      setOfferDrafts((current) => ({
                                        ...current,
                                        [quote.id]: { ...offerDraft, notes: event.target.value },
                                      }))
                                    }
                                    className="border border-line bg-paper p-3"
                                  />
                                </label>
                                <Button
                                  type="submit"
                                  variant="ghost"
                                  disabled={busyQuote === quote.id}
                                  className="w-fit"
                                >
                                  {busyQuote === quote.id ? "Saving offer…" : "Save priced offer"}
                                </Button>
                              </form>
                              <p className="mt-2 text-xs text-stone">
                                Saving creates an auditable offer version; it does not send a
                                message or change the request status.
                              </p>
                            </>
                          )}
                          {latestOffer ? (
                            <div className="mt-4 border-t border-line pt-3">
                              <p className="font-medium">{kes(latestOffer.totalKes)}</p>
                              {latestOffer.validUntil ? (
                                <p className="mt-1 text-xs text-ink-soft">
                                  Valid until {latestOffer.validUntil}
                                </p>
                              ) : null}
                              {latestOffer.notes ? (
                                <p className="mt-2 whitespace-pre-wrap text-sm text-ink-soft">
                                  {latestOffer.notes}
                                </p>
                              ) : null}
                              <p className="mt-2 text-xs text-stone">
                                Offer history: {quote.offers.length}{" "}
                                {quote.offers.length === 1 ? "version" : "versions"}
                              </p>
                              <div className="mt-3 flex flex-wrap gap-2">
                                <a
                                  href={quoteWhatsAppHref(quote.phone, offerText)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex min-h-11 items-center rounded-md bg-ink px-3 text-sm text-cream"
                                >
                                  WhatsApp draft
                                </a>
                                <button
                                  type="button"
                                  onClick={() => {
                                    void navigator.clipboard
                                      ?.writeText(offerText)
                                      .then(() => toast.success("Quote draft copied."));
                                  }}
                                  className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-line px-3 text-sm hover:border-brass"
                                >
                                  <Copy className="size-3.5" aria-hidden="true" />
                                  Copy offer
                                </button>
                                {quote.email ? (
                                  <a
                                    href={`mailto:${encodeURIComponent(quote.email)}?subject=${encodeURIComponent(
                                      `TouchAwards quote ${quote.id}`,
                                    )}&body=${encodeURIComponent(offerText)}`}
                                    className="inline-flex min-h-11 items-center rounded-md border border-line px-3 text-sm"
                                  >
                                    Email draft
                                  </a>
                                ) : null}
                              </div>
                            </div>
                          ) : null}
                        </section>
                        <section aria-label="Internal assignee and notes">
                          <h3 className="text-sm font-medium">Internal assignment &amp; notes</h3>
                          <form
                            className="mt-2 grid gap-2.5"
                            onSubmit={(event) => {
                              event.preventDefault();
                              void saveMeta(quote);
                            }}
                          >
                            <label className="grid gap-1 text-xs">
                              <span>Assigned sales rep</span>
                              <input
                                type="text"
                                maxLength={120}
                                value={
                                  (
                                    metaDrafts[quote.id] ?? {
                                      assignee: quote.assignee,
                                      internalNotes: quote.internalNotes,
                                    }
                                  ).assignee
                                }
                                onChange={(event) => {
                                  const base = metaDrafts[quote.id] ?? {
                                    assignee: quote.assignee,
                                    internalNotes: quote.internalNotes,
                                  };
                                  setMetaDrafts((prev) => ({
                                    ...prev,
                                    [quote.id]: { ...base, assignee: event.target.value },
                                  }));
                                }}
                                placeholder="e.g. Samuel N."
                                className="min-h-10 border border-line bg-paper px-3 text-sm"
                              />
                            </label>
                            <label className="grid gap-1 text-xs">
                              <span>Workshop / follow-up notes</span>
                              <textarea
                                rows={2}
                                maxLength={2000}
                                value={
                                  (
                                    metaDrafts[quote.id] ?? {
                                      assignee: quote.assignee,
                                      internalNotes: quote.internalNotes,
                                    }
                                  ).internalNotes
                                }
                                onChange={(event) => {
                                  const base = metaDrafts[quote.id] ?? {
                                    assignee: quote.assignee,
                                    internalNotes: quote.internalNotes,
                                  };
                                  setMetaDrafts((prev) => ({
                                    ...prev,
                                    [quote.id]: { ...base, internalNotes: event.target.value },
                                  }));
                                }}
                                placeholder="Stock reserved, custom logo fee waived, follow-up Friday…"
                                className="border border-line bg-paper p-2.5 text-sm"
                              />
                            </label>
                            <Button
                              type="submit"
                              variant="ghost"
                              disabled={busyQuote === quote.id}
                              className="w-fit text-xs"
                            >
                              Save assignment
                            </Button>
                          </form>
                        </section>
                        <section aria-label="Quote request activity">
                          <h3 className="text-sm font-medium">Activity</h3>
                          <ol className="mt-2 grid gap-2 text-xs text-stone">
                            {quote.events.map((event, index) => (
                              <li key={`${event.eventType}-${event.createdAt}-${index}`}>
                                {new Date(event.createdAt).toLocaleString("en-KE")} · {event.actor}{" "}
                                · {event.eventType}
                                {event.details ? ` · ${JSON.stringify(event.details)}` : ""}
                              </li>
                            ))}
                          </ol>
                        </section>
                      </div>
                    </details>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      ) : null}
    </div>
  );
}
