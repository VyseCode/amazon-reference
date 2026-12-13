import { ok, handleError, readJson } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { sellerProductPatchSchema } from "@/lib/schemas";
import { updateSellerProduct, deleteSellerProduct } from "@/lib/services/seller-service";

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const s = await requireSession();
    const { id } = await ctx.params;
    const body = sellerProductPatchSchema.parse(await readJson(request));
    return ok(await updateSellerProduct(s.userId, id, body as never));
  } catch (e) { return handleError(e); }
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const s = await requireSession();
    const { id } = await ctx.params;
    return ok(await deleteSellerProduct(s.userId, id));
  } catch (e) { return handleError(e); }
}
