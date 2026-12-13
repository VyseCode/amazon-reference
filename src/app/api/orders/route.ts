import { connection } from "next/server";
import { ok, handleError, readJson } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { orderSchema } from "@/lib/schemas";
import { placeOrder, listOrders } from "@/lib/services/order-service";

export async function GET(request: Request) {
  await connection();
  try {
    const s = await requireSession();
    const sp = new URL(request.url).searchParams;
    return ok(await listOrders(s.userId, Number(sp.get("page") ?? 1), Number(sp.get("limit") ?? 20)));
  } catch (e) { return handleError(e); }
}

export async function POST(request: Request) {
  try {
    const s = await requireSession();
    const body = orderSchema.parse(await readJson(request));
    return ok(await placeOrder(s.userId, body.addressId, body.paymentId), 201);
  } catch (e) { return handleError(e); }
}
