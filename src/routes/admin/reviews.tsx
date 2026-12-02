import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  AdminErrorBanner,
  AdminPageHeader,
  AdminSegmentedFilter,
} from "@/components/admin-ui";
import { Button } from "@/components/ui";
import {
  listAdminCustomerReviews,
  moderateAdminCustomerReview,
} from "@/lib/reviews/functions";
import type { CustomerReviewStatus } from "@/lib/reviews/input";

type ReviewFilter = "all" | CustomerReviewStatus;
type AdminReview = Awaited<ReturnType<typeof listAdminCustomerReviews>>[number];

const filters: { id: ReviewFilter; label: string }[] = [
  { id: "all", label: "All reviews" },
  { id: "pending", label: "Needs review" },
  { id: "approved", label: "Published" },
  { id: "rejected", label: "Not published" },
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
    <div className="grid gap-5">
      <AdminPageHeader
        eyebrow="Customer experience · moderation"
        title="Customer reviews"
        subtitle="Reviews stay private until approved. Only approved reviews appear on the public reviews page."
        onRefresh={() => void refresh()}
        refreshing={loading}
      />

      <AdminSegmentedFilter
        label="Filter reviews"
        options={filters}
        value={filter}
        onChange={setFilter}
      />

      <AdminErrorBanner error={error} />

      {loading ? <p className="text-sm text-stone">Loading customer reviews…</p> : null}

      {!loading && !error ? (
        reviews.length ? (
          <ul className="grid gap-4">
            {reviews.map((review) => (
              <li
                key={review.id}
                className="rounded-2xl border border-line bg-cream p-5 shadow-[var(--shadow-border)] sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm tracking-wide text-brass-deep">
                        {"★".repeat(review.rating)}
                        <span className="sr-only">{review.rating} out of 5 stars</span>
                      </p>
                      <span className="rounded-full border border-line bg-paper px-2.5 py-0.5 text-xs text-ink-soft">
                        {statusLabels[review.status]}
                      </span>
                      <span className="rounded-full border border-line bg-paper px-2.5 py-0.5 text-xs text-ink-soft">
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
                        className="rounded-xl"
                        disabled={busyReview === review.id}
                        onClick={() => void moderate(review.id, "approved")}
                      >
                        Approve
                      </Button>
                    ) : null}
                    {review.status !== "rejected" ? (
                      <Button
                        variant="ghost"
                        className="rounded-xl"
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
          <p className="rounded-2xl border border-line bg-cream p-6 text-sm text-ink-soft">
            No reviews in this view.
          </p>
        )
      ) : null}
    </div>
  );
}
