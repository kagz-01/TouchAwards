import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button, Eyebrow } from "@/components/ui";
import {
  listAdminQuoteRequests,
  saveAdminQuoteOffer,
  setAdminQuoteStatus,
} from "@/lib/payments/admin-functions";
import { nextQuoteStatuses, type QuoteStatus } from "@/lib/quotes/input";
import { cn, kes } from "@/lib/utils";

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

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Operations · bulk & bespoke</Eyebrow>
          <h1 className="mt-2 font-display text-4xl">Quote requests</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-soft">
            Requests submitted through the website are saved here for follow-up. Moving a request
            through the queue records an admin event. Prepare a priced offer here, then review and
            send it through WhatsApp or email.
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
          <section
            aria-label="Quote queue summary"
            className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-5"
          >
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
            <div
              className="mt-3 flex flex-wrap gap-2"
              role="group"
              aria-label="Filter quote status"
            >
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
                const latestOffer = quote.offers[quote.offers.length - 1];
                const offerDraft = offerDrafts[quote.id] ?? {
                  totalKes: latestOffer ? String(latestOffer.totalKes) : "",
                  notes: latestOffer?.notes ?? "",
                  validUntil: latestOffer?.validUntil ?? "",
                };
                const offerText = latestOffer ? quoteMessage(quote, latestOffer) : "";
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
