import { ok, handleError, readJson } from "@/lib/api";
import { requireSession } from "@/lib/auth";
import { sellerProductSchema } from "@/lib/schemas";
import { listSellerProducts, createSellerProduct } from "@/lib/services/seller-service";

export async function GET() {
  try { const s = await requireSession(); return ok(await listSellerProducts(s.userId)); }
  catch (e) { return handleError(e); }
}

export async function POST(request: Request) {
  try {
    const s = await requireSession();
    const body = sellerProductSchema.parse(await readJson(request));
    return ok(await createSellerProduct(s.userId, body as never), 201);
  } catch (e) { return handleError(e); }
}
