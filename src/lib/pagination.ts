import { clampInt } from "@/lib/serialize";

export function parsePagination(searchParams: URLSearchParams) {
  const rawPage = Number(searchParams.get("page") ?? "1");
  const rawLimit = Number(searchParams.get("limit") ?? "24");
  const page = clampInt(Number.isFinite(rawPage) ? rawPage : 1, 1, 10000);
  const limit = clampInt(Number.isFinite(rawLimit) ? rawLimit : 24, 1, 48);
  return { page, limit, skip: (page - 1) * limit };
}
