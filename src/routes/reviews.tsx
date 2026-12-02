import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button, Eyebrow, Field, SelectInput, TextArea, TextInput } from "@/components/ui";
import { useCatalog } from "@/lib/catalog/context";
import { getApprovedCustomerReviews, submitCustomerReview } from "@/lib/reviews/functions";
import type { CustomerReviewInput } from "@/lib/reviews/input";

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
  const [form, setForm] = useState<CustomerReviewInput>({
    productSlug: products[0]?.slug ?? "",
    displayName: "",
    phone: "",
    email: "",
    rating: 5,
    title: "",
    body: "",
  });

  function set<K extends keyof CustomerReviewInput>(key: K, value: CustomerReviewInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      await submitCustomerReview({ data: form });
      setSubmitted(true);
      setForm((current) => ({ ...current, displayName: "", phone: "", email: "", title: "", body: "" }));
      toast.success("Review received for moderation.");
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Your review could not be submitted.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
      <header className="max-w-3xl">
        <Eyebrow>From the award table</Eyebrow>
        <h1 className="mt-2 font-display text-4xl sm:text-5xl">Customer reviews</h1>
        <p className="mt-4 max-w-2xl text-ink-soft">
          What customers thought of the awards they chose. Every submitted review is checked before
          it appears here.
        </p>
      </header>

      <section aria-labelledby="share-review" className="mt-10 border-y border-line py-8">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.8fr)]">
          <div>
            <h2 id="share-review" className="font-display text-2xl">
              Share your experience
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
              Your display name and review may be published after moderation. Your phone and email
              stay private and are only used to limit repeat submissions or match a paid order.
            </p>
            {submitted ? (
              <p role="status" className="mt-5 border border-brass bg-cream p-4 text-sm">
                Thanks for sharing. Your review is waiting for approval and is not public yet.
              </p>
            ) : null}
          </div>
          <form onSubmit={submit} className="grid gap-4">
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
                    className={`inline-flex min-h-11 cursor-pointer items-center gap-2 border px-3 text-sm ${
                      form.rating === rating
                        ? "border-ink bg-ink text-cream"
                        : "border-line bg-cream text-ink"
                    }`}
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
              <Field label="Phone (private)" hint="Used to limit repeat submissions and check paid orders.">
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
            <Button type="submit" className="w-full rounded-lg sm:w-fit" disabled={saving}>
              {saving ? "Sending review…" : "Submit for review"}
            </Button>
          </form>
        </div>
      </section>

      <section aria-labelledby="published-reviews" className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <Eyebrow>Published experiences</Eyebrow>
            <h2 id="published-reviews" className="mt-2 font-display text-3xl">
              Approved reviews
            </h2>
          </div>
          <p className="text-sm text-stone">{reviews.length} shown</p>
        </div>
        {reviews.length ? (
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            {reviews.map((review) => {
              const product = products.find((item) => item.slug === review.productSlug);
              return (
                <li key={review.id} className="border border-line bg-paper p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-4">
                    <p className="text-sm tracking-wide text-brass-deep" aria-label={`${review.rating} out of 5 stars`}>
                      {"★".repeat(review.rating)}
                      <span className="sr-only"> {review.rating} out of 5 stars</span>
                    </p>
                    <span className="border border-line px-2 py-1 text-xs text-ink-soft">
                      {review.isVerifiedPurchase ? "Verified purchase" : "Purchase not verified"}
                    </span>
                  </div>
                  {review.title ? <h3 className="mt-4 font-medium">{review.title}</h3> : null}
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink-soft">
                    {review.body}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs text-stone">
                    <p>
                      {review.displayName} · {product?.name ?? "TouchAwards"}
                    </p>
                    <time dateTime={review.createdAt}>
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
          <p className="mt-5 border border-line bg-paper p-5 text-sm text-ink-soft">
            No reviews have been published yet. Be the first to share your experience.
          </p>
        )}
      </section>
    </div>
  );
}
