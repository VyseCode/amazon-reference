import { connectDB } from "@/lib/db";
import { ApiError } from "@/lib/api";
import { Product, Subscription } from "@/models";
import { serialize } from "@/lib/serialize";
import { publish } from "@/lib/events";

export const SUBSCRIPTION_FREQUENCIES = ["monthly", "every2months", "every3months"] as const;
export type SubscriptionFrequency = (typeof SUBSCRIPTION_FREQUENCIES)[number];
export type SubscriptionStatus = "active" | "paused" | "cancelled";

const FREQUENCY_MONTHS: Record<SubscriptionFrequency, number> = {
  monthly: 1,
  every2months: 2,
  every3months: 3,
};

export function addMonths(from: Date, months: number): Date {
  const d = new Date(from);
  d.setMonth(d.getMonth() + months);
  return d;
}

export function nextDeliveryFor(frequency: string, from: Date = new Date()): Date {
  const months = FREQUENCY_MONTHS[frequency as SubscriptionFrequency] ?? 1;
  return addMonths(from, months);
}

/**
 * Pure status-transition helper (unit-testable without DB).
 * Returns the next status, or throws ApiError for illegal transitions.
 * - cancelled is terminal: no transitions out of it.
 * - pause: active -> paused; resume: paused -> active.
 * - skip_next: only valid while active (stays active, advances nextDeliveryAt).
 */
export function transitionStatus(
  current: string,
  action: "pause" | "resume" | "skip_next" | "cancel" | "active" | "paused" | "cancelled",
): SubscriptionStatus {
  if (current === "cancelled") {
    throw new ApiError("This subscription has been cancelled and cannot be changed.", 409, "CONFLICT");
  }
  switch (action) {
    case "pause":
    case "paused":
      if (current !== "active") throw new ApiError("Only an active subscription can be paused.", 409, "CONFLICT");
      return "paused";
    case "resume":
    case "active":
      if (current !== "paused") throw new ApiError("Only a paused subscription can be resumed.", 409, "CONFLICT");
      return "active";
    case "skip_next":
      if (current !== "active") throw new ApiError("Only an active subscription can skip its next delivery.", 409, "CONFLICT");
      return "active";
    case "cancel":
    case "cancelled":
      return "cancelled";
    default:
      throw new ApiError("Unknown subscription action.", 400, "VALIDATION");
  }
}

async function hydrate(doc: Record<string, unknown>) {
  const productId = String(doc.productId ?? "");
  const product = productId
    ? await Product.findById(productId).select("-priceHistory").lean()
    : null;
  return {
    ...serialize(doc as never),
    product: product ? serialize(product as never) : null,
  };
}

export async function listSubscriptions(userId: string) {
  await connectDB();
  const docs = await Subscription.find({ userId }).sort({ status: 1, createdAt: -1 }).lean();
  const productIds = [...new Set(docs.map((d) => String(d.productId)))];
  const products = productIds.length
    ? await Product.find({ _id: { $in: productIds } }).select("-priceHistory").lean()
    : [];
  const byId = new Map(products.map((p) => [String(p._id), p]));
  return docs.map((d) => ({
    ...serialize(d as never),
    product: byId.has(String(d.productId)) ? serialize(byId.get(String(d.productId)) as never) : null,
  }));
}

export async function getSubscriptionForUser(userId: string, id: string) {
  await connectDB();
  const doc = await Subscription.findOne({ _id: id, userId }).lean();
  if (!doc) throw new ApiError("Subscription not found.", 404, "NOT_FOUND");
  return hydrate(doc as unknown as Record<string, unknown>);
}

