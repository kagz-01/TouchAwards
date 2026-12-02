import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button, Eyebrow } from "@/components/ui";
import {
  listAdminCustomerReviews,
  moderateAdminCustomerReview,
} from "@/lib/reviews/functions";
import type { CustomerReviewStatus } from "@/lib/reviews/input";

type ReviewFilter = "all" | CustomerReviewStatus;
type AdminReview = Awaited<ReturnType<typeof listAdminCustomerReviews>>[number];

const filters: { value: ReviewFilter; label: string }[] = [
  { value: "all", label: "All reviews" },
  { value: "pending", label: "Needs review" },
  { value: "approved", label: "Published" },
  { value: "rejected", label: "Not published" },
];

const statusLabels: Record<CustomerReviewStatus, string> = {
  pending: "Needs review",
  approved: "Published",
  rejected: "Not published",
};

export const Route = createFileRoute("/admin/reviews")({
  component: AdminReviewsPage,
  head: () => ({
    meta: [
      { title: "Customer reviews · TouchAwards Desk" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function AdminReviewsPage() {
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [filter, setFilter] = useState<ReviewFilter>("pending");
  const [loading, setLoading] = useState(true);
  const [busyReview, setBusyReview] = useState("");
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setReviews(await listAdminCustomerReviews({ data: { status: filter } }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Customer reviews could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function moderate(reviewId: string, status: "approved" | "rejected") {
    setBusyReview(reviewId);
    try {
      await moderateAdminCustomerReview({ data: { reviewId, status } });
      toast.success(status === "approved" ? "Review published." : "Review marked not published.");
      await refresh();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Review moderation failed.");
    } finally {
      setBusyReview("");
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Customer experience · moderation</Eyebrow>
          <h1 className="mt-2 font-display text-4xl">Customer reviews</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-soft">
            Reviews stay private until approved. Only approved reviews appear on the public reviews
            page; contact details are not shown in this workspace.
          </p>
        </div>
        <Button variant="ghost" onClick={() => void refresh()} disabled={loading}>
          Refresh
        </Button>
      </div>

      <div className="mt-7 flex flex-wrap gap-2" role="group" aria-label="Filter reviews">
        {filters.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={filter === item.value}
            onClick={() => setFilter(item.value)}
            className={`min-h-11 border px-3 text-sm transition-colors ${
              filter === item.value
                ? "border-ink bg-ink text-cream"
                : "border-line bg-cream text-ink-soft hover:border-brass"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? <p className="mt-8 text-sm text-stone">Loading customer reviews…</p> : null}
      {error ? (
        <p role="alert" className="mt-8 border border-brass bg-cream p-4 text-sm">
          {error}
          {error.includes("authorized admin") ||
          error.includes("not allowed") ||
          error.includes("Unauthorized") ||
          error.includes("Auth is disabled")
            ? " Sign in with an account on the ADMIN_EMAILS allowlist."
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
        reviews.length ? (
          <ul className="mt-6 grid gap-4">
            {reviews.map((review) => (
              <li key={review.id} className="border border-line bg-paper p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm tracking-wide text-brass-deep">
                        {"★".repeat(review.rating)}
                        <span className="sr-only">{review.rating} out of 5 stars</span>
                      </p>
                      <span className="border border-line px-2 py-1 text-xs text-ink-soft">
                        {statusLabels[review.status]}
                      </span>
                      <span className="border border-line px-2 py-1 text-xs text-ink-soft">
                        {review.isVerifiedPurchase ? "Verified purchase" : "Purchase not verified"}
                      </span>
                    </div>
                    {review.title ? <h2 className="mt-3 font-medium">{review.title}</h2> : null}
                    <p className="mt-1 text-xs text-stone">
                      {review.displayName} · {review.productSlug} ·{" "}
                      <time dateTime={review.createdAt}>
                        {new Intl.DateTimeFormat("en-KE", { dateStyle: "medium" }).format(
                          new Date(review.createdAt),
                        )}
                      </time>
                    </p>
                    <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-ink-soft">
                      {review.body}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {review.status !== "approved" ? (
                      <Button
                        className="rounded-lg"
                        disabled={busyReview === review.id}
                        onClick={() => void moderate(review.id, "approved")}
                      >
                        Approve
                      </Button>
                    ) : null}
                    {review.status !== "rejected" ? (
                      <Button
                        variant="ghost"
                        className="rounded-lg"
                        disabled={busyReview === review.id}
                        onClick={() => void moderate(review.id, "rejected")}
                      >
                        Do not publish
                      </Button>
                    ) : null}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 border border-line bg-paper p-5 text-sm text-ink-soft">
            No reviews in this view.
          </p>
        )
      ) : null}
    </div>
  );
}
