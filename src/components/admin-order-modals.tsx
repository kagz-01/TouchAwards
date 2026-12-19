import {
  Check,
  Copy,
  FileCheck2,
  HeartHandshake,
  Loader2,
  MessageCircle,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AdminImageUploader } from "@/components/admin-image-uploader";
import type { Product } from "@/lib/catalog";
import {
  reconcileAdminOrder,
  reverseAdminOrder,
  saveAdminConciergeOffer,
} from "@/lib/payments/admin-functions";
import { kes } from "@/lib/utils";

function cleanWaPhone(phone: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = `254${digits.slice(1)}`;
  return digits;
}

export function AdminReversalModal({
  order,
  initialMode,
  onClose,
  onDone,
}: {
  order: {
    id: string;
    totalKes: number;
    amountPaidKes: number;
    paymentStatus: string;
    customerName: string;
  };
  initialMode: "cancelled" | "refunded";
  onClose: () => void;
  onDone: () => Promise<void>;
}) {
  const paidKes = order.amountPaidKes || order.totalKes;
  const isPaid = order.paymentStatus === "success";
  const [mode, setMode] = useState<"cancelled" | "refunded">(
    initialMode === "refunded" && isPaid ? "refunded" : "cancelled",
  );
  const [refundViaPaystack, setRefundViaPaystack] = useState(initialMode === "refunded" && isPaid);
  const [refundAmountKes, setRefundAmountKes] = useState(String(paidKes));
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const parsedAmt = Number(refundAmountKes);
      const shouldRefund =
        isPaid && (mode === "refunded" || (mode === "cancelled" && refundViaPaystack));
      const res = await reverseAdminOrder({
        data: {
          orderId: order.id,
          status: mode,
          reason: reason.trim(),
          issueRefund: shouldRefund,
          ...(shouldRefund && Number.isFinite(parsedAmt) && parsedAmt > 0
            ? { refundAmountKes: Math.round(parsedAmt) }
            : {}),
        },
      });
      if (shouldRefund) {
        toast.success(res.refundMessage || "Refund submitted.");
      } else {
        toast.success("Order cancelled (no Paystack refund triggered).");
      }
      await onDone();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not reverse order.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-4 rounded-2xl border border-line bg-cream p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-stone">
              Order #{order.id.slice(0, 8)} · {order.customerName}
            </p>
            <h3 className="font-display text-lg font-bold text-ink">
              {mode === "refunded" ? "Confirm Paystack Refund" : "Cancel Order"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-stone hover:bg-paper"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setMode("cancelled");
              setRefundViaPaystack(false);
            }}
            className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
              mode === "cancelled"
                ? "border-ink bg-ink text-cream"
                : "border-line bg-paper text-ink"
            }`}
          >
            Cancel Order
          </button>
          {isPaid ? (
            <button
              type="button"
              onClick={() => {
                setMode("refunded");
                setRefundViaPaystack(true);
              }}
              className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                mode === "refunded"
                  ? "border-amber-700 bg-amber-700 text-white"
                  : "border-line bg-paper text-ink"
              }`}
            >
              Mark Refunded
            </button>
          ) : null}
        </div>

        {mode === "cancelled" && isPaid ? (
          <div className="space-y-2">
            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-line bg-paper p-3 text-xs">
              <input
                type="radio"
                checked={!refundViaPaystack}
                onChange={() => setRefundViaPaystack(false)}
                className="mt-0.5"
              />
              <span>
                <strong className="block text-ink">Cancel only (no Paystack refund)</strong>
                <span className="text-stone">Use if settling offline or keeping store credit.</span>
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50/70 p-3 text-xs">
              <input
                type="radio"
                checked={refundViaPaystack}
                onChange={() => setRefundViaPaystack(true)}
                className="mt-0.5"
              />
              <span>
                <strong className="block text-amber-950">
                  Cancel &amp; refund via Paystack
                </strong>
                <span className="text-amber-800">
                  Supports full ({kes(paidKes)}) or partial refund.
                </span>
              </span>
            </label>
          </div>
        ) : null}

        {isPaid && (mode === "refunded" || refundViaPaystack) ? (
          <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs">
            <div className="flex items-center justify-between gap-3">
              <label className="font-bold text-amber-950">Refund Amount (KES)</label>
              <input
                type="number"
                min={1}
                max={paidKes}
                value={refundAmountKes}
                onChange={(e) => setRefundAmountKes(e.target.value)}
                className="w-32 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-right font-bold text-ink"
              />
            </div>
            <p className="text-[11px] text-amber-900">
              Original paid amount: {kes(paidKes)}. Reduce to issue a partial refund.
            </p>
          </div>
        ) : null}

        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone">
            Reason / Note
          </label>
          <textarea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Client postponed ceremony / blank out of stock"
            className="w-full rounded-xl border border-line bg-paper p-2.5 text-xs text-ink"
          />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-line px-4 py-2 text-xs font-semibold text-ink"
          >
            Keep Order
          </button>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
          >
            {busy ? <Loader2 className="size-3.5 animate-spin" /> : <RotateCcw className="size-3.5" />}
            {mode === "cancelled" && !refundViaPaystack
              ? "Confirm Cancel Only"
              : `Confirm Refund (${kes(Number(refundAmountKes) || 0)})`}
          </button>
        </div>
      </form>
    </div>
  );
}

