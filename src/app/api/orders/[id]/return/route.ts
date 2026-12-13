import { ok, handleError, readJson } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { requestReturn } from "@/lib/services/order-service";
import { z } from "zod";

const schema = z.object({ reason: z.string().trim().min(3).max(500) }).strict();

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const s = await requireSession();
    const { id } = await ctx.params;
    const body = schema.parse(await readJson(request));
    return ok(await requestReturn(s.userId, id, body.reason));
  } catch (e) { return handleError(e); }
}
