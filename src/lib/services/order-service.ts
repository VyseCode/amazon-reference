import { connectDB } from "@/lib/db";
import { ApiError } from "@/lib/api";
import { Address, Order, PaymentMethod, Product } from "@/models";
import { serialize } from "@/lib/serialize";
import { publish } from "@/lib/events";
import { paymentAdapter } from "@/lib/adapters/payment";
import { getCartView, effectiveUnitCents, FREE_SHIPPING_THRESHOLD_CENTS, SHIPPING_CENTS, TAX_PCT } from "@/lib/services/cart-service";
import { estimateDates } from "@/lib/delivery";
import { upsertSubscriptionFromOrder } from "@/lib/services/subscription-service";

function trackingFor(status: string, placedAt: Date) {
  const steps = [
    { label: "Order placed", key: "placed" },
    { label: "Shipped", key: "shipped" },
    { label: "Out for delivery", key: "out_for_delivery" },
    { label: "Delivered", key: "delivered" },
  ];
  const order = ["placed", "shipped", "out_for_delivery", "delivered"];
  const idx = order.indexOf(status);
  return steps.map((s, i) => ({
    label: s.label,
    status: i < idx ? "done" : i === idx ? "current" : "upcoming",
    at: i <= idx ? placedAt : undefined,
    note: i === idx ? "Simulated tracking — no carrier scan exists." : "",
  }));
}

export async function placeOrder(userId: string, addressId: string, paymentId: string) {
  await connectDB();
  const cartView = await getCartView(userId);
  const activeItems = cartView.items.filter((i) => !i.savedForLater);
  if (activeItems.length === 0) throw new ApiError("Your cart is empty.", 400, "VALIDATION");

  const address = await Address.findOne({ _id: addressId, userId }).lean();
  if (!address) throw new ApiError("Shipping address not found.", 404, "NOT_FOUND");
  const payment = await PaymentMethod.findOne({ _id: paymentId, userId }).lean();
  if (!payment) throw new ApiError("Payment method not found.", 404, "NOT_FOUND");

  // Recompute totals server-side from DB prices (never trust client).
  const productIds = activeItems.map((i) => i.productId);
  const products = await Product.find({ _id: { $in: productIds } }).lean();
  const byId = new Map(products.map((p) => [String(p._id), p]));
  let subtotalCents = 0;
  let savingsCents = 0;
  const orderItems = activeItems.map((item) => {
    const p = byId.get(item.productId);
    if (!p) throw new ApiError("A cart item is no longer available.", 409, "CONFLICT");
    if ((p.stock as number) < item.quantity)
      throw new ApiError(`Only ${p.stock} left in stock for ${p.title}.`, 409, "CONFLICT");
    const unit = effectiveUnitCents(p.priceCents as number, item.subscribe, (p.subscribeDiscountPct as number) ?? 0);
    subtotalCents += unit * item.quantity;
    savingsCents += Math.max(0, ((p.listPriceCents as number) ?? (p.priceCents as number)) - unit) * item.quantity;
    return {
      productId: p._id,
      title: p.title as string,
      brand: p.brand as string,
      variant: item.variant,
      quantity: item.quantity,
      unitPriceCents: unit,
      listPriceCents: (p.listPriceCents as number) ?? (p.priceCents as number),
      subscribe: item.subscribe,
      subscribeFrequency: item.subscribe ? item.subscribeFrequency : "",
      sellerId: p.sellerId,
      sellerName: p.sellerName as string,
    };
  });

  const shippingCents = subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : SHIPPING_CENTS;
  const taxCents = Math.round((subtotalCents * TAX_PCT) / 100);
  const totalCents = subtotalCents + shippingCents + taxCents;

  const charge = await paymentAdapter.charge({
    amountCents: totalCents,
    cardLast4: payment.last4 as string,
  });
  if (!charge.approved) throw new ApiError(charge.message, 402, "PAYMENT_DECLINED");

  // Decrement stock atomically per item.
  for (const item of orderItems) {
    await Product.findByIdAndUpdate(item.productId, { $inc: { stock: -item.quantity } });
  }

  const zip = address.zip as string;
  const est = estimateDates(zip, orderItems.some((i) => {
    const p = byId.get(String(i.productId));
    return Boolean(p?.primeEligible);
  }));

  const orderNumber = `AMZ-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 900 + 100)}`;
  const order = await Order.create({
    orderNumber,
    userId,
    items: orderItems,
    subtotalCents,
    shippingCents,
    taxCents,
    totalCents,
    savingsCents,
    status: "placed",
    addressSnapshot: {
      fullName: address.fullName,
      street: address.street,
      city: address.city,
      state: address.state,
      zip: address.zip,
      country: address.country,
    },
    paymentLast4: payment.last4,
    paymentBrand: payment.brand,
    authCode: charge.authCode,
    trackingSteps: trackingFor("placed", new Date()),
    estimatedDelivery: new Date(est.toISO),
  });

  // Persist recurring plans for Subscribe & Save lines (simulated — no
  // recurring charges; nextDeliveryAt is computed/displayed only).
  // Cancelling this order later does NOT delete the subscription.
  for (const item of orderItems) {
    if (!item.subscribe) continue;
    const p = byId.get(String(item.productId));
    await upsertSubscriptionFromOrder({
      userId,
      productId: String(item.productId),
      variant: item.variant,
      quantity: item.quantity,
      frequency: item.subscribeFrequency || "monthly",
      discountPct: (p?.subscribeDiscountPct as number) ?? 0,
      orderId: String(order._id),
    });
  }

  // Clear purchased items from cart (keep saved-for-later).
  const { Cart } = await import("@/models");
  const cart = await Cart.findOne({ userId });
  if (cart) {
    cart.items = cart.items.filter((i) => i.savedForLater) as never;
    await cart.save();
  }

  publish({ type: "order.placed", entity: "order", entityId: String(order._id) });
  return serialize(order.toJSON() as never);
}