export async function patchSubscription(
  userId: string,
  id: string,
  patch: {
    status?: string;
    frequency?: string;
    quantity?: number;
    action?: "pause" | "resume" | "skip_next" | "cancel";
  },
) {
  await connectDB();
  const doc = await Subscription.findOne({ _id: id, userId });
  if (!doc) throw new ApiError("Subscription not found.", 404, "NOT_FOUND");

  const action = patch.action ?? patch.status;
  if (action) {
    const next = transitionStatus(doc.status as string, action as never);
    doc.status = next as never;
    if (action === "skip_next") {
      const base = doc.nextDeliveryAt ? new Date(doc.nextDeliveryAt as unknown as Date) : new Date();
      doc.nextDeliveryAt = nextDeliveryFor(doc.frequency as string, base);
      doc.skippedCount = ((doc.skippedCount as number) ?? 0) + 1;
    }
    if (action === "resume" || action === "active") {
      // Resuming re-anchors the next delivery one interval from now if it lapsed.
      const now = new Date();
      const current = doc.nextDeliveryAt ? new Date(doc.nextDeliveryAt as unknown as Date) : null;
      if (!current || current.getTime() < now.getTime()) {
        doc.nextDeliveryAt = nextDeliveryFor(doc.frequency as string, now);
      }
    }
  }
  if (patch.frequency) {
    if (doc.status === "cancelled")
      throw new ApiError("This subscription has been cancelled and cannot be changed.", 409, "CONFLICT");
    doc.frequency = patch.frequency as never;
    doc.nextDeliveryAt = nextDeliveryFor(patch.frequency, new Date());
  }
  if (patch.quantity !== undefined) {
    if (doc.status === "cancelled")
      throw new ApiError("This subscription has been cancelled and cannot be changed.", 409, "CONFLICT");
    doc.quantity = patch.quantity;
  }
  await doc.save();
  publish({ type: "subscription.updated", entity: "subscription", entityId: String(doc._id) });
  return hydrate(doc.toJSON() as unknown as Record<string, unknown>);
}

export async function cancelSubscription(userId: string, id: string) {
  await connectDB();
  const doc = await Subscription.findOne({ _id: id, userId });
  if (!doc) throw new ApiError("Subscription not found.", 404, "NOT_FOUND");
  if (doc.status !== "cancelled") {
    doc.status = "cancelled";
    await doc.save();
  }
  publish({ type: "subscription.cancelled", entity: "subscription", entityId: String(doc._id) });
  return hydrate(doc.toJSON() as unknown as Record<string, unknown>);
}

/**
 * Create or update the recurring plan for a purchased subscribe item.
 * Called from placeOrder for each subscribe:true line. A cancelled plan is
 * revived to active (a fresh purchase is an explicit re-subscribe); a paused
 * plan stays paused unless the shopper re-subscribes via a new order, in
 * which case it reactivates — the new order is the intent signal.
 */
export async function upsertSubscriptionFromOrder(input: {
  userId: string;
  productId: string;
  variant?: string;
  quantity: number;
  frequency: string;
  discountPct: number;
  orderId: string;
}) {
  await connectDB();
  const variant = input.variant ?? "";
  const frequency = (SUBSCRIPTION_FREQUENCIES as readonly string[]).includes(input.frequency)
    ? input.frequency
    : "monthly";
  const existing = await Subscription.findOne({
    userId: input.userId,
    productId: input.productId,
    variant,
  });
  if (existing) {
    existing.quantity = input.quantity;
    existing.frequency = frequency as never;
    existing.discountPct = input.discountPct;
    existing.status = "active";
    existing.nextDeliveryAt = nextDeliveryFor(frequency);
    existing.lastOrderId = input.orderId as never;
    await existing.save();
    publish({ type: "subscription.upserted", entity: "subscription", entityId: String(existing._id) });
    return existing;
  }
  const doc = await Subscription.create({
    userId: input.userId,
    productId: input.productId,
    variant,
    quantity: input.quantity,
    frequency: frequency as never,
    discountPct: input.discountPct,
    status: "active",
    nextDeliveryAt: nextDeliveryFor(frequency),
    lastOrderId: input.orderId,
    skippedCount: 0,
  });
  publish({ type: "subscription.created", entity: "subscription", entityId: String((doc as { _id: unknown })._id) });
  return doc;
}
