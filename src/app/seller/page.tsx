"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, type Product, type User } from "@/components/api";
import { ProductImage, useToast } from "@/components/ui/primitives";

type Stats = { productCount: number; orderCount: number; revenueCents: number; unitsSold: number };

export default function SellerPage() {
  const router = useRouter();
  const toast = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [storeName, setStoreName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const me = await api.get<{ user: User | null }>("/api/auth/me");
      setUser(me.user);
      if (!me.user) return;
      if (me.user.accountType === "seller") {
        const [prods, sellerOrders] = await Promise.all([
          api.get<Product[]>("/api/seller/products"),
          api.get<{ stats: Stats }>("/api/seller/orders"),
        ]);
        setProducts(prods);
        setStats(sellerOrders.stats);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load Seller Center.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  async function becomeSeller(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post("/api/seller/become", { storeName: storeName || undefined });
      toast.push("Welcome to Seller Center (simulated)!");
      await load();
      router.refresh();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Could not upgrade.", "error");
    }
  }

  if (loading) return <div className="card-amz animate-pulse h-48" aria-label="Loading Seller Center" />;

  if (!user) {
    return (
      <div className="card-amz mx-auto max-w-[560px] py-10 text-center">
        <h1 className="text-xl font-bold">Sell on Amazora</h1>
        <p className="mt-2 text-muted">Sign in with a seller account (seller@amazora.demo / Demo1234!) or create one to list fictional products.</p>
        <div className="mt-4 flex justify-center gap-2">
          <Link href="/account/login?next=/seller" className="btn-yellow px-5 py-2">Sign in</Link>
          <Link href="/account/register" className="btn-white px-5 py-2">Create account</Link>
        </div>
      </div>
    );
  }

  if (user.accountType !== "seller") {
    return (
      <div className="mx-auto max-w-[560px]">
        <form onSubmit={becomeSeller} className="card-amz" aria-label="Become a seller">
          <h1 className="text-xl font-bold">Start selling on Amazora (simulated)</h1>
          <p className="mt-2 text-[13px] text-muted">Upgrade {user.name}&apos;s account to a seller account. You&apos;ll get a storefront name and can list products immediately — no fees, no real marketplace.</p>
          <label className="mt-3 block text-[13px] font-bold" htmlFor="store-name">Store name (optional)</label>
          <input id="store-name" value={storeName} onChange={(e) => setStoreName(e.target.value)} className="input-amz mt-1" placeholder={`${user.name}'s Store`} />
          <button type="submit" className="btn-yellow mt-4 w-full px-4 py-2">Become a seller</button>
        </form>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-[22px] font-bold">Seller Center</h1>
          <p className="text-[13px] text-muted">{user.storeName} · {user.email} · simulated marketplace</p>
        </div>
        <div className="ml-auto flex gap-2">
          <Link href="/seller/products/new" className="btn-yellow px-5 py-2 text-[13px]">+ List a product</Link>
          <Link href="/seller/orders" className="btn-white px-5 py-2 text-[13px]">View orders</Link>
        </div>
      </div>

      {error ? <p className="card-amz mb-4 text-price-red" role="alert">{error}</p> : null}

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Active products", value: String(stats?.productCount ?? products.length) },
          { label: "Orders (simulated)", value: String(stats?.orderCount ?? 0) },
          { label: "Units sold", value: String(stats?.unitsSold ?? 0) },
          { label: "Revenue (simulated)", value: `$${((stats?.revenueCents ?? 0) / 100).toFixed(2)}` },
        ].map((s) => (
          <div key={s.label} className="card-amz text-center">
            <p className="text-[12px] uppercase tracking-wide text-muted">{s.label}</p>
            <p className="mt-1 text-2xl font-bold">{s.value}</p>
          </div>
        ))}
      </div>

      <section className="card-amz" aria-label="Your products">
        <h2 className="mb-3 font-bold">Your products</h2>
        {products.length === 0 ? (
          <p className="py-6 text-center text-muted">No products yet. <Link href="/seller/products/new">List your first product</Link>.</p>
        ) : (
          <ul className="divide-y divide-border">
            {products.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-3">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded border border-border">
                  <ProductImage gradient={p.gradient} title={p.title} brand={p.brand} size="sm" />
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={`/seller/products/${p.id}`} className="line-clamp-1 text-[14px] font-medium hover:underline">{p.title}</Link>
                  <p className="text-[12px] text-muted">{p.department} · Stock {p.stock} · ${(p.priceCents / 100).toFixed(2)}</p>
                </div>
                <Link href={`/dp/${p.id}`} className="text-[13px]">View live</Link>
                <Link href={`/seller/products/${p.id}`} className="btn-white px-3 py-1 text-[12px]">Edit</Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
