import { ok, handleError, readJson } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { cartItemPatchSchema } from "@/lib/schemas";
import { patchCartItem, removeCartItem } from "@/lib/services/cart-service";

export async function PATCH(request: Request, ctx: { params: Promise<{ itemId: string }> }) {
  try {
    const s = await requireSession();
    const { itemId } = await ctx.params;
    const body = cartItemPatchSchema.parse(await readJson(request));
    return ok(await patchCartItem(s.userId, itemId, body));
  } catch (e) { return handleError(e); }
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ itemId: string }> }) {
  try {
    const s = await requireSession();
    const { itemId } = await ctx.params;
    return ok(await removeCartItem(s.userId, itemId));
  } catch (e) { return handleError(e); }
}
