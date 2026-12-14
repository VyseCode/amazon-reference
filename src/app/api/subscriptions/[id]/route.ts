import { ok, handleError, readJson } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { subscriptionPatchSchema } from "@/lib/schemas";
import {
  getSubscriptionForUser,
  patchSubscription,
  cancelSubscription,
} from "@/lib/services/subscription-service";

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const s = await requireSession();
    const { id } = await ctx.params;
    return ok(await getSubscriptionForUser(s.userId, id));
  } catch (e) {
    return handleError(e);
  }
}

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const s = await requireSession();
    const { id } = await ctx.params;
    const body = subscriptionPatchSchema.parse(await readJson(request));
    return ok(await patchSubscription(s.userId, id, body));
  } catch (e) {
    return handleError(e);
  }
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const s = await requireSession();
    const { id } = await ctx.params;
    return ok(await cancelSubscription(s.userId, id));
  } catch (e) {
    return handleError(e);
  }
}
