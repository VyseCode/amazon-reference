import { test } from "node:test";
import assert from "node:assert/strict";
import { registerSchema, loginSchema, cartItemSchema, reviewSchema, addressSchema, paymentSchema, sellerProductSchema, subscriptionPatchSchema, priceAlertCreateSchema } from "../src/lib/schemas";
import { effectiveUnitCents, FREE_SHIPPING_THRESHOLD_CENTS } from "../src/lib/services/cart-service";
import { transitionStatus, nextDeliveryFor, addMonths } from "../src/lib/services/subscription-service";
import { shouldTrigger, defaultTargetCents } from "../src/lib/services/alert-service";
import { zoneForZip, estimateDates } from "../src/lib/delivery";
import { isTestCard, cardBrand } from "../src/lib/adapters/payment";
import { escapeRegex, clampInt, formatMoney } from "../src/lib/serialize";
import { parsePagination } from "../src/lib/pagination";

test("register schema accepts valid payload and lowercases email", () => {
  const v = registerSchema.parse({ name: "Ada Lovelace", email: "ADA@Example.TEST", password: "Demo1234!" });
  assert.equal(v.email, "ada@example.test");
  assert.equal(v.accountType, "shopper");
});

test("register schema rejects weak password and unknown fields", () => {
  assert.throws(() => registerSchema.parse({ name: "Ada", email: "a@b.co", password: "short" }));
  assert.throws(() => registerSchema.parse({ name: "Ada", email: "a@b.co", password: "Demo1234!", role: "admin" }));
});

test("login schema rejects bad email", () => {
  assert.throws(() => loginSchema.parse({ email: "nope", password: "x" }));
});

test("cart item schema defaults quantity 1 and rejects qty 0", () => {
  const id = "507f1f77bcf86cd799439011";
  const v = cartItemSchema.parse({ productId: id });
  assert.equal(v.quantity, 1);
  assert.throws(() => cartItemSchema.parse({ productId: id, quantity: 0 }));
  assert.throws(() => cartItemSchema.parse({ productId: "bad-id", quantity: 1 }));
});

test("review schema enforces rating 1-5 and body length", () => {
  const id = "507f1f77bcf86cd799439011";
  assert.throws(() => reviewSchema.parse({ productId: id, rating: 6, title: "Great", body: "Long enough body text" }));
  assert.throws(() => reviewSchema.parse({ productId: id, rating: 5, title: "Great", body: "short" }));
  const ok = reviewSchema.parse({ productId: id, rating: 4, title: "Good", body: "Long enough body text here" });
  assert.equal(ok.rating, 4);
});

test("address schema validates ZIP", () => {
  assert.throws(() => addressSchema.parse({ fullName: "Ada L", street: "1 Main St", city: "NYC", state: "NY", zip: "ABC" }));
  const ok = addressSchema.parse({ fullName: "Ada L", street: "1 Main St", city: "NYC", state: "NY", zip: "10001" });
  assert.equal(ok.zip, "10001");
});

test("payment schema strips spaces and validates expiry", () => {
  const ok = paymentSchema.parse({ cardholderName: "Ada L", cardNumber: "4242 4242 4242 4242", expiryMonth: 12, expiryYear: 2030, cvc: "123" });
  assert.equal(ok.cardNumber, "4242424242424242");
  assert.throws(() => paymentSchema.parse({ cardholderName: "Ada L", cardNumber: "4242", expiryMonth: 12, expiryYear: 2030, cvc: "123" }));
});

test("seller product schema requires positive price", () => {
  assert.throws(() => sellerProductSchema.parse({ title: "A fine product", brand: "B", department: "Books", description: "Long enough description", priceCents: 0, stock: 1 }));
});

test("effectiveUnitCents applies subscribe discount in integer cents", () => {
  assert.equal(effectiveUnitCents(1000, false, 15), 1000);
  assert.equal(effectiveUnitCents(1000, true, 15), 850);
  assert.equal(effectiveUnitCents(999, true, 10), 899);
  assert.equal(FREE_SHIPPING_THRESHOLD_CENTS, 3500);
});

test("delivery zones map by ZIP prefix deterministically", () => {
  assert.equal(zoneForZip("10001").zone, "NE");
  assert.equal(zoneForZip("90210").zone, "WC");
  assert.equal(zoneForZip("60601").zone, "MT");
  const est = estimateDates("10001", true);
  assert.equal(est.minDays, 1);
  assert.ok(new Date(est.toISO).getTime() > Date.now());
});

test("test card helpers only accept known simulated numbers", () => {
  assert.equal(isTestCard("4242424242424242"), true);
  assert.equal(isTestCard("4111111111111111"), false);
  assert.equal(cardBrand("4242424242424242"), "Visa");
  assert.equal(cardBrand("5555555555555555"), "Mastercard");
});

test("escapeRegex neutralizes search injection", () => {
  assert.equal(escapeRegex(".*"), "\\.\\*");
  assert.equal(escapeRegex("a+b?"), "a\\+b\\?");
});

