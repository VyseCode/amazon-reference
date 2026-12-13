import { ok, handleError, readJson } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { cartItemSchema } from "@/lib/schemas";
import { addCartItem } from "@/lib/services/cart-service";

export async function POST(request: Request) {
  try {
    const s = await requireSession();
    const body = cartItemSchema.parse(await readJson(request));
    return ok(await addCartItem(s.userId, body), 201);
  } catch (e) { return handleError(e); }
}
