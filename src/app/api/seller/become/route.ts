import { ok, handleError, readJson } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { becomeSeller } from "@/lib/services/account-service";
import { z } from "zod";

const schema = z.object({ storeName: z.string().trim().min(2).max(80).optional() }).strict();

export async function POST(request: Request) {
  try {
    const s = await requireSession();
    const body = schema.parse(await readJson(request).catch(() => ({})));
    return ok(await becomeSeller(s.userId, body.storeName));
  } catch (e) { return handleError(e); }
}
