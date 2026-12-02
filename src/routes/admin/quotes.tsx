import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button, Eyebrow } from "@/components/ui";
import { listAdminQuoteRequests, setAdminQuoteStatus } from "@/lib/payments/admin-functions";
import { nextQuoteStatuses, type QuoteStatus } from "@/lib/quotes/input";
import { cn } from "@/lib/utils";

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
        (quote) =>
          (filter === "all" || quote.status === filter) && matchesSearch(quote, query),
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

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Operations · bulk & bespoke</Eyebrow>
          <h1 className="mt-2 font-display text-4xl">Quote requests</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-soft">
            Requests submitted through the website are saved here for follow-up. Moving a request
            through the queue records an admin event.
          </p>
        </div>
        <Button variant="ghost" onClick={() => void refresh()} disabled={loading}>
          Refresh
        </Button>
      </div>

      {loading ? <p className="mt-8 text-sm text-stone">Loading quote requests…</p> : null}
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
          <section aria-label="Quote queue summary" className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-5">
            {quoteFilters
              .filter((option) => option.id !== "all")
              .map((option) => (
                <div key={option.id} className="border border-line bg-cream p-4">
                  <p className="text-xs text-ink-soft">{option.label}</p>
                  <p className="mt-1 font-display text-3xl tabular-nums">
                    {quotes.filter((quote) => quote.status === option.id).length}
                  </p>
                </div>
              ))}
          </section>

          <section aria-label="Search and filter quote requests" className="mt-7">
            <label htmlFor="admin-quote-search" className="sr-only">
              Search quote requests by contact, organisation, or request details
            </label>
            <input
              id="admin-quote-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name, phone, email, organisation, or request details"
              className="min-h-12 w-full border border-line bg-cream px-4 text-base text-ink placeholder:text-stone focus:border-brass focus:outline-none"
            />
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter quote status">
              {quoteFilters.map((option) => {
                const count = quotes.filter(
                  (quote) => option.id === "all" || quote.status === option.id,
                ).length;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={filter === option.id}
                    onClick={() => setFilter(option.id)}
                    className={cn(
                      "inline-flex min-h-10 items-center gap-2 rounded-full border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass",
                      filter === option.id
                        ? "border-ink bg-ink text-cream"
                        : "border-line bg-cream text-ink-soft hover:border-brass hover:text-ink",
                    )}
                  >
                    {option.label}
                    <span className="tabular-nums opacity-75">{count}</span>
                  </button>
                );
              })}
            </div>
            {quotes.length === 200 ? (
              <p className="mt-3 text-xs text-stone">
                Showing the latest 200 requests; older requests are not included in this view.
              </p>
            ) : null}
            <p className="mt-2 text-sm text-ink-soft" aria-live="polite">
              {visibleQuotes.length} {visibleQuotes.length === 1 ? "request" : "requests"} shown
            </p>
          </section>

          {quotes.length === 0 ? (
            <p className="mt-5 border border-line bg-cream p-5 text-sm text-ink-soft">
              No quote requests have been submitted yet.
            </p>
          ) : visibleQuotes.length === 0 ? (
            <p className="mt-5 border border-line bg-cream p-5 text-sm text-ink-soft">
              No quote requests match this search and status.
            </p>
          ) : (
            <ul className="mt-5 grid gap-3">
              {visibleQuotes.map((quote) => {
                const transitions = nextQuoteStatuses[quote.status] ?? [];
                return (
                  <li key={quote.id} className="border border-line bg-cream p-4 sm:p-5">
                    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] lg:items-center">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-xl">{quote.name}</h2>
                          <span className="rounded-full border border-brass px-2.5 py-1 text-xs text-brass-deep">
                            {statusLabels[quote.status]}
                          </span>
                        </div>
                        <p className="mt-1 break-all text-xs text-ink-soft">
                          {quote.id} · {new Date(quote.created_at).toLocaleString("en-KE")}
                        </p>
                        <p className="mt-2 text-sm text-ink-soft">
                          {quote.organisation || "Individual request"}
                          {quote.quantity ? ` · ${quote.quantity}` : ""}
                          {quote.interest ? ` · ${quote.interest}` : ""}
                        </p>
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
                      <div>
                        {transitions.length ? (
                          <label className="flex min-h-11 items-center gap-2 text-sm">
                            <span className="sr-only">Move quote request to next status</span>
                            <select
                              aria-label={`Move quote ${quote.id} to next status`}
                              value=""
                              disabled={busyQuote === quote.id}
                              onChange={(event) => {
                                const next = event.target.value as QuoteStatus;
                                if (next) void changeStatus(quote.id, next);
                              }}
                              className="min-h-11 w-full border border-line bg-paper px-3 text-sm sm:w-auto"
                            >
                              <option value="" disabled>
                                Next step…
                              </option>
                              {transitions.map((status) => (
                                <option key={status} value={status}>
                                  {statusLabels[status]}
                                </option>
                              ))}
                            </select>
                          </label>
                        ) : (
                          <p className="text-sm text-stone">No further status actions</p>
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
                              <dd className="whitespace-pre-wrap">{quote.interest || "Not provided"}</dd>
                            </div>
                            <div>
                              <dt className="text-xs text-stone">Message</dt>
                              <dd className="whitespace-pre-wrap">{quote.message || "Not provided"}</dd>
                            </div>
                            {quote.context ? (
                              <div>
                                <dt className="text-xs text-stone">Configured award details</dt>
                                <dd className="whitespace-pre-wrap">{quote.context}</dd>
                              </div>
                            ) : null}
                          </dl>
                        </section>
                        <section aria-label="Quote request activity">
                          <h3 className="text-sm font-medium">Activity</h3>
                          <ol className="mt-2 grid gap-2 text-xs text-stone">
                            {quote.events.map((event, index) => (
                              <li key={`${event.eventType}-${event.createdAt}-${index}`}>
                                {new Date(event.createdAt).toLocaleString("en-KE")} · {event.actor} ·{" "}
                                {event.eventType}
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
