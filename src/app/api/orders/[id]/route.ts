import { ok, handleError } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { getOrderForUser } from "@/lib/services/order-service";
import { serialize } from "@/lib/serialize";

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const s = await requireSession();
    const { id } = await ctx.params;
    const doc = await getOrderForUser(s.userId, id);
    return ok(serialize(doc as never));
  } catch (e) { return handleError(e); }
}
