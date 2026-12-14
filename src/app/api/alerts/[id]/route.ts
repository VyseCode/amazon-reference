import { ok, handleError, readJson } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { priceAlertPatchSchema } from "@/lib/schemas";
import { getAlertForUser, dismissAlert, deleteAlert } from "@/lib/services/alert-service";

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const s = await requireSession();
    const { id } = await ctx.params;
    return ok(await getAlertForUser(s.userId, id));
  } catch (e) {
    return handleError(e);
  }
}

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const s = await requireSession();
    const { id } = await ctx.params;
    const body = priceAlertPatchSchema.parse(await readJson(request));
    if (body.status === "dismissed") return ok(await dismissAlert(s.userId, id));
    // Reactivating a dismissed alert is handled by re-creating it (POST);
    // PATCH only supports dismiss to keep the state machine simple.
    return ok(await getAlertForUser(s.userId, id));
  } catch (e) {
    return handleError(e);
  }
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const s = await requireSession();
    const { id } = await ctx.params;
    return ok(await deleteAlert(s.userId, id));
  } catch (e) {
    return handleError(e);
  }
}
