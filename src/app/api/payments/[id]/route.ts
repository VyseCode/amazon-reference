import { ok, handleError } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { deletePayment } from "@/lib/services/account-service";

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const s = await requireSession();
    const { id } = await ctx.params;
    return ok(await deletePayment(s.userId, id));
  } catch (e) { return handleError(e); }
}
