import { ok, handleError } from "@/lib/api";
import { listDeals } from "@/lib/services/product-service";

export async function GET() {
  try { return ok(await listDeals()); } catch (e) { return handleError(e); }
}
