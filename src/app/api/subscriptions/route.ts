import { connection } from "next/server";
import { ok, handleError } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { listSubscriptions } from "@/lib/services/subscription-service";

export async function GET() {
  await connection();
  try {
    const s = await requireSession();
    return ok(await listSubscriptions(s.userId));
  } catch (e) {
    return handleError(e);
  }
}
