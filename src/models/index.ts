import { models, model, Schema, type InferSchemaType, type Model } from "mongoose";

// NOTE: a generic getModel<T>(name, schema: Schema) helper makes tsc explode
// (InferSchemaType instantiation blowup -> OOM). Each model below uses the
// annotated direct pattern instead: `const X: Model<T> = models.X ?? model<T>(...)`.
function cachedModel<T>(name: string, schema: Schema<T>): Model<T> {
  const existing = (models as Record<string, Model<T> | undefined>)[name];
  return existing ?? model<T>(name, schema);
}

const userSchema = new Schema(
  {
    seedKey: { type: String, unique: true, sparse: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    accountType: { type: String, enum: ["shopper", "seller"], default: "shopper" },
    storeName: { type: String, trim: true, maxlength: 80, default: "" },
    primeMember: { type: Boolean, default: false },
  },
  { timestamps: true, strict: true },
);
userSchema.index({ email: 1 }, { unique: true });
export const User: Model<InferSchemaType<typeof userSchema>> = cachedModel("User", userSchema);

const productSchema = new Schema(
  {
    seedKey: { type: String, unique: true, sparse: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 300 },
    brand: { type: String, required: true, trim: true, maxlength: 80 },
    department: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, required: true, maxlength: 4000 },
    bullets: { type: [String], default: [] },
    priceCents: { type: Number, required: true, min: 1 },
    listPriceCents: { type: Number, min: 1 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    sellerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    sellerName: { type: String, required: true, trim: true },
    primeEligible: { type: Boolean, default: false },
    subscribeEligible: { type: Boolean, default: false },
    subscribeDiscountPct: { type: Number, min: 0, max: 30, default: 0 },
    sizes: { type: [String], default: [] },
    colors: { type: [String], default: [] },
    gradient: { type: String, default: "linear-gradient(135deg,#232f3e,#37475a)" },
    ratingAvg: { type: Number, min: 0, max: 5, default: 0 },
    ratingCount: { type: Number, min: 0, default: 0 },
    deal: {
      isDeal: { type: Boolean, default: false },
      claimedPct: { type: Number, min: 0, max: 100, default: 0 },
      endsAt: { type: Date },
    },
    priceHistory: {
      type: [
        new Schema(
          {
            date: { type: String, required: true },
            priceCents: { type: Number, required: true, min: 1 },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    bundleWith: { type: [String], default: [] },
    featured: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
  },
  { timestamps: true, strict: true },
);
productSchema.index({ department: 1, priceCents: 1 });
productSchema.index({ brand: 1 });
productSchema.index({ sellerId: 1, createdAt: -1 });
productSchema.index({ title: "text", brand: "text", department: "text", description: "text" });
productSchema.index({ "deal.isDeal": 1, "deal.claimedPct": -1 });
export const Product: Model<InferSchemaType<typeof productSchema>> = cachedModel("Product", productSchema);

const cartItemSub = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    variant: { type: String, trim: true, maxlength: 80, default: "" },
    quantity: { type: Number, required: true, min: 1, max: 99 },
    subscribe: { type: Boolean, default: false },
    subscribeFrequency: { type: String, enum: ["monthly", "every2months", "every3months"], default: "monthly" },
    savedForLater: { type: Boolean, default: false },
  },
  { _id: true },
);

const cartSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    items: { type: [cartItemSub], default: [] },
  },
  { timestamps: true, strict: true },
);
export const Cart: Model<InferSchemaType<typeof cartSchema>> = cachedModel("Cart", cartSchema);

const addressSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    label: { type: String, trim: true, maxlength: 40, default: "Home" },
    fullName: { type: String, required: true, trim: true, maxlength: 80 },
    street: { type: String, required: true, trim: true, maxlength: 160 },
    city: { type: String, required: true, trim: true, maxlength: 80 },
    state: { type: String, required: true, trim: true, maxlength: 40 },
    zip: { type: String, required: true, trim: true, maxlength: 12 },
    country: { type: String, trim: true, maxlength: 60, default: "United States" },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true, strict: true },
);
addressSchema.index({ userId: 1, createdAt: -1 });
export const Address: Model<InferSchemaType<typeof addressSchema>> = cachedModel("Address", addressSchema);

const paymentMethodSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    brand: { type: String, required: true, trim: true },
    last4: { type: String, required: true, maxlength: 4 },
    expiryMonth: { type: Number, required: true, min: 1, max: 12 },
    expiryYear: { type: Number, required: true },
    cardholderName: { type: String, required: true, trim: true },
    isDefault: { type: Boolean, default: false },
    simulated: { type: Boolean, default: true },
  },
  { timestamps: true, strict: true },
);
paymentMethodSchema.index({ userId: 1, createdAt: -1 });
export const PaymentMethod: Model<InferSchemaType<typeof paymentMethodSchema>> = cachedModel("PaymentMethod", paymentMethodSchema);

const orderItemSub = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    title: { type: String, required: true },
    brand: { type: String, default: "" },
    variant: { type: String, default: "" },
    quantity: { type: Number, required: true, min: 1 },
    unitPriceCents: { type: Number, required: true, min: 0 },
    listPriceCents: { type: Number, min: 0 },
    subscribe: { type: Boolean, default: false },
    subscribeFrequency: { type: String, default: "" },
    sellerId: { type: Schema.Types.ObjectId, ref: "User" },
    sellerName: { type: String, default: "" },
  },
  { _id: false },
);

