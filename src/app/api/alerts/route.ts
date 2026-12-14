import { connection } from "next/server";
import { ok, handleError, readJson } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { priceAlertCreateSchema } from "@/lib/schemas";
import { createAlert, listAlerts } from "@/lib/services/alert-service";

export async function GET(request: Request) {
  await connection();
  try {
    const s = await requireSession();
    const sp = new URL(request.url).searchParams;
    return ok(await listAlerts(s.userId, sp.get("status") ?? undefined));
  } catch (e) {
    return handleError(e);
  }
}

export async function POST(request: Request) {
  try {
    const s = await requireSession();
    const body = priceAlertCreateSchema.parse(await readJson(request));
    return ok(await createAlert(s.userId, body), 201);
  } catch (e) {
    return handleError(e);
  }
}
