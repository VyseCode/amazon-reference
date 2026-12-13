import { connection } from "next/server";
import { ok, handleError, readJson } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { wishlistSchema } from "@/lib/schemas";
import { listWishlist, addWishlist, removeWishlist } from "@/lib/services/account-service";

export async function GET() {
  await connection();
  try { const s = await requireSession(); return ok(await listWishlist(s.userId)); }
  catch (e) { return handleError(e); }
}

export async function POST(request: Request) {
  try {
    const s = await requireSession();
    const body = wishlistSchema.parse(await readJson(request));
    return ok(await addWishlist(s.userId, body.productId), 201);
  } catch (e) { return handleError(e); }
}

export async function DELETE(request: Request) {
  try {
    const s = await requireSession();
    const sp = new URL(request.url).searchParams;
    return ok(await removeWishlist(s.userId, sp.get("productId") ?? ""));
  } catch (e) { return handleError(e); }
}
