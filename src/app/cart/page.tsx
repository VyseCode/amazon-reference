"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, type CartView } from "@/components/api";
import { ProductImage, Price, useToast } from "@/components/ui/primitives";

export default function CartPage() {
  const router = useRouter();
  const toast = useToast();
  const [cart, setCart] = useState<CartView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setCart(await api.get<CartView>("/api/cart"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load cart.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  async function patch(itemId: string, patch: Record<string, unknown>) {
    try {
      setCart(await api.patch<CartView>(`/api/cart/items/${itemId}`, patch));
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "Update failed.", "error");
    }
  }

  async function remove(itemId: string) {
    try {
      setCart(await api.delete<CartView>(`/api/cart/items/${itemId}`));
      toast.push("Removed from cart");
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "Remove failed.", "error");
    }
  }

  if (loading) return <div className="card-amz animate-pulse h-48" aria-label="Loading cart" />;
  if (error) {
    return (
      <div className="card-amz text-center py-10">
        <p className="text-lg font-bold">Your cart needs sign-in</p>
        <p className="mt-1 text-muted">{error}</p>
        <Link href="/account/login" className="btn-yellow mt-4 inline-block px-6 py-2">Sign in to view cart</Link>
      </div>
    );
  }
  if (!cart) return null;

  const active = cart.items.filter((i) => !i.savedForLater);
  const saved = cart.items.filter((i) => i.savedForLater);
  const pct = Math.min(100, Math.round((cart.subtotalCents / cart.freeShippingThresholdCents) * 100));

  return (
    <div>
      <h1 className="mb-3 text-[22px] font-bold">Shopping Cart</h1>
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_320px]">
        <section className="card-amz" aria-label="Cart items">
          {active.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-lg font-bold">Your Amazora cart is empty</p>
              <p className="mt-1 text-muted">Check today&apos;s deals or browse departments to fill it.</p>
              <div className="mt-4 flex justify-center gap-2">
                <Link href="/deals" className="btn-yellow px-5 py-2">See deals</Link>
                <Link href="/s" className="btn-white px-5 py-2">Continue shopping</Link>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-3 rounded border border-border bg-[#f7fafa] p-3">
                {cart.qualifiesFreeShipping ? (
                  <p className="text-[13px] text-green"><strong>Your order qualifies for FREE shipping (simulated).</strong></p>
                ) : (
                  <p className="text-[13px]">Add <strong>${(cart.amountToFreeShippingCents / 100).toFixed(2)}</strong> more to unlock FREE shipping (simulated threshold $35.00).</p>
                )}
                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#e3e6e6]">
                  <div className="h-full rounded-full bg-gradient-to-r from-[#067d62] to-[#00a8e1] transition-all" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <ul className="divide-y divide-border">
                {active.map((item) => (
                  <li key={item.id} className="flex gap-4 py-4">
                    <Link href={`/dp/${item.productId}`} className="h-24 w-24 shrink-0 overflow-hidden rounded border border-border">
                      <ProductImage gradient={item.product?.gradient} title={item.product?.title ?? "?"} brand={item.product?.brand} size="sm" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link href={`/dp/${item.productId}`} className="line-clamp-2 text-[15px] text-text hover:underline">{item.product?.title}</Link>
                      {item.variant ? <p className="text-[12px] text-muted">{item.variant}</p> : null}
                      <p className="text-[12px] text-green">In stock (simulated)</p>
                      {item.subscribe ? (
                        <p className="text-[12px] text-green">Subscribe &amp; Save · every {item.subscribeFrequency === "monthly" ? "month" : item.subscribeFrequency === "every2months" ? "2 months" : "3 months"} · <Price cents={item.unitPriceCents} />/ea</p>
                      ) : null}
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-[13px]">
                        <label className="flex items-center gap-1">
                          Qty:
                          <select aria-label="Quantity" value={item.quantity} onChange={(e) => void patch(item.id, { quantity: Number(e.target.value) })} className="rounded-lg border border-[#888c8c] bg-[#f0f2f2] px-2 py-1 shadow-sm">
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => <option key={n} value={n}>{n}</option>)}
                          </select>
                        </label>
                        <button type="button" className="text-link hover:underline" onClick={() => void remove(item.id)}>Delete</button>
                        <span className="text-border">|</span>
                        <button type="button" className="text-link hover:underline" onClick={() => void patch(item.id, { savedForLater: true })}>Save for later</button>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <Price cents={item.lineTotalCents} className="font-bold" />
                      {item.listPriceCents > item.basePriceCents ? (
                        <p className="text-[12px] text-muted line-through">${(item.listPriceCents / 100).toFixed(2)}</p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}

          {saved.length > 0 ? (
            <div className="mt-4 border-t border-border pt-4">
              <h2 className="font-bold">Saved for later</h2>
              <ul className="divide-y divide-border">
                {saved.map((item) => (
                  <li key={item.id} className="flex items-center gap-3 py-3">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded border border-border">
                      <ProductImage gradient={item.product?.gradient} title={item.product?.title ?? "?"} brand={item.product?.brand} size="sm" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-[13px]">{item.product?.title}</p>
                      <Price cents={item.lineTotalCents} />
                    </div>
                    <button type="button" className="btn-white px-3 py-1 text-[12px]" onClick={() => void patch(item.id, { savedForLater: false })}>Move to cart</button>
                    <button type="button" className="text-[13px] text-link hover:underline" onClick={() => void remove(item.id)}>Delete</button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>

        <aside className="card-amz lg:sticky lg:top-32" aria-label="Order summary">
          <p className="text-[15px]">
            Subtotal ({cart.itemCount} item{cart.itemCount === 1 ? "" : "s"}): <Price cents={cart.subtotalCents} className="font-bold" />
          </p>
          {cart.savingsCents > 0 ? (
            <div className="mt-2 space-y-0.5 text-[13px] text-green">
              {cart.listSavingsCents > 0 ? <p>Sale savings: -${(cart.listSavingsCents / 100).toFixed(2)}</p> : null}
              {cart.subscribeSavingsCents > 0 ? <p>Subscribe &amp; Save (simulated): -${(cart.subscribeSavingsCents / 100).toFixed(2)}</p> : null}
              <p className="font-bold">Total savings: -${(cart.savingsCents / 100).toFixed(2)}</p>
            </div>
          ) : null}
          <p className="mt-1 text-[12px] text-muted">Shipping &amp; taxes calculated at checkout. Free shipping over $35 (simulated).</p>
          <button
            type="button"
            disabled={active.length === 0}
            onClick={() => router.push("/checkout")}
            className="btn-yellow mt-3 w-full px-4 py-2 text-[14px] disabled:opacity-50"
          >
            Proceed to checkout
          </button>
          <Link href="/s" className="mt-2 block text-center text-[13px]">Continue shopping</Link>
        </aside>
      </div>
    </div>
  );
}
