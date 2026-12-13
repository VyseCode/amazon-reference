import { connection } from "next/server";
import { ok, handleError, readJson } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { reviewSchema } from "@/lib/schemas";
import { listReviews, createReview } from "@/lib/services/review-service";

export async function GET(request: Request) {
  await connection();
  try {
    const sp = new URL(request.url).searchParams;
    const productId = sp.get("productId") ?? "";
    return ok(await listReviews(productId, Number(sp.get("page") ?? 1), Number(sp.get("limit") ?? 10)));
  } catch (e) { return handleError(e); }
}

export async function POST(request: Request) {
  try {
    const s = await requireSession();
    const body = reviewSchema.parse(await readJson(request));
    return ok(await createReview(s.userId, body), 201);
  } catch (e) { return handleError(e); }
}
