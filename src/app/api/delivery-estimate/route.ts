import { ok, handleError } from "@/lib/api";
import { zipQuerySchema } from "@/lib/schemas";
import { estimateDates } from "@/lib/delivery";

export async function GET(request: Request) {
  try {
    const sp = new URL(request.url).searchParams;
    const { zip } = zipQuerySchema.parse({ zip: sp.get("zip") ?? "" });
    const prime = sp.get("prime") === "1";
    return ok(estimateDates(zip, prime));
  } catch (e) { return handleError(e); }
}
