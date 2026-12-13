import { ok, handleError, readJson } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { addressSchema } from "@/lib/schemas";
import { listAddresses, createAddress } from "@/lib/services/account-service";

export async function GET() {
  try { const s = await requireSession(); return ok(await listAddresses(s.userId)); }
  catch (e) { return handleError(e); }
}

export async function POST(request: Request) {
  try {
    const s = await requireSession();
    const body = addressSchema.parse(await readJson(request));
    return ok(await createAddress(s.userId, body as never), 201);
  } catch (e) { return handleError(e); }
}
