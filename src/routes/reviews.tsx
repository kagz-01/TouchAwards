import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, Sparkles, Star } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  BackLink,
  Button,
  Eyebrow,
  Field,
  SelectInput,
  TextArea,
  TextInput,
} from "@/components/ui";
import { useCatalog } from "@/lib/catalog/context";
import { getApprovedCustomerReviews, submitCustomerReview } from "@/lib/reviews/functions";
import type { CustomerReviewInput } from "@/lib/reviews/input";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/reviews")({
  loader: () => getApprovedCustomerReviews({ data: {} }),
  component: CustomerReviewsPage,
  head: () => ({
    meta: [
      { title: "Customer reviews | TouchAwards" },
      {
        name: "description",
        content:
          "Read customer experiences with TouchAwards trophies and awards, or share your own review.",
      },
    ],
  }),
});

function CustomerReviewsPage() {
  const reviews = Route.useLoaderData();
  const { products } = useCatalog();
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filterMode, setFilterMode] = useState<"all" | "verified" | "5star">("all");
  const [form, setForm] = useState<CustomerReviewInput>({
    productSlug: products[0]?.slug ?? "",
    displayName: "",
    phone: "",
    email: "",
    rating: 5,
    title: "",
    body: "",
  });

  const stats = useMemo(() => {
    const count = reviews.length;
    const avg = count ? (reviews.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(1) : null;
    const verifiedCount = reviews.filter((r) => r.isVerifiedPurchase).length;
    return { count, avg, verifiedCount };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    if (filterMode === "verified") return reviews.filter((r) => r.isVerifiedPurchase);
    if (filterMode === "5star") return reviews.filter((r) => r.rating === 5);
    return reviews;
  }, [reviews, filterMode]);

  function set<K extends keyof CustomerReviewInput>(key: K, value: CustomerReviewInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      await submitCustomerReview({ data: form });
      setSubmitted(true);
      setForm((current) => ({
        ...current,
        displayName: "",
        phone: "",
        email: "",
        title: "",
        body: "",
      }));
      toast.success("Review received for moderation.");
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Your review could not be submitted.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <section className="hero-obsidian-stage relative overflow-hidden border-b border-[#e5bf68]/20 px-4 py-10 sm:px-6 sm:py-14">
        <div
          className="hero-obsidian-grid pointer-events-none absolute inset-0 opacity-45"
          aria-hidden="true"
        />
        <div className="relative z-10 mx-auto flex max-w-6xl flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <div className="mb-4">
              <BackLink
                to="/shop"
                label="Back to shop"
                className="border-white/25 bg-white/10 text-[#fff8eb] hover:border-[#e5bf68]"
              />
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#e5bf68]/30 bg-white/5 px-3 py-1 font-mono text-[11px] tracking-[0.16em] text-[#f2d58e] uppercase">
              <Sparkles className="size-3.5" aria-hidden="true" />
              <span>From the award table · Moderated feedback</span>
            </div>
            <h1 className="mt-3 font-display text-3xl text-[#fff8eb] sm:text-5xl">
              Customer reviews &amp; ceremony notes
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#fff8eb]/80 sm:text-base">
              What organisers, schools, and teams shared after unboxing their awards. Every
              submission is checked before publication.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="rounded-2xl border border-white/18 bg-white/6 px-4 py-3 text-[#fff8eb] backdrop-blur-sm">
              <p className="font-mono text-[10px] tracking-wider text-[#f2d58e] uppercase">
                Average score
              </p>
              <p className="mt-1 flex items-center gap-1.5 font-display text-2xl tabular-nums">
                <Star className="size-5 fill-[#e5bf68] text-[#e5bf68]" aria-hidden="true" />
                {stats.avg ? `${stats.avg} / 5` : "—"}
              </p>
            </div>
            <div className="rounded-2xl border border-white/18 bg-white/6 px-4 py-3 text-[#fff8eb] backdrop-blur-sm">
              <p className="font-mono text-[10px] tracking-wider text-[#f2d58e] uppercase">
                Published
              </p>
              <p className="mt-1 font-display text-2xl tabular-nums">
                {stats.count}{" "}
                <span className="font-mono text-xs text-[#fff8eb]/70">
                  ({stats.verifiedCount} verified)
                </span>
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
        <section aria-labelledby="share-review" className="border-b border-line pb-10">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.9fr)]">
            <div>
              <Eyebrow>Leave a note</Eyebrow>
              <h2 id="share-review" className="mt-2 font-display text-2xl sm:text-3xl">
                Share your experience
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
                Your display name and review may be published after moderation. Your phone and email
                stay private and are only used to limit repeat submissions or match a paid order.
              </p>
              {submitted ? (
                <p
                  role="status"
                  className="mt-5 rounded-xl border border-brass bg-cream p-4 text-sm shadow-xs"
                >
                  Thanks for sharing. Your review is waiting for approval and is not public yet.
                </p>
              ) : null}
            </div>
            <form
              onSubmit={submit}
              className="grid gap-4 rounded-2xl border border-line bg-cream p-5 shadow-(--shadow-border)"
            >
              <Field label="Award or trophy">
                <SelectInput
                  required
                  value={form.productSlug}
                  onChange={(event) => set("productSlug", event.target.value)}
                  className="rounded-lg"
                >
                  {products.map((product) => (
                    <option key={product.slug} value={product.slug}>
                      {product.name}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <fieldset>
                <legend className="mb-1.5 text-sm text-ink-soft">Your rating</legend>
                <div className="flex flex-wrap gap-2">
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <label
                      key={rating}
                      className={cn(
                        "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3 text-sm transition-colors",
                        form.rating === rating
                          ? "border-ink bg-ink text-cream"
                          : "border-line bg-paper text-ink hover:border-brass",
                      )}
                    >
                      <input
                        type="radio"
                        name="rating"
                        value={rating}
                        checked={form.rating === rating}
                        onChange={() => set("rating", rating)}
                        className="accent-brass"
                      />
                      {rating} {rating === 1 ? "star" : "stars"}
                    </label>
                  ))}
                </div>
              </fieldset>
              <Field label="Name to display">
                <TextInput
                  required
                  maxLength={80}
                  autoComplete="name"
                  value={form.displayName}
                  onChange={(event) => set("displayName", event.target.value)}
                  className="rounded-lg"
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Phone (private)"
                  hint="Used to limit repeat submissions and check paid orders."
                >
                  <TextInput
                    required
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={form.phone}
                    onChange={(event) => set("phone", event.target.value)}
                    className="rounded-lg"
                  />
                </Field>
                <Field label="Email (private, optional)">
                  <TextInput
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={(event) => set("email", event.target.value)}
                    className="rounded-lg"
                  />
                </Field>
              </div>
              <Field label="Headline (optional)">
                <TextInput
                  maxLength={120}
                  value={form.title}
                  onChange={(event) => set("title", event.target.value)}
                  className="rounded-lg"
                />
              </Field>
              <Field label="Your review" hint="20 to 2,000 characters">
                <TextArea
                  required
                  minLength={20}
                  maxLength={2000}
                  value={form.body}
                  onChange={(event) => set("body", event.target.value)}
                  className="rounded-lg"
                />
              </Field>
              <Button type="submit" className="w-full rounded-xl sm:w-fit" disabled={saving}>
                {saving ? "Sending review…" : "Submit for review"}
              </Button>
            </form>
          </div>
        </section>

        <section aria-labelledby="published-reviews" className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Eyebrow>Published experiences</Eyebrow>
              <h2 id="published-reviews" className="mt-2 font-display text-3xl">
                Approved reviews
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {[
                ["all", `All (${reviews.length})`],
                ["verified", `Verified (${stats.verifiedCount})`],
                ["5star", "5 Stars"],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilterMode(id as typeof filterMode)}
                  aria-pressed={filterMode === id}
                  className={cn(
                    "min-h-10 rounded-full border px-3.5 text-xs font-medium transition-colors",
                    filterMode === id
                      ? "border-ink bg-ink text-cream"
                      : "border-line bg-cream text-ink hover:border-brass",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {filteredReviews.length ? (
            <ul className="mt-6 grid gap-4 md:grid-cols-2">
              {filteredReviews.map((review) => {
                const product = products.find((item) => item.slug === review.productSlug);
                return (
                  <li
                    key={review.id}
                    className="spotlight-card flex flex-col rounded-2xl border border-line bg-cream p-5 shadow-(--shadow-border) sm:p-6"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <p
                        className="text-sm tracking-wide text-brass-deep"
                        aria-label={`${review.rating} out of 5 stars`}
                      >
                        {"★".repeat(review.rating)}
                        <span className="sr-only"> {review.rating} out of 5 stars</span>
                      </p>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px]",
                          review.isVerifiedPurchase
                            ? "border-brass/50 bg-paper-deep text-brass-deep"
                            : "border-line bg-paper text-stone",
                        )}
                      >
                        {review.isVerifiedPurchase ? (
                          <ShieldCheck className="size-3" aria-hidden="true" />
                        ) : null}
                        {review.isVerifiedPurchase ? "Verified purchase" : "Reader review"}
                      </span>
                    </div>
                    {review.title ? (
                      <h3 className="mt-4 font-display text-xl text-ink">{review.title}</h3>
                    ) : null}
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink-soft">
                      {review.body}
                    </p>
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 mt-5 text-xs text-stone">
                      <p className="font-medium text-ink">
                        {review.displayName} ·{" "}
                        {product ? (
                          <Link
                            to="/shop/$slug"
                            params={{ slug: product.slug }}
                            className="text-brass-deep underline underline-offset-4"
                          >
                            {product.name}
                          </Link>
                        ) : (
                          "TouchAwards"
                        )}
                      </p>
                      <time dateTime={review.createdAt} className="font-mono">
                        {new Intl.DateTimeFormat("en-KE", { dateStyle: "medium" }).format(
                          new Date(review.createdAt),
                        )}
                      </time>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-5 rounded-2xl border border-line bg-cream p-6 text-sm text-ink-soft">
              {reviews.length
                ? "No reviews match this filter yet."
                : "No reviews have been published yet. Be the first to share your experience."}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
