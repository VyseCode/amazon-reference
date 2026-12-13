import { ok, handleError } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { listSellerOrders, sellerStats } from "@/lib/services/seller-service";

export async function GET() {
  try {
    const s = await requireSession();
    const [orders, stats] = await Promise.all([listSellerOrders(s.userId), sellerStats(s.userId)]);
    return ok({ orders, stats });
  } catch (e) { return handleError(e); }
}
