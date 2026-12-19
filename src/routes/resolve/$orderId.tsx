import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CheckCircle2,
  HeartHandshake,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getConciergeResolution, submitConciergeResolution } from "@/lib/payments/functions";
import { priceCart } from "@/lib/pricing";
import { kes } from "@/lib/utils";

type ResolutionPayload = Awaited<ReturnType<typeof getConciergeResolution>>;

export const Route = createFileRoute("/resolve/$orderId")({
  validateSearch: (search: Record<string, unknown>) => ({
    token: typeof search.token === "string" ? search.token : "",
    topup: typeof search.topup === "string" ? search.topup : "",
    ref: typeof search.ref === "string" ? search.ref : "",
  }),
  component: ResolveAwardOrderPage,
  head: () => ({
    meta: [
      { title: "Concierge Order Care · TouchAwards" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function ResolveAwardOrderPage() {
  const { orderId } = Route.useParams();
  const { token, topup, ref } = Route.useSearch();

  const [data, setData] = useState<ResolutionPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [selectedSlug, setSelectedSlug] = useState("");
  const [showCatalog, setShowCatalog] = useState(false);
  const [search, setSearch] = useState("");

  const loadData = useCallback(async () => {
    if (!token) {
      setError("Missing security token.");
      setLoading(false);
      return;
    }
    try {
      const res = await getConciergeResolution({ data: { orderId, token } });
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load resolution link.");
    } finally {
      setLoading(false);
    }
  }, [orderId, token]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (topup !== "1" || !ref || !data || data.state.status === "resolved") return;
    let active = true;
    (async () => {
      setSubmitting(true);
      try {
        const res = await submitConciergeResolution({
          data: { orderId, token, action: "confirm_topup", topupRef: ref },
        });
        if (!active) return;
        setData((prev) => (prev ? { ...prev, state: res.state } : prev));
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Could not confirm top-up yet.");
      } finally {
        if (active) setSubmitting(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [topup, ref, data, orderId, token]);

  const allProducts = useMemo(() => {
    if (!data) return [];
    const seen = new Set<string>();
    const list = [...data.suggestedProducts, ...data.catalogProducts];
    return list.filter((p) => {
      if (seen.has(p.slug) || p.slug === data.order.currentSlug) return false;
      seen.add(p.slug);
      return true;
    });
  }, [data]);

  const filteredCatalog = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.catalogProducts.filter(
      (p) =>
        p.slug !== data.order.currentSlug &&
        (!q ||
          p.name.toLowerCase().includes(q) ||
          p.type.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)),
    );
  }, [data, search]);

  const selectedProduct = useMemo(
    () => allProducts.find((p) => p.slug === selectedSlug) ?? null,
    [allProducts, selectedSlug],
  );

  const swapDiffKes = useMemo(() => {
    if (!data || !selectedProduct || !data.order.primaryLine) return 0;
    const priced = priceCart(
      [{ ...data.order.primaryLine, slug: selectedProduct.slug }],
      "",
      allProducts,
    );
    return Math.round(priced.total - data.order.paidItemsKes);
  }, [data, selectedProduct, allProducts]);

  async function handleAction(action: "swap" | "full_refund") {
    setSubmitting(true);
    setError("");
    try {
      const res = await submitConciergeResolution({
        data: {
          orderId,
          token,
          action,
          ...(action === "swap" ? { newSlug: selectedSlug } : {}),
        },
      });
      if ("requiresPayment" in res && res.requiresPayment && res.redirectUrl) {
        window.location.href = res.redirectUrl;
        return;
      }
      setData((prev) => (prev ? { ...prev, state: res.state } : prev));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not process your selection.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper p-6">
        <Loader2 className="size-8 animate-spin text-brass-deep" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper p-6">
        <div className="w-full max-w-md space-y-4 rounded-3xl border border-line bg-white p-8 text-center">
          <HeartHandshake className="mx-auto size-10 text-brass-deep" />
          <h1 className="font-display text-xl font-bold text-ink">Link Unavailable</h1>
          <p className="text-sm text-ink-soft">{error || "We could not find this order link."}</p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-cream"
          >
            Browse Awards <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    );
  }

  if (data.state.status === "resolved") {
    return (
      <div className="min-h-screen bg-paper px-4 py-12">
        <div className="mx-auto max-w-lg space-y-5 rounded-3xl border border-line bg-white p-8 text-center shadow-sm">
          <CheckCircle2 className="mx-auto size-12 text-emerald-700" />
          <h1 className="font-display text-2xl font-bold text-ink">
            All Set, {data.order.senderFirstName}
          </h1>
          <p className="text-sm leading-relaxed text-ink-soft">{data.state.summary}</p>
          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <Link
              to="/orders/$orderId"
              params={{ orderId: data.order.id }}
              search={{ reference: data.order.paymentReference }}
              className="inline-flex flex-1 items-center justify-center rounded-full bg-ink px-5 py-3 text-sm font-semibold text-cream"
            >
              Track Order
            </Link>
            <Link
              to="/shop"
              className="inline-flex flex-1 items-center justify-center rounded-full border border-line px-5 py-3 text-sm font-semibold text-ink"
            >
              Browse Shop
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper px-4 py-8 pb-20">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="space-y-4 rounded-3xl bg-ink p-6 text-cream shadow-lg sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#f2d58e]">
            <HeartHandshake className="size-3.5" />
            TouchAwards Concierge Care · Order #{data.order.id.slice(0, 8)}
          </div>
          <h1 className="font-display text-2xl font-bold leading-tight sm:text-3xl">
            Let&apos;s keep your ceremony on schedule, {data.order.senderFirstName}
          </h1>
          <p className="text-sm leading-relaxed text-cream/85">{data.state.reason}</p>

          {data.state.complimentaryTouch ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-brass/40 bg-brass/15 px-4 py-3 text-xs text-[#f2d58e]">
              <Sparkles className="mt-0.5 size-4 shrink-0" />
              <span>
                <strong>On the house:</strong> {data.state.complimentaryTouch}
              </span>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="rounded-2xl border border-white/10 bg-white/8 px-4 py-3">
              <p className="text-[11px] uppercase tracking-wider text-cream/65">Award Credit</p>
              <p className="text-lg font-bold">{kes(data.order.paidItemsKes)}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/8 px-4 py-3">
              <p className="text-[11px] uppercase tracking-wider text-cream/65">Delivery</p>
              <p className="text-lg font-bold text-emerald-300">
                {data.order.deliveryFeeKes > 0
                  ? `${kes(data.order.deliveryFeeKes)} Paid`
                  : "Covered"}
              </p>
            </div>
          </div>
        </div>

        {error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
            {error}
          </div>
        ) : null}

        {data.suggestedProducts.length > 0 ? (
          <section className="space-y-4 rounded-3xl border border-line bg-white p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-ink">
              1. Ready-to-engrave replacement awards
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {data.suggestedProducts.map((item) => (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => setSelectedSlug(item.slug)}
                  className={`flex items-center gap-3.5 rounded-2xl border p-3 text-left transition-all ${
                    selectedSlug === item.slug
                      ? "border-brass bg-brass/10 ring-2 ring-brass/30"
                      : "border-line hover:border-brass/60"
                  }`}
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="size-16 shrink-0 rounded-xl bg-paper object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-semibold text-ink">{item.name}</p>
                    <p className="mt-1 text-xs font-bold text-brass-deep">
                      From {kes(item.prices[0])}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {data.state.allowBrowseAll ? (
          <section className="space-y-4 rounded-3xl border border-line bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-ink">
                {data.suggestedProducts.length > 0
                  ? "2. Or pick any award from our catalog"
                  : "1. Pick a replacement award"}
              </h2>
              <button
                type="button"
                onClick={() => setShowCatalog((v) => !v)}
                className="rounded-full bg-paper px-4 py-2 text-xs font-bold text-ink hover:bg-line/40"
              >
                {showCatalog ? "Hide" : "Browse Catalog"}
              </button>
            </div>
            {(showCatalog || data.suggestedProducts.length === 0) && (
              <div className="space-y-3">
                <div className="relative">
                  <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-stone" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search crystal trophies, plaques, medals..."
                    className="w-full rounded-xl border border-line bg-paper py-2.5 pl-10 pr-4 text-sm focus:border-brass focus:outline-none"
                  />
                </div>
                <div className="grid max-h-80 grid-cols-1 gap-2.5 overflow-y-auto sm:grid-cols-2">
                  {filteredCatalog.map((item) => (
                    <button
                      key={item.slug}
                      type="button"
                      onClick={() => setSelectedSlug(item.slug)}
                      className={`flex items-center gap-3 rounded-xl border p-2.5 text-left ${
                        selectedSlug === item.slug
                          ? "border-brass bg-brass/10 ring-2 ring-brass/30"
                          : "border-line hover:border-brass/60"
                      }`}
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="size-12 shrink-0 rounded-lg bg-paper object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-ink">{item.name}</p>
                        <p className="text-xs font-bold text-brass-deep">
                          {kes(item.prices[0])}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        ) : null}

        {selectedProduct ? (
          <section className="space-y-4 rounded-3xl border-2 border-brass bg-white p-5 shadow-md sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-brass-deep">
                  Selected Replacement ({data.order.currentQty} pcs)
                </p>
                <h3 className="font-display text-lg font-bold text-ink">
                  {selectedProduct.name}
                </h3>
              </div>
              <span className="text-sm font-bold text-ink">
                {swapDiffKes === 0
                  ? "Even swap"
                  : swapDiffKes > 0
                  ? `+${kes(swapDiffKes)} top-up`
                  : `${kes(Math.abs(swapDiffKes))} refund`}
              </span>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleAction("swap")}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink py-3.5 text-sm font-bold text-cream hover:opacity-95 disabled:opacity-50"
            >
              {submitting ? <Loader2 className="size-4 animate-spin" /> : null}
              {swapDiffKes > 0
                ? `Pay ${kes(swapDiffKes)} Difference & Confirm Swap`
                : "Confirm Award Swap"}
            </button>
          </section>
        ) : null}

        <section className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-line bg-white p-5 sm:p-6">
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Prefer a full refund instead?
            </h2>
            <p className="text-xs text-ink-soft">
              100% of your payment ({kes(data.order.paidTotalKes)}) returned via Paystack.
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleAction("full_refund")}
            className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-4 py-2.5 text-xs font-bold text-ink hover:border-red-300 hover:bg-red-50"
          >
            <RotateCcw className="size-3.5" />
            Request Full Refund
          </button>
        </section>
      </div>
    </div>
  );
}
