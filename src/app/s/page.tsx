"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { type Product } from "@/components/api";
import { ProductCard } from "@/components/ProductCard";
import { EmptyState, SkeletonCard } from "@/components/ui/primitives";

type Meta = { total: number; page: number; limit: number; totalPages: number; brands: string[]; departments: string[] };

function SearchInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [items, setItems] = useState<Product[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  const q = params.get("q") ?? "";
  const department = params.get("department") ?? "";
  const brand = params.get("brand") ?? "";
  const sort = params.get("sort") ?? "";
  const page = Number(params.get("page") ?? "1");
  const prime = params.get("prime") === "1";
  const minRating = params.get("minRating") ?? "";

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const sp = new URLSearchParams();
      if (q) sp.set("q", q);
      if (department) sp.set("department", department);
      if (brand) sp.set("brand", brand);
      if (sort) sp.set("sort", sort);
      if (prime) sp.set("prime", "1");
      if (minRating) sp.set("minRating", minRating);
      const minC = params.get("minCents");
      const maxC = params.get("maxCents");
      if (minC) sp.set("minCents", minC);
      if (maxC) sp.set("maxCents", maxC);
      sp.set("page", String(page));
      sp.set("limit", "24");
      const res = await fetch(`/api/products?${sp.toString()}`, { credentials: "include" });
      const body = await res.json();
      if (!body.ok) throw new Error(body.error?.message ?? "Search failed");
      setItems(body.data);
      setMeta(body.meta);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Search failed");
    } finally {
      setLoading(false);
    }
  }, [q, department, brand, sort, prime, minRating, page, params]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const heading = useMemo(() => {
    if (q) return `Results for “${q}”`;
    if (department) return department;
    return "All products";
  }, [q, department]);

  function update(patch: Record<string, string | null>) {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === "") sp.delete(k);
      else sp.set(k, v);
    }
    if (!("page" in patch)) sp.set("page", "1");
    router.push(`/s?${sp.toString()}`);
  }

  function applyPrice(e: React.FormEvent) {
    e.preventDefault();
    const patch: Record<string, string | null> = {};
    patch.minCents = minPrice ? String(Math.round(Number(minPrice) * 100)) : null;
    patch.maxCents = maxPrice ? String(Math.round(Number(maxPrice) * 100)) : null;
    update(patch);
  }

  return (
    <div className="flex flex-col gap-4 lg:flex-row">
      <aside className="w-full shrink-0 lg:w-56" aria-label="Filters">
        <div className="card-amz space-y-5">
          <div>
            <h2 className="mb-2 font-bold">Department</h2>
            <ul className="space-y-1 text-[13px]">
              <li>
                <button type="button" className={`hover:underline ${!department ? "font-bold text-[#c7511f]" : "text-link"}`} onClick={() => update({ department: null })}>
                  All departments
                </button>
              </li>
              {(meta?.departments ?? []).map((d) => (
                <li key={d}>
                  <button type="button" className={`hover:underline ${department === d ? "font-bold text-[#c7511f]" : "text-link"}`} onClick={() => update({ department: d })}>
                    {d}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="mb-2 font-bold">Customer reviews</h2>
            {[4, 3].map((r) => (
              <button key={r} type="button" className="block text-[13px] text-link hover:underline" onClick={() => update({ minRating: String(r) })}>
                {r} stars &amp; up
              </button>
            ))}
            {minRating ? (
              <button type="button" className="mt-1 text-[12px] text-link hover:underline" onClick={() => update({ minRating: null })}>
                Clear rating filter
              </button>
            ) : null}
          </div>
          <form onSubmit={applyPrice}>
            <h2 className="mb-2 font-bold">Price</h2>
            <div className="flex items-center gap-1">
              <label className="sr-only" htmlFor="min-price">Minimum price in dollars</label>
              <input id="min-price" inputMode="decimal" placeholder="Min $" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} className="input-amz !py-1.5" />
              <label className="sr-only" htmlFor="max-price">Maximum price in dollars</label>
              <input id="max-price" inputMode="decimal" placeholder="Max $" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} className="input-amz !py-1.5" />
              <button type="submit" className="btn-white shrink-0 px-3 py-1.5 text-[13px]" aria-label="Apply price filter">Go</button>
            </div>
          </form>
          <div>
            <h2 className="mb-2 font-bold">Brand</h2>
            <ul className="max-h-48 space-y-1 overflow-y-auto text-[13px]">
              {(meta?.brands ?? []).map((b) => (
                <li key={b}>
                  <button type="button" className={`hover:underline ${brand === b ? "font-bold text-[#c7511f]" : "text-link"}`} onClick={() => update({ brand: b })}>
                    {b}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="mb-2 font-bold">Prime-simulated</h2>
            <label className="flex cursor-pointer items-center gap-2 text-[13px]">
              <input type="checkbox" checked={prime} onChange={(e) => update({ prime: e.target.checked ? "1" : null })} className="h-4 w-4 accent-[#007185]" />
              Prime eligible only
            </label>
            <p className="mt-1 text-[11px] text-muted">Simulated badge — fast fictional delivery.</p>
          </div>
        </div>
      </aside>

      <section className="min-w-0 flex-1" aria-label="Search results">
        <div className="card-amz mb-3 flex flex-wrap items-center gap-3 !py-3">
          <h1 className="text-lg font-bold">{heading}</h1>
          <span className="text-[13px] text-muted">{meta ? `${meta.total} result${meta.total === 1 ? "" : "s"}` : ""}</span>
          <label className="ml-auto flex items-center gap-2 text-[13px]">
            Sort by:
            <select
              aria-label="Sort results"
              value={sort}
              onChange={(e) => update({ sort: e.target.value || null })}
              className="rounded border border-[#888c8c] bg-[#f0f2f2] px-2 py-1.5"
            >
              <option value="">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Avg. Customer Review</option>
              <option value="newest">Newest Arrivals</option>
            </select>
          </label>
        </div>

        {error ? (
          <EmptyState title="Search unavailable" body={error} action={<button type="button" className="btn-yellow px-5 py-2" onClick={() => void load()}>Retry</button>} />
        ) : loading ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <SkeletonCard key={i} />)}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title="No results found"
            body="Try checking your spelling or use more general terms. Filters may also be hiding everything — clear them to see the full catalog."
            action={<button type="button" className="btn-yellow px-5 py-2" onClick={() => router.push("/s")}>Clear filters</button>}
          />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
              {items.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
            {meta && meta.totalPages > 1 ? (
              <nav className="mt-5 flex items-center justify-center gap-2" aria-label="Pagination">
                <button type="button" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })} className="btn-white px-4 py-1.5 disabled:opacity-50">Previous</button>
                <span className="text-[13px]">Page {meta.page} of {meta.totalPages}</span>
                <button type="button" disabled={page >= meta.totalPages} onClick={() => update({ page: String(page + 1) })} className="btn-white px-4 py-1.5 disabled:opacity-50">Next</button>
              </nav>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="grid grid-cols-2 gap-3 md:grid-cols-4">{[0,1,2,3].map(i=><SkeletonCard key={i}/>)}</div>}>
      <SearchInner />
    </Suspense>
  );
}
