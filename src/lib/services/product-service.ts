import { connectDB } from "@/lib/db";
import { ApiError } from "@/lib/api";
import { Product, Review } from "@/models";
import { escapeRegex, serialize } from "@/lib/serialize";
import { parsePagination } from "@/lib/pagination";

export const DEPARTMENTS = [
  "Electronics",
  "Home & Kitchen",
  "Books",
  "Clothing & Accessories",
  "Sports & Outdoors",
  "Beauty",
  "Toys & Games",
  "Grocery",
] as const;

type ProductQuery = {
  q?: string;
  department?: string;
  brand?: string;
  minCents?: number;
  maxCents?: number;
  minRating?: number;
  prime?: boolean;
  deal?: boolean;
  featured?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
};

function sortSpec(sort?: string): Record<string, 1 | -1> {
  switch (sort) {
    case "price-asc":
      return { priceCents: 1 };
    case "price-desc":
      return { priceCents: -1 };
    case "rating":
      return { ratingAvg: -1, ratingCount: -1 };
    case "newest":
      return { createdAt: -1 };
    default:
      return { featured: -1, ratingAvg: -1, ratingCount: -1 };
  }
}

export async function listProducts(query: ProductQuery) {
  await connectDB();
  const { page, limit, skip } = parsePagination(
    new URLSearchParams({
      page: String(query.page ?? 1),
      limit: String(query.limit ?? 24),
    }),
  );
  const filter: Record<string, unknown> = { active: true };
  if (query.department) filter.department = query.department;
  if (query.brand) filter.brand = query.brand;
  if (query.prime) filter.primeEligible = true;
  if (query.deal) filter["deal.isDeal"] = true;
  if (query.featured) filter.featured = true;
  if (query.minRating) filter.ratingAvg = { $gte: query.minRating };
  if (query.minCents !== undefined || query.maxCents !== undefined) {
    filter.priceCents = {};
    if (query.minCents !== undefined) (filter.priceCents as Record<string, number>).$gte = query.minCents;
    if (query.maxCents !== undefined) (filter.priceCents as Record<string, number>).$lte = query.maxCents;
  }
  const q = query.q?.trim().slice(0, 100) ?? "";
  if (q.length >= 2) {
    const rx = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ title: rx }, { brand: rx }, { department: rx }, { description: rx }];
  }
  const [docs, total] = await Promise.all([
    Product.find(filter)
      .sort(sortSpec(query.sort))
      .skip(skip)
      .limit(limit)
      .select("-priceHistory")
      .lean(),
    Product.countDocuments(filter),
  ]);
  const brands = await Product.distinct("brand", { active: true });
  return {
    items: docs.map((d) => serialize(d as never)),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    brands: brands.sort(),
    departments: [...DEPARTMENTS],
  };
}

export async function getProductById(id: string) {
  await connectDB();
  const doc = await Product.findOne({ _id: id, active: true }).lean();
  if (!doc) throw new ApiError("Product not found.", 404, "NOT_FOUND");
  return doc;
}

export async function getProductBySlug(slug: string) {
  await connectDB();
  const doc = await Product.findOne({ slug, active: true }).lean();
  if (!doc) throw new ApiError("Product not found.", 404, "NOT_FOUND");
  return doc;
}

export async function ratingBreakdown(productId: string) {
  await connectDB();
  const counts = await Review.aggregate([
    { $match: { productId: { $eq: (await import("mongoose")).default.Types.ObjectId.createFromHexString(productId) } } },
    { $group: { _id: "$rating", n: { $sum: 1 } } },
  ]);
  const breakdown = [5, 4, 3, 2, 1].map((star) => {
    const row = counts.find((c: { _id: number }) => c._id === star);
    return { star, count: row ? row.n : 0 };
  });
  const total = breakdown.reduce((s, b) => s + b.count, 0);
  return breakdown.map((b) => ({
    ...b,
    pct: total === 0 ? 0 : Math.round((b.count / total) * 100),
  }));
}

export async function recomputeRating(productId: string) {
  await connectDB();
  const agg = await Review.aggregate([
    { $match: { productId: { $eq: (await import("mongoose")).default.Types.ObjectId.createFromHexString(productId) } } },
    { $group: { _id: null, avg: { $avg: "$rating" }, n: { $sum: 1 } } },
  ]);
  const avg = agg[0]?.avg ?? 0;
  const n = agg[0]?.n ?? 0;
  await Product.findByIdAndUpdate(productId, {
    ratingAvg: Math.round(avg * 10) / 10,
    ratingCount: n,
  });
}

export async function bundleFor(productId: string) {
  await connectDB();
  const product = await Product.findById(productId).select("bundleWith title priceCents").lean();
  if (!product) throw new ApiError("Product not found.", 404, "NOT_FOUND");
  const slugs: string[] = (product.bundleWith as string[]) ?? [];
  if (slugs.length === 0) return { items: [], totalCents: 0 };
  const docs = await Product.find({ slug: { $in: slugs }, active: true }).select("-priceHistory").lean();
  const items = docs.map((d) => serialize(d as never));
  const totalCents = docs.reduce((s, d) => s + (d.priceCents as number), 0);
  return { items, totalCents };
}

export async function priceHistoryFor(productId: string) {
  await connectDB();
  const doc = await Product.findById(productId).select("priceHistory priceCents title").lean();
  if (!doc) throw new ApiError("Product not found.", 404, "NOT_FOUND");
  const history = (doc.priceHistory as { date: string; priceCents: number }[]) ?? [];
  const prices = history.map((h) => h.priceCents);
  return {
    history,
    currentCents: doc.priceCents as number,
    lowCents: prices.length ? Math.min(...prices) : (doc.priceCents as number),
    highCents: prices.length ? Math.max(...prices) : (doc.priceCents as number),
    avgCents: prices.length ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : (doc.priceCents as number),
  };
}

export async function listDeals() {
  await connectDB();
  const docs = await Product.find({ active: true, "deal.isDeal": true })
    .sort({ "deal.claimedPct": -1 })
    .limit(24)
    .select("-priceHistory")
    .lean();
  const now = Date.now();
  const ends = new Date(now + 1000 * 60 * 60 * 7 + 1000 * 60 * 23);
  return {
    items: docs.map((d) => serialize(d as never)),
    endsAt: ends.toISOString(),
    serverNow: new Date(now).toISOString(),
  };
}
