import { connectDB } from "@/lib/db";
import { ApiError } from "@/lib/api";
import { PriceAlert, Product } from "@/models";
import { serialize } from "@/lib/serialize";
import { publish } from "@/lib/events";

export type AlertType = "price_drop" | "back_in_stock";
export type AlertStatus = "active" | "triggered" | "dismissed";

/** Default price-drop target: current price −10% (integer cents, min 1). */
export function defaultTargetCents(currentCents: number): number {
  return Math.max(1, Math.round(currentCents * 0.9));
}

/**
 * Pure trigger evaluation (unit-testable without DB).
 * - price_drop triggers when the new price is at/below the target.
 * - back_in_stock triggers when stock goes from 0 to >0.
 */
export function shouldTrigger(alert: {
  type: string;
  targetCents?: number | null;
  status: string;
}, next: { priceCents: number; stock: number; prevStock?: number }): boolean {
  if (alert.status !== "active") return false;
  if (alert.type === "price_drop") {
    if (alert.targetCents == null) return false;
    return next.priceCents <= alert.targetCents;
  }
  if (alert.type === "back_in_stock") {
    const prev = next.prevStock ?? 0;
    return prev <= 0 && next.stock > 0;
  }
  return false;
}

async function hydrateMany(docs: Record<string, unknown>[]) {
  const productIds = [...new Set(docs.map((d) => String(d.productId ?? "")))].filter(Boolean);
  const products = productIds.length
    ? await Product.find({ _id: { $in: productIds } }).select("-priceHistory").lean()
    : [];
  const byId = new Map(products.map((p) => [String(p._id), p]));
  return docs.map((d) => ({
    ...serialize(d as never),
    product: byId.has(String(d.productId)) ? serialize(byId.get(String(d.productId)) as never) : null,
  }));
}

export async function createAlert(
  userId: string,
  input: { productId: string; type: AlertType; targetCents?: number },
) {
  await connectDB();
  const product = await Product.findById(input.productId).lean();
  if (!product || !product.active) throw new ApiError("Product not found.", 404, "NOT_FOUND");

  let targetCents: number | undefined;
  if (input.type === "price_drop") {
    targetCents = input.targetCents ?? defaultTargetCents(product.priceCents as number);
    if (targetCents >= (product.priceCents as number)) {
      throw new ApiError("Your target price must be below the current price.", 400, "VALIDATION");
    }
  }

  // Idempotent per (user, product, type): re-creating an active/triggered
  // alert returns the existing row instead of duplicating it. A dismissed
  // alert is revived to active with the new target.
  const existing = await PriceAlert.findOne({ userId, productId: input.productId, type: input.type });
  if (existing) {
    if (existing.status === "dismissed") {
      existing.status = "active";
      if (targetCents !== undefined) existing.targetCents = targetCents;
      existing.triggeredAt = undefined;
      existing.triggerPriceCents = undefined;
      await existing.save();
      return (await hydrateMany([existing.toJSON() as unknown as Record<string, unknown>]))[0];
    }
    return (await hydrateMany([existing.toJSON() as unknown as Record<string, unknown>]))[0];
  }

  const doc = await PriceAlert.create({
    userId,
    productId: input.productId,
    type: input.type,
    targetCents,
    status: "active",
  });
  publish({ type: "alert.created", entity: "price_alert", entityId: String(doc._id) });
  return (await hydrateMany([doc.toJSON() as unknown as Record<string, unknown>]))[0];
}

export async function listAlerts(userId: string, status?: string) {
  await connectDB();
  const filter: Record<string, unknown> = { userId };
  if (status === "active" || status === "triggered" || status === "dismissed") filter.status = status;
  const docs = await PriceAlert.find(filter).sort({ createdAt: -1 }).limit(100).lean();
  return hydrateMany(docs as unknown as Record<string, unknown>[]);
}

export async function getAlertForUser(userId: string, id: string) {
  await connectDB();
  const doc = await PriceAlert.findOne({ _id: id, userId }).lean();
  if (!doc) throw new ApiError("Alert not found.", 404, "NOT_FOUND");
  return (await hydrateMany([doc as unknown as Record<string, unknown>]))[0];
}

export async function dismissAlert(userId: string, id: string) {
  await connectDB();
  const doc = await PriceAlert.findOne({ _id: id, userId });
  if (!doc) throw new ApiError("Alert not found.", 404, "NOT_FOUND");
  doc.status = "dismissed";
  await doc.save();
  publish({ type: "alert.dismissed", entity: "price_alert", entityId: String(doc._id) });
  return (await hydrateMany([doc.toJSON() as unknown as Record<string, unknown>]))[0];
}

export async function deleteAlert(userId: string, id: string) {
  await connectDB();
  const doc = await PriceAlert.findOne({ _id: id, userId });
  if (!doc) throw new ApiError("Alert not found.", 404, "NOT_FOUND");
  await doc.deleteOne();
  return { deleted: true };
}

/**
 * Evaluate active alerts for a product after a seller price/stock edit.
 * Called synchronously from updateSellerProduct (the existing write path) —
 * no cron, no external delivery. Matches are marked `triggered` with the
 * triggering price recorded; in-app notifications only.
 */
export async function evaluateAlertsForProduct(
  productId: string,
  next: { priceCents: number; stock: number; prevStock?: number },
) {
  await connectDB();
  const candidates = await PriceAlert.find({ productId, status: "active" }).lean();
  let triggered = 0;
  for (const alert of candidates) {
    const hit = shouldTrigger(
      {
        type: alert.type as string,
        targetCents: (alert.targetCents as number | undefined) ?? null,
        status: alert.status as string,
      },
      next,
    );
    if (!hit) continue;
    await PriceAlert.findByIdAndUpdate(alert._id, {
      status: "triggered",
      triggeredAt: new Date(),
      triggerPriceCents: next.priceCents,
    });
    triggered += 1;
    publish({
      type: "alert.triggered",
      entity: "price_alert",
      entityId: String(alert._id),
      payload: { productId, type: alert.type as string, priceCents: next.priceCents },
    });
  }
  return triggered;
}
