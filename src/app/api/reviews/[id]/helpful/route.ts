import { ok, handleError } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { markHelpful } from "@/lib/services/review-service";

export async function POST(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const s = await requireSession();
    const { id } = await ctx.params;
    return ok(await markHelpful(s.userId, id));
  } catch (e) { return handleError(e); }
}