export function AdminReconcileModal({
  order,
  onClose,
  onDone,
}: {
  order: {
    id: string;
    fulfillmentStatus: string;
    paymentStatus: string;
    totalKes: number;
  };
  onClose: () => void;
  onDone: () => Promise<void>;
}) {
  const [toFulfillmentStatus, setToFulfillmentStatus] = useState<
    | "awaiting_payment"
    | "proof"
    | "change"
    | "approved"
    | "production"
    | "check"
    | "out"
    | "delivered"
    | "cancelled"
    | "refunded"
  >(order.paymentStatus !== "success" ? "proof" : "refunded");
  const [paymentMethod, setPaymentMethod] = useState<
    "mpesa_manual" | "paystack" | "bank_transfer" | "cash" | "other"
  >("mpesa_manual");
  const [amountKes, setAmountKes] = useState(String(order.totalKes || 0));
  const [proofReference, setProofReference] = useState("");
  const [proofUrl, setProofUrl] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (proofReference.trim().length < 2) {
      toast.error("Enter a transaction / M-Pesa / Bank proof reference.");
      return;
    }
    setBusy(true);
    try {
      await reconcileAdminOrder({
        data: {
          orderId: order.id,
          toFulfillmentStatus,
          paymentMethod,
          amountKes: Math.max(0, Math.round(Number(amountKes) || 0)),
          proofReference: proofReference.trim(),
          proofUrl,
          note: note.trim(),
        },
      });
      toast.success(`Order converted to ${toFulfillmentStatus} and recorded with proof.`);
      await onDone();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not reconcile order.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <form
        onSubmit={handleSubmit}
        className="max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-line bg-cream p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-brass-deep">
              <FileCheck2 className="size-3.5" />
              Audit-Logged Conversion · #{order.id.slice(0, 8)}
            </p>
            <h3 className="font-display text-lg font-bold text-ink">
              Convert Status with Proof
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-stone hover:bg-paper"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </div>

        <p className="rounded-xl border border-line bg-paper p-3 text-xs text-ink-soft">
          Converts from <strong>{order.fulfillmentStatus}</strong> ({order.paymentStatus}) without
          triggering Paystack. Logged permanently in order events.
        </p>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone">
              Convert To Status
            </label>
            <select
              value={toFulfillmentStatus}
              onChange={(e) =>
                setToFulfillmentStatus(e.target.value as typeof toFulfillmentStatus)
              }
              className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs font-semibold text-ink"
            >
              <option value="refunded">Refunded (Settled)</option>
              <option value="proof">Paid · Proof Review</option>
              <option value="approved">Paid · Approved</option>
              <option value="production">In Production</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone">
              Amount (KES)
            </label>
            <input
              type="number"
              min={0}
              value={amountKes}
              onChange={(e) => setAmountKes(e.target.value)}
              className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs font-semibold text-ink"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone">
            Settlement Method
          </label>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value as typeof paymentMethod)}
            className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs font-semibold text-ink"
          >
            <option value="mpesa_manual">M-Pesa (Manual / Till / Send Money)</option>
            <option value="paystack">Paystack Dashboard</option>
            <option value="bank_transfer">Bank Transfer</option>
            <option value="cash">Cash</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone">
            Transaction / Proof Reference *
          </label>
          <input
            type="text"
            required
            value={proofReference}
            onChange={(e) => setProofReference(e.target.value)}
            placeholder="e.g. UA82K9X12M or Paystack Refund ID"
            className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone">
            Proof Screenshot (optional)
          </label>
          <AdminImageUploader
            primaryUrl={proofUrl}
            galleryUrls={proofUrl ? [proofUrl] : []}
            onChange={(url) => setProofUrl(url)}
            folder="products"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone">
            Audit Note
          </label>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Manual M-Pesa refund sent after Paystack balance shortage."
            className="w-full rounded-xl border border-line bg-paper p-2.5 text-xs text-ink"
          />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-line px-4 py-2 text-xs font-semibold text-ink"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-cream disabled:opacity-50"
          >
            {busy ? <Loader2 className="size-3.5 animate-spin" /> : null}
            Save Proof &amp; Convert
          </button>
        </div>
      </form>
    </div>
  );
}