export async function listOrders(userId: string, page = 1, limit = 20) {
  await connectDB();
  const safePage = Math.min(10000, Math.max(1, Math.floor(page) || 1));
  const safeLimit = Math.min(48, Math.max(1, Math.floor(limit) || 20));
  const [docs, total] = await Promise.all([
    Order.find({ userId }).sort({ createdAt: -1, _id: -1 }).skip((safePage - 1) * safeLimit).limit(safeLimit).lean(),
    Order.countDocuments({ userId }),
  ]);
  return {
    items: docs.map((d) => serialize(d as never)),
    total,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.max(1, Math.ceil(total / safeLimit)),
  };
}

export async function getOrderForUser(userId: string, orderId: string) {
  await connectDB();
  const doc = await Order.findOne({ _id: orderId, userId }).lean();
  if (!doc) throw new ApiError("Order not found.", 404, "NOT_FOUND");
  return doc;
}

export async function cancelOrder(userId: string, orderId: string) {
  await connectDB();
  const order = await Order.findOne({ _id: orderId, userId });
  if (!order) throw new ApiError("Order not found.", 404, "NOT_FOUND");
  if (order.status !== "placed")
    throw new ApiError("This order can no longer be cancelled (already shipped or closed).", 409, "CONFLICT");
  for (const item of order.items) {
    await Product.findByIdAndUpdate(item.productId, { $inc: { stock: item.quantity } });
  }
  order.status = "cancelled";
  order.trackingSteps = trackingFor("placed", order.createdAt as Date).map((s) => ({
    ...s,
    label: s.label === "Order placed" ? "Order cancelled" : s.label,
    status: s.label === "Order placed" ? ("current" as const) : ("upcoming" as const),
  })) as never;
  await order.save();
  publish({ type: "order.cancelled", entity: "order", entityId: String(order._id) });
  return serialize(order.toJSON() as never);
}

export async function requestReturn(userId: string, orderId: string, reason: string) {
  await connectDB();
  const order = await Order.findOne({ _id: orderId, userId });
  if (!order) throw new ApiError("Order not found.", 404, "NOT_FOUND");
  if (order.status !== "delivered")
    throw new ApiError("Returns are available after delivery.", 409, "CONFLICT");
  if (order.returnRequested) throw new ApiError("A return was already requested for this order.", 409, "CONFLICT");
  order.returnRequested = true;
  order.returnReason = reason;
  order.status = "returned";
  await order.save();
  publish({ type: "order.return_requested", entity: "order", entityId: String(order._id) });
  return serialize(order.toJSON() as never);
}

export async function advanceOrderStatus(orderId: string, status: string) {
  await connectDB();
  const order = await Order.findById(orderId);
  if (!order) throw new ApiError("Order not found.", 404, "NOT_FOUND");
  order.status = status as never;
  order.trackingSteps = trackingFor(status, order.createdAt as Date) as never;
  await order.save();
  return serialize(order.toJSON() as never);
}
