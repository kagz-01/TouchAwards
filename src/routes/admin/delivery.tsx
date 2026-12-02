import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button, Eyebrow, Field, TextInput } from "@/components/ui";
import { getProduct } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog/context";
import {
  assignAdminDeliveryOrder,
  listAdminDeliveryWorkspace,
  saveAdminDeliveryRider,
  saveAdminDeliverySlot,
  setAdminOrderStatus,
} from "@/lib/payments/admin-functions";
import { kes } from "@/lib/utils";

type DeliveryWorkspace = Awaited<ReturnType<typeof listAdminDeliveryWorkspace>>;
type DeliveryOrder = DeliveryWorkspace["orders"][number];
type DeliveryRider = DeliveryWorkspace["riders"][number];
type DeliverySlot = DeliveryWorkspace["slots"][number];
type DeliveryFilter = "all" | "check" | "out" | "delivered";
type DeliveryPlace = "nairobi" | "upcountry";
type RiderDraft = { id?: string; name: string; phone: string; isActive: boolean };
type SlotDraft = {
  id?: string;
  name: string;
  startHour: number;
  endHour: number;
  extraFeeKes: number;
  places: DeliveryPlace[];
  isActive: boolean;
};
type AssignmentDraft = { riderId: string; notes: string };

const blankRider: RiderDraft = { name: "", phone: "", isActive: true };
const blankSlot: SlotDraft = {
  name: "",
  startHour: 9,
  endHour: 13,
  extraFeeKes: 0,
  places: ["nairobi", "upcountry"],
  isActive: true,
};

const deliveryFilters: { id: DeliveryFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "check", label: "Ready to dispatch" },
  { id: "out", label: "Out for delivery" },
  { id: "delivered", label: "Delivered" },
];

const statusLabels = {
  check: "Quality check",
  out: "Out for delivery",
  delivered: "Delivered",
} as const;

const placeLabels: Record<string, string> = {
  nairobi: "Nairobi delivery",
  upcountry: "Upcountry delivery",
  pickup: "Customer pickup",
};

function matchesDeliveryFilter(order: DeliveryOrder, filter: DeliveryFilter) {
  return filter === "all" || order.fulfillment_status === filter;
}

function matchesDeliverySearch(order: DeliveryOrder, query: string) {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  if (!normalizedQuery) return true;
  return [
    order.id,
    order.name,
    order.phone,
    order.place,
    order.town,
    order.event_date,
    order.delivery_slot_name ?? "",
    order.assigned_rider ?? "",
    ...order.lines.flatMap((line) => [line.slug, ...line.names]),
  ]
    .join(" ")
    .toLocaleLowerCase()
    .includes(normalizedQuery);
}

