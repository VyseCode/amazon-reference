import { connectDB } from "@/lib/db";
import { ApiError } from "@/lib/api";
import { Cart, Product } from "@/models";
import { serialize } from "@/lib/serialize";
import { publish } from "@/lib/events";

export const FREE_SHIPPING_THRESHOLD_CENTS = 3500;
export const SHIPPING_CENTS = 599;
export const TAX_PCT = 8;

export function effectiveUnitCents(priceCents: number, subscribe: boolean, discountPct: number) {
  if (!subscribe || !discountPct) return priceCents;
  return Math.round(priceCents * (1 - discountPct / 100));
}

export async function getOrCreateCart(userId: string) {
  await connectDB();
  let cart = await Cart.findOne({ userId });
  if (!cart) cart = await Cart.create({ userId, items: [] });
  return cart;
}

export async function getCartView(userId: string) {
  await connectDB();
  const cart = await getOrCreateCart(userId);
  const items = cart.items ?? [];
  const productIds = items.map((i) => i.productId);
  const products = productIds.length
    ? await Product.find({ _id: { $in: productIds } }).select("-priceHistory").lean()
    : [];
  const byId = new Map(products.map((p) => [String(p._id), p]));
  let subtotalCents = 0;
  let listSavingsCents = 0;
  let subscribeSavingsCents = 0;
  const viewItems = items.map((item) => {
    const p = byId.get(String(item.productId));
    const price = (p?.priceCents as number) ?? 0;
    const list = (p?.listPriceCents as number) ?? price;
    const unit = effectiveUnitCents(price, Boolean(item.subscribe), (p?.subscribeDiscountPct as number) ?? 0);
    const lineTotal = unit * item.quantity;
    if (!item.savedForLater) {
      subtotalCents += lineTotal;
      listSavingsCents += Math.max(0, list - price) * item.quantity;
      subscribeSavingsCents += Math.max(0, price - unit) * item.quantity;
    }
    return {
      id: String(item._id),
      productId: String(item.productId),
      variant: item.variant ?? "",
      quantity: item.quantity,
      subscribe: Boolean(item.subscribe),
      subscribeFrequency: item.subscribeFrequency ?? "monthly",
      savedForLater: Boolean(item.savedForLater),
      unitPriceCents: unit,
      basePriceCents: price,
      listPriceCents: list,
      lineTotalCents: lineTotal,
      product: p ? serialize(p as never) : null,
    };
  });
  const activeCount = viewItems.filter((i) => !i.savedForLater).reduce((s, i) => s + i.quantity, 0);
  const savingsCents = listSavingsCents + subscribeSavingsCents;
  return {
    id: String(cart._id),
    items: viewItems,
    subtotalCents,
    listSavingsCents,
    subscribeSavingsCents,
    savingsCents,
    itemCount: activeCount,
    freeShippingThresholdCents: FREE_SHIPPING_THRESHOLD_CENTS,
    amountToFreeShippingCents: Math.max(0, FREE_SHIPPING_THRESHOLD_CENTS - subtotalCents),
    qualifiesFreeShipping: subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS,
  };
}

export async function addCartItem(
  userId: string,
  input: { productId: string; variant?: string; quantity: number; subscribe?: boolean; subscribeFrequency?: string },
) {
  await connectDB();
  const product = await Product.findById(input.productId).lean();
  if (!product || !product.active) throw new ApiError("Product not found.", 404, "NOT_FOUND");
  if ((product.stock as number) <= 0) throw new ApiError("This item is out of stock.", 409, "CONFLICT");
  if (input.subscribe && !product.subscribeEligible)
    throw new ApiError("Subscribe & Save is not available for this item.", 400, "VALIDATION");
  const cart = await getOrCreateCart(userId);
  const variant = input.variant ?? "";
  const existing = cart.items.find(
    (i) => String(i.productId) === input.productId && (i.variant ?? "") === variant && !i.savedForLater,
  );
  if (existing) {
    existing.quantity = Math.min(99, existing.quantity + input.quantity);
    if (input.subscribe !== undefined) existing.subscribe = input.subscribe;
    if (input.subscribeFrequency) existing.subscribeFrequency = input.subscribeFrequency as never;
  } else {
    cart.items.push({
      productId: product._id as never,
      variant,
      quantity: input.quantity,
      subscribe: Boolean(input.subscribe),
      subscribeFrequency: (input.subscribeFrequency as never) ?? "monthly",
      savedForLater: false,
    });
  }
  await cart.save();
  publish({ type: "cart.item.added", entity: "cart", entityId: String(cart._id) });
  return getCartView(userId);
}

export async function patchCartItem(
  userId: string,
  itemId: string,
  patch: { quantity?: number; subscribe?: boolean; subscribeFrequency?: string; savedForLater?: boolean },
) {
  await connectDB();
  const cart = await getOrCreateCart(userId);
  const item = cart.items.find((i) => String(i._id) === itemId);
  if (!item) throw new ApiError("Cart item not found.", 404, "NOT_FOUND");
  if (patch.quantity !== undefined) {
    if (patch.quantity <= 0) {
      cart.items = cart.items.filter((i) => String(i._id) !== itemId) as never;
    } else {
      item.quantity = patch.quantity;
    }
  }
  if (patch.subscribe !== undefined) item.subscribe = patch.subscribe;
  if (patch.subscribeFrequency) item.subscribeFrequency = patch.subscribeFrequency as never;
  if (patch.savedForLater !== undefined) item.savedForLater = patch.savedForLater;
  await cart.save();
  return getCartView(userId);
}

export async function removeCartItem(userId: string, itemId: string) {
  await connectDB();
  const cart = await getOrCreateCart(userId);
  const before = cart.items.length;
  cart.items = cart.items.filter((i) => String(i._id) !== itemId) as never;
  if (cart.items.length === before) throw new ApiError("Cart item not found.", 404, "NOT_FOUND");
  await cart.save();
  return getCartView(userId);
}

export async function clearCart(userId: string) {
  await connectDB();
  const cart = await getOrCreateCart(userId);
  cart.items = [] as never;
  await cart.save();
  return getCartView(userId);
}
