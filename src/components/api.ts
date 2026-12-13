export type ApiEnvelope<T> = { ok: boolean; data?: T; error?: { code: string; message: string }; meta?: Record<string, unknown> };

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });
  const body = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!res.ok || !body?.ok) {
    const msg = body?.error?.message ?? `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return body.data as T;
}

export const api = {
  get: <T>(path: string) => apiFetch<T>(path),
  post: <T>(path: string, data?: unknown) =>
    apiFetch<T>(path, { method: "POST", body: data === undefined ? undefined : JSON.stringify(data) }),
  patch: <T>(path: string, data: unknown) =>
    apiFetch<T>(path, { method: "PATCH", body: JSON.stringify(data) }),
  delete: <T>(path: string) => apiFetch<T>(path, { method: "DELETE" }),
};

export type Product = {
  id: string;
  slug: string;
  title: string;
  brand: string;
  department: string;
  description: string;
  bullets?: string[];
  priceCents: number;
  listPriceCents?: number;
  stock: number;
  sellerId: string;
  sellerName: string;
  primeEligible: boolean;
  subscribeEligible: boolean;
  subscribeDiscountPct: number;
  sizes?: string[];
  colors?: string[];
  gradient?: string;
  ratingAvg: number;
  ratingCount: number;
  deal?: { isDeal: boolean; claimedPct: number; endsAt?: string };
  featured?: boolean;
};

export type User = {
  id: string;
  name: string;
  email: string;
  accountType: "shopper" | "seller";
  storeName?: string;
  primeMember?: boolean;
};

export type CartView = {
  id: string;
  items: CartItemView[];
  subtotalCents: number;
  listSavingsCents: number;
  subscribeSavingsCents: number;
  savingsCents: number;
  itemCount: number;
  freeShippingThresholdCents: number;
  amountToFreeShippingCents: number;
  qualifiesFreeShipping: boolean;
};

export type CartItemView = {
  id: string;
  productId: string;
  variant: string;
  quantity: number;
  subscribe: boolean;
  subscribeFrequency: string;
  savedForLater: boolean;
  unitPriceCents: number;
  basePriceCents: number;
  listPriceCents: number;
  lineTotalCents: number;
  product: Product | null;
};

export type Address = {
  id: string;
  label: string;
  fullName: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  isDefault: boolean;
};

export type PaymentMethod = {
  id: string;
  brand: string;
  last4: string;
  expiryMonth: number;
  expiryYear: number;
  cardholderName: string;
  isDefault: boolean;
  simulated: boolean;
};

export type Order = {
  id: string;
  orderNumber: string;
  items: OrderItem[];
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  savingsCents: number;
  status: string;
  addressSnapshot: Record<string, string>;
  paymentLast4: string;
  paymentBrand: string;
  authCode: string;
  trackingSteps: { label: string; status: string; at?: string; note?: string }[];
  estimatedDelivery?: string;
  returnRequested?: boolean;
  returnReason?: string;
  createdAt: string;
};

export type OrderItem = {
  productId: string;
  title: string;
  brand: string;
  variant: string;
  quantity: number;
  unitPriceCents: number;
  listPriceCents: number;
  subscribe: boolean;
  subscribeFrequency: string;
  sellerId: string;
  sellerName: string;
};