export function AdminConciergeSwapModal({
  order,
  products,
  onClose,
}: {
  order: {
    id: string;
    customerName: string;
    customerPhone: string;
  };
  products: Product[];
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const [reason, setReason] = useState(
    `We're preparing your TouchAwards order! One of your selected award blanks just ran out of workshop stock, and we want to make sure your ceremony stays on schedule.`,
  );
  const [complimentaryTouch, setComplimentaryTouch] = useState(
    "Complimentary rush engraving & velvet presentation box upgrade on the house",
  );
  const [allowBrowseAll, setAllowBrowseAll] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resolveUrl, setResolveUrl] = useState("");
  const [copied, setCopied] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.type.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q),
      )
      .slice(0, 24);
  }, [products, search]);

  function toggleSlug(slug: string) {
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : prev.length < 4 ? [...prev, slug] : prev,
    );
  }

  async function handleGenerate() {
    setSaving(true);
    try {
      const res = await saveAdminConciergeOffer({
        data: {
          orderId: order.id,
          reason: reason.trim(),
          suggestedSlugs: selectedSlugs,
          complimentaryTouch: complimentaryTouch.trim(),
          allowBrowseAll,
        },
      });
      setResolveUrl(res.resolveUrl);
      toast.success("Concierge swap link generated!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not generate link.");
    } finally {
      setSaving(false);
    }
  }

  const waHref = resolveUrl
    ? `https://wa.me/${cleanWaPhone(order.customerPhone)}?text=${encodeURIComponent(
        `Hello ${order.customerName.split(" ")[0]}, quick update from TouchAwards on order #${order.id.slice(0, 8)}.\n\n${reason}\n\nPick an instant replacement, top up, or request a full refund here:\n${resolveUrl}`,
      )}`
    : "";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-2xl border border-line bg-cream p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brass-deep">
              <HeartHandshake className="size-3.5" />
              Concierge Blank Rescue · #{order.id.slice(0, 8)}
            </p>
            <h3 className="font-display text-lg font-bold text-ink">
              Blank Unavailable? Offer Replacement Swap
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-stone hover:bg-paper"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-stone">
            Warm message to {order.customerName}
          </label>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-xl border border-line bg-paper p-2.5 text-xs text-ink"
          />
        </div>

        <div>
          <label className="mb-1 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-stone">
            <Sparkles className="size-3 text-brass-deep" />
            Free Care Upgrade (optional)
          </label>
          <input
            type="text"
            value={complimentaryTouch}
            onChange={(e) => setComplimentaryTouch(e.target.value)}
            className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-bold uppercase tracking-wider text-stone">
              Suggested Awards ({selectedSlugs.length}/4)
            </label>
            <label className="flex cursor-pointer items-center gap-1.5 text-xs text-ink-soft">
              <input
                type="checkbox"
                checked={allowBrowseAll}
                onChange={(e) => setAllowBrowseAll(e.target.checked)}
              />
              Allow browsing full catalog
            </label>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-stone" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search awards..."
              className="w-full rounded-xl border border-line bg-paper py-2 pl-8 pr-3 text-xs text-ink"
            />
          </div>
          <div className="grid max-h-44 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
            {filtered.map((p) => {
              const picked = selectedSlugs.includes(p.slug);
              return (
                <button
                  key={p.slug}
                  type="button"
                  onClick={() => toggleSlug(p.slug)}
                  className={`flex items-center gap-2.5 rounded-xl border p-2 text-left ${
                    picked ? "border-brass bg-brass/10 ring-1 ring-brass" : "border-line bg-paper"
                  }`}
                >
                  <img src={p.image} alt={p.name} className="size-10 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-ink">{p.name}</p>
                    <p className="text-[11px] font-bold text-brass-deep">{kes(p.prices[0])}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {resolveUrl ? (
          <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
            <p className="text-xs font-bold text-emerald-950">Concierge Link Ready!</p>
            <p className="break-all rounded-lg border border-emerald-200 bg-white p-2 font-mono text-[11px] text-emerald-900">
              {resolveUrl}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(resolveUrl);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 py-1.5 text-xs font-bold text-emerald-900"
              >
                {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {copied ? "Copied!" : "Copy Link"}
              </button>
              {order.customerPhone ? (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white"
                >
                  <MessageCircle className="size-3.5" />
                  Send via WhatsApp
                </a>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-line px-4 py-2 text-xs font-semibold text-ink"
          >
            Close
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleGenerate()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-cream disabled:opacity-50"
          >
            {saving ? <Loader2 className="size-3.5 animate-spin" /> : null}
            {resolveUrl ? "Update Link" : "Generate Concierge Link"}
          </button>
        </div>
      </div>
    </div>
  );
}
