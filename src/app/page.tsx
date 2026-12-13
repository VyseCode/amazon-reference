"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, type Product } from "@/components/api";
import { ProductCard } from "@/components/ProductCard";
import { EmptyState, SkeletonCard } from "@/components/ui/primitives";
import { ChevronRightIcon } from "@/components/icons";

const DEPARTMENTS = [
  { name: "Electronics", blurb: "Headphones, laptops & more", gradient: "linear-gradient(135deg,#0f2027,#2c5364)" },
  { name: "Home & Kitchen", blurb: "Cook, brew, relax", gradient: "linear-gradient(135deg,#3a1c71,#d76d77)" },
  { name: "Books", blurb: "Stories for every shelf", gradient: "linear-gradient(135deg,#134e5e,#71b280)" },
  { name: "Clothing & Accessories", blurb: "Everyday essentials", gradient: "linear-gradient(135deg,#41295a,#2f0743)" },
  { name: "Sports & Outdoors", blurb: "Train & explore", gradient: "linear-gradient(135deg,#11998e,#38ef7d)" },
  { name: "Beauty", blurb: "Glow up, simulated", gradient: "linear-gradient(135deg,#ee9ca7,#ffdde1)" },
  { name: "Toys & Games", blurb: "Playtime favorites", gradient: "linear-gradient(135deg,#f7971e,#ffd200)" },
  { name: "Grocery", blurb: "Pantry staples (fictional)", gradient: "linear-gradient(135deg,#56ab2f,#a8e063)" },
];

export default function HomePage() {
  const [featured, setFeatured] = useState<Product[]>([]);
  const [deals, setDeals] = useState<Product[]>([]);
  const [recent, setRecent] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [f, d] = await Promise.all([
        api.get<Product[]>("/api/products?featured=1&limit=8"),
        api.get<{ items: Product[] }>("/api/deals"),
      ]);
      setFeatured(f);
      setDeals(d.items.slice(0, 8));
      try {
        const ids: string[] = JSON.parse(window.localStorage.getItem("amazora-recent") ?? "[]");
        if (ids.length) {
          const all = await api.get<Product[]>("/api/products?limit=48");
          setRecent(all.filter((p) => ids.includes(p.id)).slice(0, 8));
        }
      } catch {
        /* ignore */
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the storefront.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  return (
    <div>
      <section className="relative -mx-2 -mt-3 mb-4 overflow-hidden sm:-mx-3" aria-label="Featured promotion">
        <div className="bg-gradient-to-r from-[#131921] via-[#232f3e] to-[#37475a] px-6 py-10 text-white sm:px-10">
          <p className="text-[12px] font-bold uppercase tracking-widest text-[#febd69]">Amazora demo event</p>
          <h1 className="mt-1 max-w-2xl text-3xl font-bold sm:text-4xl">Everything store, fictional edition</h1>
          <p className="mt-2 max-w-xl text-white/80">
            Browse a seeded catalog of 30+ fictional products, build bundles, track simulated prices, and check out with test cards. No real orders, no real charges.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/deals" className="btn-yellow px-5 py-2 text-[14px]">Shop today&apos;s deals</Link>
            <Link href="/s" className="btn-white px-5 py-2 text-[14px]">Browse all departments</Link>
          </div>
        </div>
        <div className="h-10 bg-gradient-to-b from-[#37475a] to-[#eaeded]" aria-hidden />
      </section>

      <section aria-label="Shop by department" className="mb-6">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {DEPARTMENTS.map((d) => (
            <Link key={d.name} href={`/s?department=${encodeURIComponent(d.name)}`} className="card-amz group !p-0 overflow-hidden">
              <div className="flex h-28 items-end p-4 text-white" style={{ background: d.gradient }}>
                <div>
                  <p className="text-lg font-bold leading-tight">{d.name}</p>
                  <p className="text-[12px] text-white/80">{d.blurb}</p>
                </div>
              </div>
              <p className="flex items-center gap-0.5 p-3 text-[13px] text-link group-hover:underline">
                Shop now <ChevronRightIcon size={14} />
              </p>
            </Link>
          ))}
        </div>
      </section>

      {error ? (
        <EmptyState title="Storefront unavailable" body={error} action={<button type="button" className="btn-yellow px-5 py-2" onClick={() => void load()}>Retry</button>} />
      ) : loading ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Loading products">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <SkeletonCard key={i} />)}
        </div>
      ) : (
        <>
          <section aria-label="Best sellers" className="mb-6">
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-xl font-bold">Best sellers in the demo catalog</h2>
              <Link href="/s?sort=rating" className="text-[13px]">See top rated</Link>
            </div>
            {featured.length === 0 ? (
              <EmptyState title="No featured products yet" body="Seed the catalog with npm run seed, then reload." />
            ) : (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {featured.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
            )}
          </section>

          {deals.length > 0 ? (
            <section aria-label="Today's deals" className="mb-6">
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="text-xl font-bold">Today&apos;s Deals <span className="text-[13px] font-normal text-muted">(simulated countdown)</span></h2>
                <Link href="/deals" className="text-[13px]">See all deals</Link>
              </div>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {deals.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
            </section>
          ) : null}

          {recent.length > 0 ? (
            <section aria-label="Recently viewed">
              <h2 className="mb-3 text-xl font-bold">Your recently viewed (this browser)</h2>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {recent.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
