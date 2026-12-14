import { connectDB } from "@/lib/db";
import { ApiError } from "@/lib/api";
import { Order, Product, User } from "@/models";
import { serialize } from "@/lib/serialize";
import { publish } from "@/lib/events";
import { evaluateAlertsForProduct } from "@/lib/services/alert-service";

export async function requireSeller(userId: string) {
  await connectDB();
  const user = await User.findById(userId).lean();
  if (!user) throw new ApiError("User not found.", 404, "NOT_FOUND");
  if (user.accountType !== "seller")
    throw new ApiError("Seller account required. Upgrade from the Sell page.", 403, "FORBIDDEN");
  return user;
}

function slugify(title: string) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) + "-" + Date.now().toString(36);
}

export async function listSellerProducts(userId: string) {
  await connectDB();
  await requireSeller(userId);
  const docs = await Product.find({ sellerId: userId }).sort({ createdAt: -1 }).limit(100).select("-priceHistory").lean();
  return docs.map((d) => serialize(d as never));
}

export async function createSellerProduct(userId: string, input: Record<string, unknown>) {
  await connectDB();
  const seller = await requireSeller(userId);
  const title = input.title as string;
  const doc = await Product.create({
    ...input,
    slug: slugify(title),
    sellerId: userId,
    sellerName: seller.storeName || seller.name,
    bullets: [],
    priceHistory: [{ date: new Date().toISOString().slice(0, 10), priceCents: input.priceCents }],
    active: true,
  });
  publish({ type: "product.created", entity: "product", entityId: String(doc._id) });
  return serialize(doc.toJSON() as never);
}

export async function updateSellerProduct(userId: string, productId: string, patch: Record<string, unknown>) {
  await connectDB();
  await requireSeller(userId);
  const doc = await Product.findOne({ _id: productId, sellerId: userId });
  if (!doc) throw new ApiError("Product not found.", 404, "NOT_FOUND");
  const prevStock = doc.stock as number;
  const prevPrice = doc.priceCents as number;
  Object.assign(doc, patch);
  await doc.save();
  // Fan out price-drop / back-in-stock alerts synchronously on the write
  // path (simulated in-app notifications only — no email/SMS/cron).
  if (doc.priceCents !== prevPrice || doc.stock !== prevStock) {
    await evaluateAlertsForProduct(productId, {
      priceCents: doc.priceCents as number,
      stock: doc.stock as number,
      prevStock,
    });
  }
  return serialize(doc.toJSON() as never);
}

export async function deleteSellerProduct(userId: string, productId: string) {
  await connectDB();
  await requireSeller(userId);
  const doc = await Product.findOne({ _id: productId, sellerId: userId });
  if (!doc) throw new ApiError("Product not found.", 404, "NOT_FOUND");
  doc.active = false;
  await doc.save();
  return { deleted: true };
}

export async function listSellerOrders(userId: string) {
  await connectDB();
  await requireSeller(userId);
  const docs = await Order.find({ "items.sellerId": userId }).sort({ createdAt: -1 }).limit(100).lean();
  return docs.map((d) => {
    const s = serialize(d as never);
    const items = (d.items as unknown as Record<string, unknown>[]).filter((i) => String(i.sellerId) === userId);
    s.items = items;
    return s;
  });
}

export async function sellerStats(userId: string) {
  await connectDB();
  await requireSeller(userId);
  const [productCount, orders] = await Promise.all([
    Product.countDocuments({ sellerId: userId, active: true }),
    Order.find({ "items.sellerId": userId }).select("items status totalCents").lean(),
  ]);
  let revenueCents = 0;
  let units = 0;
  for (const o of orders) {
    for (const item of o.items as { sellerId: unknown; unitPriceCents: number; quantity: number }[]) {
      if (String(item.sellerId) === userId) {
        revenueCents += item.unitPriceCents * item.quantity;
        units += item.quantity;
      }
    }
  }
  return { productCount, orderCount: orders.length, revenueCents, unitsSold: units };
}
