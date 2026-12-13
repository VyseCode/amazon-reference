import { ok, handleError } from "@/lib/api";
import { getProductById, ratingBreakdown } from "@/lib/services/product-service";
import { serialize } from "@/lib/serialize";

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const product = await getProductById(id);
    const breakdown = await ratingBreakdown(id);
    return ok({ product: serialize(product as never), ratingBreakdown: breakdown });
  } catch (e) { return handleError(e); }
}
