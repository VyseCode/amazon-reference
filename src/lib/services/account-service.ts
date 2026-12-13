import { connectDB } from "@/lib/db";
import { ApiError } from "@/lib/api";
import { Address, PaymentMethod, User, Wishlist, Product } from "@/models";
import { serialize } from "@/lib/serialize";
import { isTestCard, cardBrand } from "@/lib/adapters/payment";
import { publish } from "@/lib/events";

export async function listAddresses(userId: string) {
  await connectDB();
  const docs = await Address.find({ userId }).sort({ isDefault: -1, createdAt: -1 }).lean();
  return docs.map((d) => serialize(d as never));
}

export async function createAddress(userId: string, input: Record<string, unknown>) {
  await connectDB();
  const existing = await Address.countDocuments({ userId });
  const isDefault = existing === 0 ? true : Boolean(input.isDefault);
  if (isDefault) await Address.updateMany({ userId }, { isDefault: false });
  const doc = await Address.create({ ...input, userId, isDefault });
  return serialize(doc.toJSON() as never);
}

export async function updateAddress(userId: string, id: string, patch: Record<string, unknown>) {
  await connectDB();
  const doc = await Address.findOne({ _id: id, userId });
  if (!doc) throw new ApiError("Address not found.", 404, "NOT_FOUND");
  if (patch.isDefault === true) await Address.updateMany({ userId }, { isDefault: false });
  Object.assign(doc, patch);
  await doc.save();
  return serialize(doc.toJSON() as never);
}

export async function deleteAddress(userId: string, id: string) {
  await connectDB();
  const doc = await Address.findOne({ _id: id, userId });
  if (!doc) throw new ApiError("Address not found.", 404, "NOT_FOUND");
  const wasDefault = doc.isDefault;
  await doc.deleteOne();
  if (wasDefault) {
    const next = await Address.findOne({ userId }).sort({ createdAt: -1 });
    if (next) {
      next.isDefault = true;
      await next.save();
    }
  }
  return { deleted: true };
}

export async function listPayments(userId: string) {
  await connectDB();
  const docs = await PaymentMethod.find({ userId }).sort({ isDefault: -1, createdAt: -1 }).lean();
  return docs.map((d) => serialize(d as never));
}

export async function createPayment(
  userId: string,
  input: { cardholderName: string; cardNumber: string; expiryMonth: number; expiryYear: number; isDefault?: boolean },
) {
  await connectDB();
  if (!isTestCard(input.cardNumber))
    throw new ApiError("Only simulated test cards are accepted. Use 4242 4242 4242 4242.", 400, "VALIDATION");
  const existing = await PaymentMethod.countDocuments({ userId });
  const isDefault = existing === 0 ? true : Boolean(input.isDefault);
  if (isDefault) await PaymentMethod.updateMany({ userId }, { isDefault: false });
  const doc = await PaymentMethod.create({
    userId,
    brand: cardBrand(input.cardNumber),
    last4: input.cardNumber.slice(-4),
    expiryMonth: input.expiryMonth,
    expiryYear: input.expiryYear,
    cardholderName: input.cardholderName,
    isDefault,
    simulated: true,
  });
  return serialize(doc.toJSON() as never);
}

export async function deletePayment(userId: string, id: string) {
  await connectDB();
  const doc = await PaymentMethod.findOne({ _id: id, userId });
  if (!doc) throw new ApiError("Payment method not found.", 404, "NOT_FOUND");
  const wasDefault = doc.isDefault;
  await doc.deleteOne();
  if (wasDefault) {
    const next = await PaymentMethod.findOne({ userId }).sort({ createdAt: -1 });
    if (next) {
      next.isDefault = true;
      await next.save();
    }
  }
  return { deleted: true };
}

export async function listWishlist(userId: string) {
  await connectDB();
  const rows = await Wishlist.find({ userId }).sort({ createdAt: -1 }).lean();
  if (rows.length === 0) return [];
  const products = await Product.find({ _id: { $in: rows.map((r) => r.productId) } }).select("-priceHistory").lean();
  const byId = new Map(products.map((p) => [String(p._id), p]));
  return rows
    .filter((r) => byId.has(String(r.productId)))
    .map((r) => ({
      id: String(r._id),
      productId: String(r.productId),
      createdAt: r.createdAt,
      product: serialize(byId.get(String(r.productId)) as never),
    }));
}

export async function addWishlist(userId: string, productId: string) {
  await connectDB();
  const product = await Product.findById(productId).lean();
  if (!product) throw new ApiError("Product not found.", 404, "NOT_FOUND");
  const doc = await Wishlist.findOneAndUpdate(
    { userId, productId },
    { $setOnInsert: { userId, productId } },
    { upsert: true, new: true },
  ).lean();
  return { id: String(doc?._id), productId, added: true };
}

export async function removeWishlist(userId: string, productId: string) {
  await connectDB();
  await Wishlist.deleteOne({ userId, productId });
  return { removed: true };
}

export async function becomeSeller(userId: string, storeName?: string) {
  await connectDB();
  const user = await User.findById(userId);
  if (!user) throw new ApiError("User not found.", 404, "NOT_FOUND");
  if (user.accountType !== "seller") {
    user.accountType = "seller";
    user.storeName = storeName?.trim() || `${user.name}'s Store`;
    await user.save();
  }
  publish({ type: "seller.become", entity: "user", entityId: userId });
  return { id: userId, accountType: user.accountType, storeName: user.storeName };
}
