import { z } from "zod";

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
    email: z.string().trim().toLowerCase().email("Enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128)
      .regex(/[A-Za-z]/, "Password must contain a letter")
      .regex(/\d/, "Password must contain a number"),
    accountType: z.enum(["shopper", "seller"]).optional().default("shopper"),
  })
  .strict();

export const loginSchema = z
  .object({
    email: z.string().trim().toLowerCase().email("Enter a valid email address"),
    password: z.string().min(1, "Password is required").max(128),
  })
  .strict();

export const profilePatchSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: "Nothing to update" });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(128),
    newPassword: z
      .string()
      .min(8)
      .max(128)
      .regex(/[A-Za-z]/)
      .regex(/\d/),
  })
  .strict();

export const addressSchema = z
  .object({
    label: z.string().trim().min(1).max(40).optional(),
    fullName: z.string().trim().min(2).max(80),
    street: z.string().trim().min(3).max(160),
    city: z.string().trim().min(2).max(80),
    state: z.string().trim().min(2).max(40),
    zip: z.string().trim().regex(/^\d{5}(-\d{4})?$/, "Enter a valid ZIP code"),
    country: z.string().trim().min(2).max(60).optional(),
    isDefault: z.boolean().optional(),
  })
  .strict();

export const addressPatchSchema = addressSchema
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: "Nothing to update" });

export const paymentSchema = z
  .object({
    cardholderName: z.string().trim().min(2).max(80),
    cardNumber: z
      .string()
      .trim()
      .transform((v) => v.replace(/\s/g, ""))
      .pipe(z.string().regex(/^\d{13,19}$/, "Enter a valid card number")),
    expiryMonth: z.number().int().min(1).max(12),
    expiryYear: z.number().int().min(2026).max(2040),
    cvc: z.string().trim().regex(/^\d{3,4}$/, "Enter a valid CVC"),
    isDefault: z.boolean().optional(),
  })
  .strict();

export const cartItemSchema = z
  .object({
    productId: objectId,
    variant: z.string().trim().max(80).optional(),
    quantity: z.number().int().min(1).max(99).default(1),
    subscribe: z.boolean().optional().default(false),
    subscribeFrequency: z.enum(["monthly", "every2months", "every3months"]).optional(),
  })
  .strict();

export const cartItemPatchSchema = z
  .object({
    quantity: z.number().int().min(0).max(99).optional(),
    subscribe: z.boolean().optional(),
    subscribeFrequency: z.enum(["monthly", "every2months", "every3months"]).optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: "Nothing to update" });

export const orderSchema = z
  .object({
    addressId: objectId,
    paymentId: objectId,
  })
  .strict();

export const reviewSchema = z
  .object({
    productId: objectId,
    rating: z.number().int().min(1).max(5),
    title: z.string().trim().min(3).max(140),
    body: z.string().trim().min(10).max(4000),
  })
  .strict();

export const questionSchema = z
  .object({
    productId: objectId,
    question: z.string().trim().min(8).max(500),
  })
  .strict();

export const wishlistSchema = z
  .object({ productId: objectId })
  .strict();

export const sellerProductSchema = z
  .object({
    title: z.string().trim().min(5).max(200),
    brand: z.string().trim().min(1).max(80),
    department: z.string().trim().min(1).max(80),
    description: z.string().trim().min(10).max(4000),
    priceCents: z.number().int().min(1).max(100000000),
    listPriceCents: z.number().int().min(1).max(100000000).optional(),
    stock: z.number().int().min(0).max(100000),
    primeEligible: z.boolean().optional().default(false),
    subscribeEligible: z.boolean().optional().default(false),
    subscribeDiscountPct: z.number().int().min(0).max(30).optional(),
    sizes: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
    colors: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
    gradient: z.string().trim().max(120).optional(),
  })
  .strict();

export const sellerProductPatchSchema = sellerProductSchema
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: "Nothing to update" });

export const becomeSellerSchema = z.object({}).strict();

export const zipQuerySchema = z.object({
  zip: z.string().trim().regex(/^\d{5}(-\d{4})?$/, "Enter a valid 5-digit ZIP"),
});

export const subscriptionFrequencySchema = z.enum(["monthly", "every2months", "every3months"]);

export const subscriptionPatchSchema = z
  .object({
    status: z.enum(["active", "paused", "cancelled"]).optional(),
    frequency: subscriptionFrequencySchema.optional(),
    quantity: z.number().int().min(1).max(99).optional(),
    action: z.enum(["pause", "resume", "skip_next", "cancel"]).optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: "Nothing to update" });

export const priceAlertCreateSchema = z
  .object({
    productId: objectId,
    type: z.enum(["price_drop", "back_in_stock"]),
    // Optional for price_drop: the service defaults to current price −10%.
    targetCents: z.number().int().min(1).max(100000000).optional(),
  })
  .strict();

export const priceAlertPatchSchema = z
  .object({
    status: z.enum(["dismissed", "active"]),
  })
  .strict();