const trackingStepSub = new Schema(
  {
    label: { type: String, required: true },
    status: { type: String, enum: ["done", "current", "upcoming"], required: true },
    at: { type: Date },
    note: { type: String, default: "" },
  },
  { _id: false },
);

const orderSchema = new Schema(
  {
    seedKey: { type: String, unique: true, sparse: true },
    orderNumber: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    items: { type: [orderItemSub], required: true },
    subtotalCents: { type: Number, required: true, min: 0 },
    shippingCents: { type: Number, required: true, min: 0 },
    taxCents: { type: Number, required: true, min: 0 },
    totalCents: { type: Number, required: true, min: 0 },
    savingsCents: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ["placed", "shipped", "out_for_delivery", "delivered", "cancelled", "returned"],
      default: "placed",
    },
    addressSnapshot: { type: Schema.Types.Mixed, required: true },
    paymentLast4: { type: String, default: "" },
    paymentBrand: { type: String, default: "" },
    authCode: { type: String, default: "" },
    trackingSteps: { type: [trackingStepSub], default: [] },
    estimatedDelivery: { type: Date },
    returnRequested: { type: Boolean, default: false },
    returnReason: { type: String, default: "" },
  },
  { timestamps: true, strict: true },
);
orderSchema.index({ userId: 1, createdAt: -1, _id: -1 });
orderSchema.index({ "items.sellerId": 1, createdAt: -1 });
export const Order: Model<InferSchemaType<typeof orderSchema>> = cachedModel("Order", orderSchema);

const reviewSchema = new Schema(
  {
    seedKey: { type: String, unique: true, sparse: true },
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    authorName: { type: String, required: true, trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    body: { type: String, required: true, maxlength: 4000 },
    helpfulCount: { type: Number, default: 0, min: 0 },
    helpfulVoters: { type: [Schema.Types.ObjectId], default: [] },
    verifiedPurchase: { type: Boolean, default: false },
  },
  { timestamps: true, strict: true },
);
reviewSchema.index({ productId: 1, createdAt: -1, _id: -1 });
reviewSchema.index({ productId: 1, userId: 1 }, { unique: true });
export const Review: Model<InferSchemaType<typeof reviewSchema>> = cachedModel("Review", reviewSchema);

const questionSchema = new Schema(
  {
    seedKey: { type: String, unique: true, sparse: true },
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    authorName: { type: String, required: true, trim: true },
    question: { type: String, required: true, trim: true, maxlength: 500 },
    answer: { type: String, trim: true, maxlength: 2000, default: "" },
    answeredBy: { type: String, trim: true, default: "" },
    answeredAt: { type: Date },
  },
  { timestamps: true, strict: true },
);
questionSchema.index({ productId: 1, createdAt: -1 });
export const Question: Model<InferSchemaType<typeof questionSchema>> = cachedModel("Question", questionSchema);

const wishlistSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
  },
  { timestamps: true, strict: true },
);
wishlistSchema.index({ userId: 1, productId: 1 }, { unique: true });
wishlistSchema.index({ userId: 1, createdAt: -1 });
export const Wishlist: Model<InferSchemaType<typeof wishlistSchema>> = cachedModel("Wishlist", wishlistSchema);

const subscriptionSchema = new Schema(
  {
    seedKey: { type: String, unique: true, sparse: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    variant: { type: String, trim: true, maxlength: 80, default: "" },
    quantity: { type: Number, required: true, min: 1, max: 99, default: 1 },
    frequency: { type: String, enum: ["monthly", "every2months", "every3months"], default: "monthly" },
    discountPct: { type: Number, min: 0, max: 30, default: 0 },
    status: { type: String, enum: ["active", "paused", "cancelled"], default: "active" },
    nextDeliveryAt: { type: Date },
    lastOrderId: { type: Schema.Types.ObjectId, ref: "Order" },
    skippedCount: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true, strict: true },
);
subscriptionSchema.index({ userId: 1, status: 1, createdAt: -1 });
subscriptionSchema.index({ userId: 1, productId: 1, variant: 1 }, { unique: true });
export const Subscription: Model<InferSchemaType<typeof subscriptionSchema>> = cachedModel("Subscription", subscriptionSchema);

const priceAlertSchema = new Schema(
  {
    seedKey: { type: String, unique: true, sparse: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    type: { type: String, enum: ["price_drop", "back_in_stock"], required: true },
    targetCents: { type: Number, min: 1 },
    status: { type: String, enum: ["active", "triggered", "dismissed"], default: "active" },
    triggeredAt: { type: Date },
    triggerPriceCents: { type: Number, min: 0 },
  },
  { timestamps: true, strict: true },
);
priceAlertSchema.index({ userId: 1, status: 1, createdAt: -1 });
priceAlertSchema.index({ userId: 1, productId: 1, type: 1 }, { unique: true });
priceAlertSchema.index({ productId: 1, status: 1, type: 1 });
export const PriceAlert: Model<InferSchemaType<typeof priceAlertSchema>> = cachedModel("PriceAlert", priceAlertSchema);
