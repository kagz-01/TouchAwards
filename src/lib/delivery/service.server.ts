import { randomUUID } from "node:crypto";
import { authorizeAdminActor, type AdminActor } from "@/lib/auth/admin-desk.server";
import { PaymentError, getAdminDeliveryOrders } from "@/lib/payments/service.server";
import { getSql } from "@/lib/db";
import {
  deliveryAssignmentSchema,
  deliveryRiderSchema,
  deliverySlotSchema,
  deliverySlotsQuerySchema,
} from "./input";

function assertAdminEmail(adminActor: AdminActor): string {
  const actor = authorizeAdminActor(adminActor);
  if (!actor) {
    throw new PaymentError("You are not allowed to manage delivery operations.", 403);
  }
  return actor;
}

export async function getAdminDeliveryWorkspace(adminEmail: AdminActor) {
  assertAdminEmail(adminEmail);
  const sql = await getSql();
  const [orders, riders, slots] = await Promise.all([
    getAdminDeliveryOrders(adminEmail),
    sql.query<{
      id: string;
      name: string;
      phone: string;
      is_active: boolean;
    }>(
      `SELECT id, name, phone, is_active
       FROM store_delivery_riders
       ORDER BY is_active DESC, name`,
    ),
    sql.query<{
      id: string;
      name: string;
      start_hour: number;
      end_hour: number;
      extra_fee_kes: number;
      places: ("nairobi" | "upcountry")[];
      is_active: boolean;
    }>(
      `SELECT id, name, start_hour, end_hour, extra_fee_kes, places, is_active
       FROM store_delivery_slots
       ORDER BY is_active DESC, start_hour, name`,
    ),
  ]);
  return { orders, riders, slots };
}

export async function getCheckoutDeliverySlots(raw: unknown) {
  const { place } = deliverySlotsQuerySchema.parse(raw);
  const sql = await getSql();
  return sql.query<{
    id: string;
    name: string;
    start_hour: number;
    end_hour: number;
    extra_fee_kes: number;
  }>(
    `SELECT id, name, start_hour, end_hour, extra_fee_kes
     FROM store_delivery_slots
     WHERE is_active AND places @> ARRAY[$1]::text[]
     ORDER BY start_hour, name`,
    [place],
  );
}

export async function saveAdminDeliveryRider(raw: unknown, adminEmail: AdminActor) {
  assertAdminEmail(adminEmail);
  const input = deliveryRiderSchema.parse(raw);
  const id = input.id ?? randomUUID();
  const sql = await getSql();
  const saved = await sql.query<{ id: string }>(
    `INSERT INTO store_delivery_riders (id, name, phone, is_active)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (id) DO UPDATE SET
       name = EXCLUDED.name,
       phone = EXCLUDED.phone,
       is_active = EXCLUDED.is_active,
       updated_at = now()
     RETURNING id`,
    [id, input.name, input.phone, input.isActive],
  );
  if (!saved[0]) throw new PaymentError("The rider record could not be saved.", 500);
  return { id };
}

export async function saveAdminDeliverySlot(raw: unknown, adminEmail: AdminActor) {
  assertAdminEmail(adminEmail);
  const input = deliverySlotSchema.parse(raw);
  const id = input.id ?? randomUUID();
  const sql = await getSql();
  const saved = await sql.query<{ id: string }>(
    `INSERT INTO store_delivery_slots (
       id, name, start_hour, end_hour, extra_fee_kes, places, is_active
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (id) DO UPDATE SET
       name = EXCLUDED.name,
       start_hour = EXCLUDED.start_hour,
       end_hour = EXCLUDED.end_hour,
       extra_fee_kes = EXCLUDED.extra_fee_kes,
       places = EXCLUDED.places,
       is_active = EXCLUDED.is_active,
       updated_at = now()
     RETURNING id`,
    [
      id,
      input.name,
      input.startHour,
      input.endHour,
      input.extraFeeKes,
      input.places,
      input.isActive,
    ],
  );
  if (!saved[0]) throw new PaymentError("The delivery slot could not be saved.", 500);
  return { id };
}

