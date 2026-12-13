import { ok, handleError, readJson } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { paymentSchema } from "@/lib/schemas";
import { listPayments, createPayment } from "@/lib/services/account-service";

export async function GET() {
  try { const s = await requireSession(); return ok(await listPayments(s.userId)); }
  catch (e) { return handleError(e); }
}

export async function POST(request: Request) {
  try {
    const s = await requireSession();
    const body = paymentSchema.parse(await readJson(request));
    return ok(await createPayment(s.userId, body), 201);
  } catch (e) { return handleError(e); }
}
