import { ok, handleError } from "@/lib/api";
import { bundleFor } from "@/lib/services/product-service";

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    return ok(await bundleFor(id));
  } catch (e) { return handleError(e); }
}
