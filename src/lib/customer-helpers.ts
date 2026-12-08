import { DbInterface, queryAll, queryOne } from "./db";
import { PlanRecord } from "./public-data";

export interface CustomerEntitlement {
  plan: PlanRecord;
  isPaymentVerified: boolean;
  latestOrderStatus: string;
}

export async function getCustomerEntitlement(
  db: DbInterface,
  userId: number
): Promise<CustomerEntitlement | null> {
  const orders = await queryAll<{
    order_status: string;
    payment_status: string;
    plan_id: number;
    slug: string;
    name: string;
    description: string;
    price_inr: number;
    max_vehicles: number;
    max_contacts_per_vehicle: number;
    sticker_count: number;
    features_json: string;
    badge_text: string | null;
    is_popular: number;
    is_active: number;
  }>(
    db,
    `SELECT o.order_status, p.payment_status,
            pl.id AS plan_id, pl.slug, pl.name, pl.description, pl.price_inr,
            pl.max_vehicles, pl.max_contacts_per_vehicle, pl.sticker_count,
            pl.features_json, pl.badge_text, pl.is_popular, pl.is_active
     FROM orders o
     JOIN plans pl ON pl.id = o.plan_id
     LEFT JOIN payments p ON p.order_id = o.id
     WHERE o.user_id = ? AND o.order_status != 'cancelled'
     ORDER BY
       CASE WHEN p.payment_status = 'paid' THEN 0 ELSE 1 END ASC,
       pl.max_vehicles DESC,
       pl.max_contacts_per_vehicle DESC,
       o.id DESC`,
    [userId]
  );

  if (orders.length === 0) {
    const fallbackPlan = await queryOne<PlanRecord>(
      db,
      "SELECT * FROM plans WHERE slug = 'basic' LIMIT 1"
    );
    if (!fallbackPlan) return null;
    return {
      plan: fallbackPlan,
      isPaymentVerified: false,
      latestOrderStatus: "pending_payment",
    };
  }

  const top = orders[0];
  const isPaymentVerified =
    top.payment_status === "paid" ||
    ["payment_verified", "processing", "dispatched", "delivered"].includes(top.order_status);

  return {
    plan: {
      id: top.plan_id,
      slug: top.slug,
      name: top.name,
      description: top.description,
      price_inr: top.price_inr,
      max_vehicles: top.max_vehicles,
      max_contacts_per_vehicle: top.max_contacts_per_vehicle,
      sticker_count: top.sticker_count,
      features_json: top.features_json,
      badge_text: top.badge_text,
      is_popular: top.is_popular,
      is_active: top.is_active,
    },
    isPaymentVerified,
    latestOrderStatus: top.order_status,
  };
}
