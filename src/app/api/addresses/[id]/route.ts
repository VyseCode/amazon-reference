import { ok, handleError, readJson } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { addressPatchSchema } from "@/lib/schemas";
import { updateAddress, deleteAddress } from "@/lib/services/account-service";

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const s = await requireSession();
    const { id } = await ctx.params;
    const body = addressPatchSchema.parse(await readJson(request));
    return ok(await updateAddress(s.userId, id, body as never));
  } catch (e) { return handleError(e); }
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const s = await requireSession();
    const { id } = await ctx.params;
    return ok(await deleteAddress(s.userId, id));
  } catch (e) { return handleError(e); }
}