export const Route = createFileRoute("/admin/delivery")({
  component: AdminDeliveryPage,
  head: () => ({
    meta: [
      { title: "Production handoff & delivery · TouchAwards Desk" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

function AdminDeliveryPage() {
  const { products } = useCatalog();
  const [orders, setOrders] = useState<DeliveryOrder[]>([]);
  const [riders, setRiders] = useState<DeliveryRider[]>([]);
  const [slots, setSlots] = useState<DeliverySlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyOrder, setBusyOrder] = useState("");
  const [savingSetup, setSavingSetup] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<DeliveryFilter>("all");
  const [query, setQuery] = useState("");
  const [riderDraft, setRiderDraft] = useState<RiderDraft>(blankRider);
  const [slotDraft, setSlotDraft] = useState<SlotDraft>(blankSlot);
  const [assignmentDrafts, setAssignmentDrafts] = useState<Record<string, AssignmentDraft>>({});

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const workspace = await listAdminDeliveryWorkspace();
      setOrders(workspace.orders);
      setRiders(workspace.riders);
      setSlots(workspace.slots);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Delivery records could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const visibleOrders = useMemo(
    () =>
      orders.filter(
        (order) => matchesDeliveryFilter(order, filter) && matchesDeliverySearch(order, query),
      ),
    [orders, filter, query],
  );
  const counts = useMemo(
    () => ({
      check: orders.filter((order) => order.fulfillment_status === "check").length,
      out: orders.filter((order) => order.fulfillment_status === "out").length,
      delivered: orders.filter((order) => order.fulfillment_status === "delivered").length,
    }),
    [orders],
  );

  async function advanceDelivery(order: DeliveryOrder) {
    const status = order.fulfillment_status === "check" ? "out" : "delivered";
    if (
      status === "out" &&
      order.place !== "pickup" &&
      order.delivery_slot_id &&
      (!order.assigned_rider_id || !order.assigned_rider)
    ) {
      toast.error("Assign an active rider before dispatching this order.");
      return;
    }
    setBusyOrder(order.id);
    try {
      await setAdminOrderStatus({ data: { orderId: order.id, status } });
      toast.success(
        status === "out" ? "Order marked out for delivery." : "Delivery marked complete.",
      );
      await refresh();
    } catch (reason) {
      toast.error(
        reason instanceof Error ? reason.message : "The delivery status could not be updated.",
      );
    } finally {
      setBusyOrder("");
    }
  }

  async function saveRider(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingSetup(true);
    try {
      await saveAdminDeliveryRider({ data: riderDraft });
      toast.success(riderDraft.id ? "Rider details saved." : "Rider added.");
      setRiderDraft(blankRider);
      await refresh();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "The rider could not be saved.");
    } finally {
      setSavingSetup(false);
    }
  }

  async function saveSlot(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingSetup(true);
    try {
      await saveAdminDeliverySlot({ data: slotDraft });
      toast.success(slotDraft.id ? "Delivery window saved." : "Delivery window added.");
      setSlotDraft(blankSlot);
      await refresh();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "The window could not be saved.");
    } finally {
      setSavingSetup(false);
    }
  }

  async function saveAssignment(order: DeliveryOrder, draft: AssignmentDraft) {
    if (!draft.riderId) {
      toast.error("Choose an active rider.");
      return;
    }
    setBusyOrder(order.id);
    try {
      await assignAdminDeliveryOrder({
        data: { orderId: order.id, riderId: draft.riderId, notes: draft.notes },
      });
      toast.success("Rider assigned to the customer’s delivery window.");
      await refresh();
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "The rider could not be assigned.");
    } finally {
      setBusyOrder("");
    }
  }

  function toggleSlotPlace(place: DeliveryPlace) {
    setSlotDraft((current) => ({
      ...current,
      places: current.places.includes(place)
        ? current.places.filter((item) => item !== place)
        : [...current.places, place],
    }));
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Operations · production handoff</Eyebrow>
          <h1 className="mt-2 font-display text-4xl">Delivery queue</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-soft">
            Paid orders in quality check, in transit, or recently delivered. Customers choose and
            pay for a delivery window at checkout; assign an active rider here before dispatch. Live
            location is not tracked.
          </p>
        </div>
        <Button variant="ghost" onClick={() => void refresh()} disabled={loading}>
          Refresh
        </Button>
      </div>

      {loading ? <p className="mt-8 text-sm text-stone">Loading delivery records…</p> : null}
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
          <details className="mt-7 border border-line bg-cream">
            <summary className="min-h-12 cursor-pointer content-center px-4 font-medium focus-visible:outline-2 focus-visible:outline-brass">
              Delivery setup · {riders.length} {riders.length === 1 ? "rider" : "riders"} ·{" "}
              {slots.length} {slots.length === 1 ? "window" : "windows"}
            </summary>
            <div className="grid gap-8 border-t border-line p-4 sm:p-5 lg:grid-cols-2">
              <section aria-label="Manage delivery riders">
                <h2 className="font-display text-2xl">Riders</h2>
                <form onSubmit={(event) => void saveRider(event)} className="mt-4 grid gap-3">
                  <Field label="Rider name">
                    <TextInput
                      value={riderDraft.name}
                      onChange={(event) =>
                        setRiderDraft((current) => ({ ...current, name: event.target.value }))
                      }
                      required
                      maxLength={120}
                    />
                  </Field>
                  <Field label="Phone">
                    <TextInput
                      inputMode="tel"
                      value={riderDraft.phone}
                      onChange={(event) =>
                        setRiderDraft((current) => ({ ...current, phone: event.target.value }))
                      }
                      required
                      maxLength={32}
                    />
                  </Field>
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" disabled={savingSetup}>
                      {savingSetup ? "Saving…" : riderDraft.id ? "Save rider" : "Add rider"}
                    </Button>
                    {riderDraft.id ? (
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setRiderDraft(blankRider)}
                      >
                        Cancel edit
                      </Button>
                    ) : null}
                  </div>
                </form>
                <ul className="mt-5 grid gap-2">
                  {riders.map((rider) => (
                    <li
                      key={rider.id}
                      className="flex flex-wrap items-center justify-between gap-3 border border-line p-3"
                    >
                      <div>
                        <p className="font-medium">{rider.name}</p>
                        <p className="text-sm text-ink-soft">
                          {rider.phone} · {rider.is_active ? "Active" : "Inactive"}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          className="px-3"
                          onClick={() =>
                            setRiderDraft({
                              id: rider.id,
                              name: rider.name,
                              phone: rider.phone,
                              isActive: rider.is_active,
                            })
                          }
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          className="px-3"
                          disabled={savingSetup}
                          onClick={async () => {
                            setSavingSetup(true);
                            try {
                              await saveAdminDeliveryRider({
                                data: {
                                  id: rider.id,
                                  name: rider.name,
                                  phone: rider.phone,
                                  isActive: !rider.is_active,
                                },
                              });
                              toast.success(
                                rider.is_active ? "Rider deactivated." : "Rider activated.",
                              );
                              await refresh();
                            } catch (reason) {
                              toast.error(
                                reason instanceof Error
                                  ? reason.message
                                  : "Rider status could not be changed.",
                              );
                            } finally {
                              setSavingSetup(false);
                            }
                          }}
                        >
                          {rider.is_active ? "Deactivate" : "Activate"}
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              <section aria-label="Manage priced delivery windows">
                <h2 className="font-display text-2xl">Delivery windows</h2>
                <p className="mt-1 text-sm text-ink-soft">
                  Reusable time-of-day choices offered at checkout; they do not reserve a calendar
                  date or live capacity.
                </p>
                <form onSubmit={(event) => void saveSlot(event)} className="mt-4 grid gap-3">
                  <Field label="Window name">
                    <TextInput
                      value={slotDraft.name}
                      onChange={(event) =>
                        setSlotDraft((current) => ({ ...current, name: event.target.value }))
                      }
                      required
                      maxLength={120}
                    />
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Start hour (0–23)">
                      <TextInput
                        type="number"
                        min={0}
                        max={23}
                        value={slotDraft.startHour}
                        onChange={(event) =>
                          setSlotDraft((current) => ({
                            ...current,
                            startHour: Number(event.target.value),
                          }))
                        }
                        required
                      />
                    </Field>
                    <Field label="End hour (1–24)">
                      <TextInput
                        type="number"
                        min={1}
                        max={24}
                        value={slotDraft.endHour}
                        onChange={(event) =>
                          setSlotDraft((current) => ({
                            ...current,
                            endHour: Number(event.target.value),
                          }))
                        }
                        required
                      />
                    </Field>
                  </div>
                  <Field label="Delivery fee (KES)">
                    <TextInput
                      type="number"
                      min={0}
                      max={100000}
                      value={slotDraft.extraFeeKes}
                      onChange={(event) =>
                        setSlotDraft((current) => ({
                          ...current,
                          extraFeeKes: Number(event.target.value),
                        }))
                      }
                      required
                    />
                  </Field>
                  <fieldset>
                    <legend className="mb-1 text-sm font-medium">Available destinations</legend>
                    <div className="flex flex-wrap gap-4 text-sm">
                      {(["nairobi", "upcountry"] as const).map((place) => (
                        <label key={place} className="flex min-h-10 items-center gap-2">
                          <input
                            type="checkbox"
                            checked={slotDraft.places.includes(place)}
                            onChange={() => toggleSlotPlace(place)}
                          />
                          {place === "nairobi" ? "Nairobi" : "Upcountry"}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" disabled={savingSetup}>
                      {savingSetup ? "Saving…" : slotDraft.id ? "Save window" : "Add window"}
                    </Button>
                    {slotDraft.id ? (
                      <Button type="button" variant="ghost" onClick={() => setSlotDraft(blankSlot)}>
                        Cancel edit
                      </Button>
                    ) : null}
                  </div>
                </form>
                <ul className="mt-5 grid gap-2">
                  {slots.map((slot) => (
                    <li
                      key={slot.id}
                      className="flex flex-wrap items-center justify-between gap-3 border border-line p-3"
                    >
                      <div>
                        <p className="font-medium">{slot.name}</p>
                        <p className="text-sm text-ink-soft">
                          {String(slot.start_hour).padStart(2, "0")}:00–
                          {String(slot.end_hour).padStart(2, "0")}:00 ·{" "}
                          {slot.places
                            .map((place) => (place === "nairobi" ? "Nairobi" : "Upcountry"))
                            .join(", ")}{" "}
                          · {kes(slot.extra_fee_kes)} · {slot.is_active ? "Active" : "Inactive"}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          className="px-3"
                          onClick={() =>
                            setSlotDraft({
                              id: slot.id,
                              name: slot.name,
                              startHour: slot.start_hour,
                              endHour: slot.end_hour,
                              extraFeeKes: slot.extra_fee_kes,
                              places: slot.places,
                              isActive: slot.is_active,
                            })
                          }
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          className="px-3"
                          disabled={savingSetup}
                          onClick={async () => {
                            setSavingSetup(true);
                            try {
                              await saveAdminDeliverySlot({
                                data: {
                                  id: slot.id,
                                  name: slot.name,
                                  startHour: slot.start_hour,
                                  endHour: slot.end_hour,
                                  extraFeeKes: slot.extra_fee_kes,
                                  places: slot.places,
                                  isActive: !slot.is_active,
                                },
                              });
                              toast.success(
                                slot.is_active
                                  ? "Delivery window deactivated."
                                  : "Delivery window activated.",
                              );
                              await refresh();
                            } catch (reason) {
                              toast.error(
                                reason instanceof Error
                                  ? reason.message
                                  : "Window status could not be changed.",
                              );
                            } finally {
                              setSavingSetup(false);
                            }
                          }}
                        >
                          {slot.is_active ? "Deactivate" : "Activate"}
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </details>

          <section aria-label="Delivery summary" className="mt-8 grid grid-cols-3 gap-3">
            {[
              { label: "Ready to dispatch", value: counts.check },
              { label: "Out for delivery", value: counts.out },
              { label: "Delivered", value: counts.delivered },
            ].map((item) => (
              <div key={item.label} className="border border-line bg-cream p-4">
                <p className="text-xs text-ink-soft">{item.label}</p>
                <p className="mt-1 font-display text-3xl tabular-nums">{item.value}</p>
              </div>
            ))}
          </section>

          <section aria-label="Search and filter delivery records" className="mt-7">
            <label htmlFor="admin-delivery-search" className="sr-only">
              Search by recipient, phone, order ID, or destination
            </label>
            <input
              id="admin-delivery-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search recipient, phone, order ID, or destination"
              className="min-h-12 w-full border border-line bg-cream px-4 text-base text-ink placeholder:text-stone focus:border-brass focus:outline-none"
            />
            <div
              className="mt-3 flex flex-wrap gap-2"
              role="group"
              aria-label="Filter delivery status"
            >
              {deliveryFilters.map((option) => {
                const count = orders.filter((order) =>
                  matchesDeliveryFilter(order, option.id),
                ).length;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={filter === option.id}
                    onClick={() => setFilter(option.id)}
                    className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass ${
                      filter === option.id
                        ? "border-ink bg-ink text-cream"
                        : "border-line bg-cream text-ink-soft hover:border-brass hover:text-ink"
                    }`}
                  >
                    {option.label}
                    <span className="tabular-nums opacity-75">{count}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-sm text-ink-soft" aria-live="polite">
              {visibleOrders.length} {visibleOrders.length === 1 ? "order" : "orders"} shown
            </p>
            {orders.length === 200 ? (
              <p className="mt-2 text-xs text-stone">
                Showing up to 200 delivery records, prioritized by stage and recency. Search and
                filters apply to this loaded set.
              </p>
            ) : null}
          </section>

          {orders.length === 0 ? (
            <p className="mt-5 border border-line bg-cream p-5 text-sm text-ink-soft">
              No paid orders are currently in quality check, transit, or completed delivery.
            </p>
          ) : visibleOrders.length === 0 ? (
            <p className="mt-5 border border-line bg-cream p-5 text-sm text-ink-soft">
              No delivery records match this search and status.
            </p>
          ) : (
            <ul className="mt-5 grid gap-3">
              {visibleOrders.map((order) => {
                const itemCount = order.lines.reduce((sum, line) => sum + line.qty, 0);
                const assignmentDraft = assignmentDrafts[order.id] ?? {
                  riderId: order.assigned_rider_id ?? "",
                  notes: order.delivery_notes,
                };
                const nextLabel =
                  order.fulfillment_status === "check"
                    ? "Mark out for delivery"
                    : "Confirm delivered";
                return (
                  <li
                    key={order.id}
                    className="grid gap-4 border border-line bg-cream p-4 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] sm:items-center sm:p-5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-xl">
                          {order.name || "Unnamed recipient"}
                        </h2>
                        <span className="rounded-full border border-brass px-2.5 py-1 text-xs text-brass-deep">
                          {statusLabels[order.fulfillment_status]}
                        </span>
                      </div>
                      <p className="mt-1 break-all text-xs text-ink-soft">
                        Order {order.id} · {new Date(order.created_at).toLocaleDateString("en-KE")}
                      </p>
                      <p className="mt-2 text-sm text-ink-soft">
                        {itemCount} {itemCount === 1 ? "award" : "awards"} ·{" "}
                        {order.lines
                          .map((line) => getProduct(line.slug, products)?.name ?? line.slug)
                          .join(", ")}
                      </p>
                    </div>
                    <div className="grid gap-1 text-sm text-ink-soft">
                      {order.phone ? (
                        <a className="w-fit underline" href={`tel:${order.phone}`}>
                          {order.phone}
                        </a>
                      ) : null}
                      <p>
                        {placeLabels[order.place] ?? order.place}
                        {order.town ? ` · ${order.town}` : ""}
                      </p>
                      <p>Event date: {order.event_date || "Not set"}</p>
                      {order.place !== "pickup" ? (
                        <>
                          <p>Window: {order.delivery_slot_name || "Not recorded"}</p>
                          <p>Delivery fee: {kes(order.delivery_fee_kes)}</p>
                        </>
                      ) : null}
                      {order.assigned_rider ? (
                        <p>
                          Rider: {order.assigned_rider}
                          {order.assigned_rider_phone ? ` · ${order.assigned_rider_phone}` : ""}
                        </p>
                      ) : null}
                      <p className="tabular-nums">
                        Paid {kes(order.amount_paid_kes)} · Total {kes(order.total_kes)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {order.fulfillment_status !== "delivered" ? (
                        <Button
                          variant="ghost"
                          disabled={busyOrder === order.id}
                          onClick={() => void advanceDelivery(order)}
                        >
                          {busyOrder === order.id ? "Updating…" : nextLabel}
                        </Button>
                      ) : null}
                      <Link
                        to="/admin/payments"
                        className="inline-flex min-h-11 items-center justify-center rounded-md px-3 text-sm text-ink-soft underline underline-offset-4 hover:text-ink"
                      >
                        Order details
                      </Link>
                    </div>
                    <section
                      aria-label={`Rider assignment for order ${order.id}`}
                      className="grid gap-2 border-t border-line pt-3 sm:col-span-3"
                    >
                      {order.place === "pickup" ? (
                        <p className="text-sm text-ink-soft">
                          Customer collection at Park Towers; no rider assignment needed.
                        </p>
                      ) : !order.delivery_slot_id ? (
                        <p className="text-sm text-ink-soft">
                          This order predates checkout delivery windows. Its existing delivery
                          status can still be updated.
                        </p>
                      ) : order.fulfillment_status === "delivered" ? (
                        <p className="text-sm text-ink-soft">
                          {order.delivery_notes ? `Delivery note: ${order.delivery_notes}` : ""}
                        </p>
                      ) : (
                        <form
                          onSubmit={(event) => {
                            event.preventDefault();
                            void saveAssignment(order, assignmentDraft);
                          }}
                          className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end"
                        >
                          <Field label="Assign active rider">
                            <select
                              value={assignmentDraft.riderId}
                              onChange={(event) =>
                                setAssignmentDrafts((current) => ({
                                  ...current,
                                  [order.id]: {
                                    ...assignmentDraft,
                                    riderId: event.target.value,
                                  },
                                }))
                              }
                              required
                              className="min-h-11 w-full border border-line bg-paper px-3 text-base"
                            >
                              <option value="">Choose rider</option>
                              {riders
                                .filter((rider) => rider.is_active)
                                .map((rider) => (
                                  <option key={rider.id} value={rider.id}>
                                    {rider.name} · {rider.phone}
                                  </option>
                                ))}
                            </select>
                          </Field>
                          <Field label="Delivery note">
                            <TextInput
                              value={assignmentDraft.notes}
                              onChange={(event) =>
                                setAssignmentDrafts((current) => ({
                                  ...current,
                                  [order.id]: {
                                    ...assignmentDraft,
                                    notes: event.target.value,
                                  },
                                }))
                              }
                              maxLength={1000}
                            />
                          </Field>
                          <Button
                            type="submit"
                            disabled={
                              busyOrder === order.id || riders.every((rider) => !rider.is_active)
                            }
                          >
                            {busyOrder === order.id
                              ? "Saving assignment…"
                              : order.assigned_rider
                                ? "Update rider"
                                : "Assign rider"}
                          </Button>
                        </form>
                      )}
                    </section>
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
