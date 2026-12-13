import { ok, handleError } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { getCartView, clearCart } from "@/lib/services/cart-service";

export async function GET() {
  try {
    const s = await requireSession();
    return ok(await getCartView(s.userId));
  } catch (e) { return handleError(e); }
}

export async function DELETE() {
  try {
    const s = await requireSession();
    return ok(await clearCart(s.userId));
  } catch (e) { return handleError(e); }
}