test("clampInt and pagination clamp server-side", () => {
  assert.equal(clampInt(9999, 1, 48), 48);
  assert.equal(clampInt(-5, 1, 48), 1);
  const p = parsePagination(new URLSearchParams("page=99999&limit=9999"));
  assert.equal(p.limit, 48);
  assert.equal(p.page, 10000);
});

test("subscription patch schema validates actions and rejects unknown fields", () => {
  assert.equal(subscriptionPatchSchema.parse({ action: "pause" }).action, "pause");
  assert.equal(subscriptionPatchSchema.parse({ frequency: "every2months" }).frequency, "every2months");
  assert.equal(subscriptionPatchSchema.parse({ quantity: 3 }).quantity, 3);
  assert.throws(() => subscriptionPatchSchema.parse({}));
  assert.throws(() => subscriptionPatchSchema.parse({ action: "explode" }));
  assert.throws(() => subscriptionPatchSchema.parse({ quantity: 0 }));
  assert.throws(() => subscriptionPatchSchema.parse({ quantity: 2, hacker: true }));
});

test("subscription status transitions enforce lifecycle rules", () => {
  assert.equal(transitionStatus("active", "pause"), "paused");
  assert.equal(transitionStatus("paused", "resume"), "active");
  assert.equal(transitionStatus("active", "skip_next"), "active");
  assert.equal(transitionStatus("active", "cancel"), "cancelled");
  assert.equal(transitionStatus("paused", "cancel"), "cancelled");
  assert.throws(() => transitionStatus("paused", "pause"));
  assert.throws(() => transitionStatus("active", "resume"));
  assert.throws(() => transitionStatus("paused", "skip_next"));
  // cancelled is terminal
  assert.throws(() => transitionStatus("cancelled", "resume"));
  assert.throws(() => transitionStatus("cancelled", "pause"));
  assert.throws(() => transitionStatus("cancelled", "cancel"));
});

test("subscription next delivery advances by frequency months", () => {
  const from = new Date("2026-01-15T00:00:00.000Z");
  assert.equal(nextDeliveryFor("monthly", from).toISOString().slice(0, 10), "2026-02-15");
  assert.equal(nextDeliveryFor("every2months", from).toISOString().slice(0, 10), "2026-03-15");
  assert.equal(nextDeliveryFor("every3months", from).toISOString().slice(0, 10), "2026-04-15");
  assert.equal(addMonths(from, 1).getMonth(), 1);
});

test("price alert schema allows omitted target (service defaults to -10%) and rejects unknown fields", () => {
  const id = "507f1f77bcf86cd799439011";
  assert.equal(priceAlertCreateSchema.parse({ productId: id, type: "back_in_stock" }).type, "back_in_stock");
  assert.equal(priceAlertCreateSchema.parse({ productId: id, type: "price_drop" }).type, "price_drop");
  assert.equal(priceAlertCreateSchema.parse({ productId: id, type: "price_drop", targetCents: 999 }).targetCents, 999);
  assert.throws(() => priceAlertCreateSchema.parse({ productId: id, type: "price_drop", targetCents: 0 }));
  assert.throws(() => priceAlertCreateSchema.parse({ productId: id, type: "back_in_stock", extra: 1 }));
});

test("default price-drop target is current price minus 10 percent", () => {
  assert.equal(defaultTargetCents(1000), 900);
  assert.equal(defaultTargetCents(18999), 17099);
  assert.equal(defaultTargetCents(1), 1);
});

test("alert trigger evaluation covers price drop, restock, and inactive alerts", () => {
  const drop = { type: "price_drop", targetCents: 900, status: "active" };
  assert.equal(shouldTrigger(drop, { priceCents: 900, stock: 5 }), true);
  assert.equal(shouldTrigger(drop, { priceCents: 899, stock: 5 }), true);
  assert.equal(shouldTrigger(drop, { priceCents: 901, stock: 5 }), false);
  assert.equal(shouldTrigger({ ...drop, status: "triggered" }, { priceCents: 100, stock: 5 }), false);
  assert.equal(shouldTrigger({ ...drop, status: "dismissed" }, { priceCents: 100, stock: 5 }), false);
  assert.equal(shouldTrigger({ type: "price_drop", targetCents: null, status: "active" }, { priceCents: 1, stock: 5 }), false);

  const restock = { type: "back_in_stock", targetCents: null, status: "active" };
  assert.equal(shouldTrigger(restock, { priceCents: 1000, stock: 3, prevStock: 0 }), true);
  assert.equal(shouldTrigger(restock, { priceCents: 1000, stock: 3, prevStock: 2 }), false);
  assert.equal(shouldTrigger(restock, { priceCents: 1000, stock: 0, prevStock: 0 }), false);
});

test("formatMoney renders integer cents", () => {
  assert.equal(formatMoney(1299), "$12.99");
  assert.equal(formatMoney(100000), "$1,000.00");
  assert.equal(formatMoney(0), "$0.00");
});