export async function assignAdminDeliveryOrder(raw: unknown, adminEmail: AdminActor) {
  const actorLabel = assertAdminEmail(adminEmail);
  const input = deliveryAssignmentSchema.parse(raw);
  const sql = await getSql();
  const [order] = await sql.query<{
    payment_status: string;
    fulfillment_status: string;
    place: string;
    delivery_slot_id: string | null;
  }>(
    `SELECT payment_status, fulfillment_status, contact->>'place' AS place, delivery_slot_id
     FROM store_orders WHERE id = $1`,
    [input.orderId],
  );
  if (!order) throw new PaymentError("Order not found.", 404);
  if (order.payment_status !== "success" || !["check", "out"].includes(order.fulfillment_status)) {
    throw new PaymentError(
      "Delivery can only be assigned to paid orders in quality check or out for delivery.",
      409,
    );
  }
  if (order.place === "pickup" || !order.delivery_slot_id) {
    throw new PaymentError("This order does not have a customer-selected delivery window.", 409);
  }
  const [rider] = await sql.query<{ id: string }>(
    "SELECT id FROM store_delivery_riders WHERE id = $1 AND is_active",
    [input.riderId],
  );
  if (!rider) throw new PaymentError("Choose an active rider.", 409);

  const assigned = await sql.query<{ order_id: string }>(
    `WITH eligible_order AS (
       SELECT id, delivery_slot_id
       FROM store_orders
       WHERE id = $1
         AND payment_status = 'success'
         AND fulfillment_status IN ('check', 'out')
         AND delivery_slot_id = $3
         AND EXISTS (
           SELECT 1 FROM store_delivery_riders WHERE id = $2 AND is_active
         )
     ),
     saved_assignment AS (
       INSERT INTO store_delivery_assignments (
         order_id, rider_id, slot_id, notes, updated_by
       )
       SELECT id, $2, delivery_slot_id, $4, $5
       FROM eligible_order
       ON CONFLICT (order_id) DO UPDATE SET
         rider_id = EXCLUDED.rider_id,
         slot_id = EXCLUDED.slot_id,
         notes = EXCLUDED.notes,
         updated_by = EXCLUDED.updated_by,
         updated_at = now()
       RETURNING order_id, rider_id, slot_id, notes, updated_by
     ),
     recorded_event AS (
       INSERT INTO store_delivery_events (order_id, event_type, actor, details)
       SELECT order_id, 'delivery_assignment_saved', 'admin',
         jsonb_build_object(
           'rider_id', rider_id,
           'slot_id', slot_id,
           'notes', notes,
           'admin_email', updated_by
         )
       FROM saved_assignment
       RETURNING order_id
     )
     SELECT order_id FROM recorded_event`,
    [input.orderId, input.riderId, order.delivery_slot_id, input.notes, actorLabel],
  );
  if (!assigned[0]) {
    throw new PaymentError("The order changed while assigning delivery. Refresh and retry.", 409);
  }
  return { orderId: assigned[0].order_id };
}

export async function deleteAdminDeliveryRider(riderId: string, adminActor: AdminActor) {
  assertAdminEmail(adminActor);
  const sql = await getSql();
  const [used] = await sql.query<{ order_id: string }>(
    `SELECT order_id FROM store_delivery_assignments WHERE rider_id = $1 LIMIT 1`,
    [riderId],
  );
  if (used) {
    throw new PaymentError(
      "This rider has historical delivery assignments. Deactivate them instead of deleting.",
      409,
    );
  }
  await sql.query(`DELETE FROM store_delivery_riders WHERE id = $1`, [riderId]);
  return { deleted: riderId };
}

export async function deleteAdminDeliverySlot(slotId: string, adminActor: AdminActor) {
  assertAdminEmail(adminActor);
  const sql = await getSql();
  const [used] = await sql.query<{ id: string }>(
    `SELECT id FROM store_orders WHERE delivery_slot_id = $1 LIMIT 1`,
    [slotId],
  );
  if (used) {
    throw new PaymentError(
      "This delivery window is referenced by past orders. Deactivate it instead of deleting.",
      409,
    );
  }
  await sql.query(`DELETE FROM store_delivery_slots WHERE id = $1`, [slotId]);
  return { deleted: slotId };
}
