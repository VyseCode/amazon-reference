import { connectDB } from "@/lib/db";
import { ApiError } from "@/lib/api";
import { Product, Question, Review, User } from "@/models";
import { serialize } from "@/lib/serialize";
import { recomputeRating } from "@/lib/services/product-service";
import { publish } from "@/lib/events";

export async function listReviews(productId: string, page = 1, limit = 10) {
  await connectDB();
  const safePage = Math.min(10000, Math.max(1, Math.floor(page) || 1));
  const safeLimit = Math.min(48, Math.max(1, Math.floor(limit) || 10));
  const [docs, total] = await Promise.all([
    Review.find({ productId }).sort({ createdAt: -1, _id: -1 }).skip((safePage - 1) * safeLimit).limit(safeLimit).lean(),
    Review.countDocuments({ productId }),
  ]);
  return {
    items: docs.map((d) => serialize(d as never)),
    total,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.max(1, Math.ceil(total / safeLimit)),
  };
}

export async function createReview(
  userId: string,
  input: { productId: string; rating: number; title: string; body: string },
) {
  await connectDB();
  const product = await Product.findById(input.productId).lean();
  if (!product) throw new ApiError("Product not found.", 404, "NOT_FOUND");
  const existing = await Review.findOne({ productId: input.productId, userId }).lean();
  if (existing) throw new ApiError("You already reviewed this product.", 409, "CONFLICT");
  const user = await User.findById(userId).select("name").lean();
  const doc = await Review.create({
    productId: input.productId,
    userId,
    authorName: user?.name ?? "Shopper",
    rating: input.rating,
    title: input.title,
    body: input.body,
    verifiedPurchase: false,
  });
  await recomputeRating(input.productId);
  publish({ type: "review.created", entity: "review", entityId: String(doc._id) });
  return serialize(doc.toJSON() as never);
}

export async function markHelpful(userId: string, reviewId: string) {
  await connectDB();
  const doc = await Review.findById(reviewId);
  if (!doc) throw new ApiError("Review not found.", 404, "NOT_FOUND");
  const voters = (doc.helpfulVoters as unknown[]) ?? [];
  if (voters.some((v) => String(v) === userId))
    throw new ApiError("You already marked this review helpful.", 409, "CONFLICT");
  doc.helpfulVoters = [...voters, userId] as never;
  doc.helpfulCount = (doc.helpfulCount ?? 0) + 1;
  await doc.save();
  return serialize(doc.toJSON() as never);
}

export async function listQuestions(productId: string) {
  await connectDB();
  const docs = await Question.find({ productId }).sort({ createdAt: -1 }).limit(50).lean();
  return docs.map((d) => serialize(d as never));
}

export async function createQuestion(userId: string, input: { productId: string; question: string }) {
  await connectDB();
  const product = await Product.findById(input.productId).lean();
  if (!product) throw new ApiError("Product not found.", 404, "NOT_FOUND");
  const user = await User.findById(userId).select("name").lean();
  const doc = await Question.create({
    productId: input.productId,
    userId,
    authorName: user?.name ?? "Shopper",
    question: input.question,
  });
  publish({ type: "question.created", entity: "question", entityId: String(doc._id) });
  return serialize(doc.toJSON() as never);
}
