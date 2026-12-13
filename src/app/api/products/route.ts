import { connection } from "next/server";
import { ok, handleError } from "@/lib/api";
import { listProducts } from "@/lib/services/product-service";

export async function GET(request: Request) {
  await connection();
  try {
    const sp = new URL(request.url).searchParams;
    const num = (k: string) => { const v = sp.get(k); return v ? Number(v) : undefined; };
    const result = await listProducts({
      q: sp.get("q") ?? undefined,
      department: sp.get("department") ?? undefined,
      brand: sp.get("brand") ?? undefined,
      minCents: num("minCents"),
      maxCents: num("maxCents"),
      minRating: num("minRating"),
      prime: sp.get("prime") === "1" || sp.get("prime") === "true",
      deal: sp.get("deal") === "1" || sp.get("deal") === "true",
      featured: sp.get("featured") === "1" || sp.get("featured") === "true",
      sort: sp.get("sort") ?? undefined,
      page: num("page"),
      limit: num("limit"),
    });
    return ok(result.items, 200, { total: result.total, page: result.page, limit: result.limit, totalPages: result.totalPages, brands: result.brands, departments: result.departments });
  } catch (e) { return handleError(e); }
}
