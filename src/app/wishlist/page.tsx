"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, type Product } from "@/components/api";
import { ProductCard } from "@/components/ProductCard";
import { EmptyState, SkeletonCard, useToast } from "@/components/ui/primitives";

type WishItem = { id: string; productId: string; product: Product };

export default function WishlistPage() {
  const router = useRouter();
  const toast = useToast();
  const [items, setItems] = useState<WishItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setItems(await api.get<WishItem[]>("/api/wishlist"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load wishlist.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  async function moveToCart(productId: string) {
    try {
      await api.post("/api/cart/items", { productId, quantity: 1 });
      toast.push("Moved to cart");
      router.push("/cart");
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "Could not move to cart.", "error");
    }
  }

  async function remove(productId: string) {
    try {
      await api.delete(`/api/wishlist?productId=${productId}`);
      setItems((xs) => xs.filter((x) => x.productId !== productId));
      toast.push("Removed from wishlist");
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "Could not remove.", "error");
    }
  }

  if (loading) return <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{[0,1,2,3].map((i) => <SkeletonCard key={i} />)}</div>;

  return (
    <div>
      <h1 className="mb-3 text-[22px] font-bold">Your Wishlist</h1>
      {error ? (
        <div className="card-amz py-10 text-center">
          <p className="font-bold">Sign in to see your wishlist</p>
          <p className="mt-1 text-muted">{error}</p>
          <Link href="/account/login" className="btn-yellow mt-4 inline-block px-6 py-2">Sign in</Link>
        </div>
      ) : items.length === 0 ? (
        <EmptyState title="Your wishlist is empty" body="Tap the heart on any product to save it here for later." action={<Link href="/s" className="btn-yellow px-5 py-2">Discover products</Link>} />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {items.map((w) => <ProductCard key={w.id} product={w.product} />)}
          </div>
          <section className="card-amz" aria-label="Wishlist actions">
            <h2 className="mb-2 font-bold">Manage list</h2>
            <ul className="divide-y divide-border">
              {items.map((w) => (
                <li key={w.id} className="flex flex-wrap items-center gap-3 py-2.5 text-[13px]">
                  <span className="min-w-0 flex-1 line-clamp-1">{w.product.title}</span>
                  <button type="button" className="btn-yellow px-4 py-1" onClick={() => void moveToCart(w.productId)}>Move to cart</button>
                  <button type="button" className="text-link hover:underline" onClick={() => void remove(w.productId)}>Remove</button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
