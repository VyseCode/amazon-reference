"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, type Address, type CartView, type PaymentMethod } from "@/components/api";
import { ProductImage, Price, useToast } from "@/components/ui/primitives";
import { estimateDates } from "@/lib/delivery";

export default function CheckoutPage() {
  const router = useRouter();
  const toast = useToast();
  const [cart, setCart] = useState<CartView | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [payments, setPayments] = useState<PaymentMethod[]>([]);
  const [addressId, setAddressId] = useState("");
  const [paymentId, setPaymentId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [placing, setPlacing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [c, a, p] = await Promise.all([
        api.get<CartView>("/api/cart"),
        api.get<Address[]>("/api/addresses"),
        api.get<PaymentMethod[]>("/api/payments"),
      ]);
      setCart(c);
      setAddresses(a);
      setPayments(p);
      setAddressId(a.find((x) => x.isDefault)?.id ?? a[0]?.id ?? "");
      setPaymentId(p.find((x) => x.isDefault)?.id ?? p[0]?.id ?? "");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load checkout.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  async function placeOrder() {
    if (!addressId) { toast.push("Add a shipping address first.", "error"); return; }
    if (!paymentId) { toast.push("Add a payment method first.", "error"); return; }
    setPlacing(true);
    try {
      const order = await api.post<{ id: string; orderNumber: string }>("/api/orders", { addressId, paymentId });
      toast.push(`Order ${order.orderNumber} placed (simulated).`);
      router.push(`/orders/${order.id}`);
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "Could not place order.", "error");
    } finally { setPlacing(false); }
  }

  if (loading) return <div className="card-amz animate-pulse h-64" aria-label="Loading checkout" />;
  if (error || !cart) {
    return (
      <div className="card-amz py-10 text-center">
        <p className="text-lg font-bold">Checkout needs sign-in</p>
        <p className="mt-1 text-muted">{error}</p>
        <Link href="/account/login" className="btn-yellow mt-4 inline-block px-6 py-2">Sign in</Link>
      </div>
    );
  }

  const active = cart.items.filter((i) => !i.savedForLater);
  const shipping = cart.subtotalCents >= cart.freeShippingThresholdCents || cart.subtotalCents === 0 ? 0 : 599;
  const tax = Math.round((cart.subtotalCents * 8) / 100);
  const total = cart.subtotalCents + shipping + tax;
  const selectedAddress = addresses.find((a) => a.id === addressId);
  const est = selectedAddress ? estimateDates(selectedAddress.zip, false) : null;

  return (
    <div>
      <h1 className="mb-1 text-[22px] font-bold">Checkout</h1>
      <p className="mb-3 text-[13px] text-muted">
        <span className="rounded bg-[#cc0c39] px-1.5 py-0.5 font-bold text-white">SIMULATED</span>{" "}
        Demo checkout — test cards only, no real charges or shipments.
      </p>
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <section className="card-amz" aria-label="Shipping address">
            <h2 className="mb-2 text-[16px] font-bold"><span className="mr-2 text-[#c45500]">1</span> Shipping address</h2>
            {addresses.length === 0 ? (
              <div>
                <p className="text-[13px] text-muted">No addresses yet.</p>
                <Link href="/account/addresses" className="btn-yellow mt-2 inline-block px-5 py-1.5 text-[13px]">Add a shipping address</Link>
              </div>
            ) : (
              <div className="space-y-2">
                {addresses.map((a) => (
                  <label key={a.id} className={`flex cursor-pointer gap-2 rounded border p-3 text-[13px] ${addressId === a.id ? "border-[#e77600] bg-[#fef8f2]" : "border-border"}`}>
                    <input type="radio" name="address" checked={addressId === a.id} onChange={() => setAddressId(a.id)} className="mt-0.5 accent-[#007185]" />
                    <span>
                      <strong>{a.label}</strong> — {a.fullName}, {a.street}, {a.city}, {a.state} {a.zip}
                      {a.isDefault ? <span className="ml-1 rounded bg-[#f0f2f2] px-1 text-[11px]">Default</span> : null}
                    </span>
                  </label>
                ))}
                <Link href="/account/addresses" className="text-[13px]">+ Add another address</Link>
              </div>
            )}
            {est ? <p className="mt-2 text-[13px] text-green">Estimated delivery ({est.label}): {est.fromLabel} – {est.toLabel}</p> : null}
          </section>

          <section className="card-amz" aria-label="Payment method">
            <h2 className="mb-2 text-[16px] font-bold"><span className="mr-2 text-[#c45500]">2</span> Payment method <span className="text-[12px] font-normal text-muted">(simulated test cards)</span></h2>
            {payments.length === 0 ? (
              <div>
                <p className="text-[13px] text-muted">No payment methods yet. Use test card 4242 4242 4242 4242.</p>
                <Link href="/account/payments" className="btn-yellow mt-2 inline-block px-5 py-1.5 text-[13px]">Add a test card</Link>
              </div>
            ) : (
              <div className="space-y-2">
                {payments.map((p) => (
                  <label key={p.id} className={`flex cursor-pointer gap-2 rounded border p-3 text-[13px] ${paymentId === p.id ? "border-[#e77600] bg-[#fef8f2]" : "border-border"}`}>
                    <input type="radio" name="payment" checked={paymentId === p.id} onChange={() => setPaymentId(p.id)} className="mt-0.5 accent-[#007185]" />
                    <span><strong>{p.brand}</strong> ending in {p.last4} · Expires {String(p.expiryMonth).padStart(2, "0")}/{p.expiryYear} <span className="rounded bg-[#f0f2f2] px-1 text-[11px]">SIMULATED</span></span>
                  </label>
                ))}
                <Link href="/account/payments" className="text-[13px]">+ Add another test card</Link>
              </div>
            )}
          </section>

          <section className="card-amz" aria-label="Review items">
            <h2 className="mb-2 text-[16px] font-bold"><span className="mr-2 text-[#c45500]">3</span> Review items</h2>
            {active.length === 0 ? (
              <p className="text-[13px] text-muted">Your cart is empty. <Link href="/s">Continue shopping</Link></p>
            ) : (
              <ul className="space-y-3">
                {active.map((item) => (
                  <li key={item.id} className="flex items-center gap-3">
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded border border-border">
                      <ProductImage gradient={item.product?.gradient} title={item.product?.title ?? "?"} brand={item.product?.brand} size="sm" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-[13px] font-medium">{item.product?.title}</p>
                      <p className="text-[12px] text-muted">Qty {item.quantity}{item.variant ? ` · ${item.variant}` : ""}{item.subscribe ? " · Subscribe & Save (simulated)" : ""}</p>
                    </div>
                    <Price cents={item.lineTotalCents} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="card-amz lg:sticky lg:top-32" aria-label="Order summary">
          <button type="button" disabled={placing || active.length === 0} onClick={() => void placeOrder()} className="btn-yellow w-full px-4 py-2 text-[14px] disabled:opacity-50">
            {placing ? "Placing order…" : "Place your order"}
          </button>
          <p className="mt-1 text-center text-[11px] text-muted">By placing your order you agree to this demo&apos;s simulated terms. No real charge occurs.</p>
          <dl className="mt-3 space-y-1.5 border-t border-border pt-3 text-[13px]">
            <div className="flex justify-between"><dt>Items ({cart.itemCount}):</dt><dd>${(cart.subtotalCents / 100).toFixed(2)}</dd></div>
            <div className="flex justify-between"><dt>Shipping &amp; handling:</dt><dd>{shipping === 0 ? "FREE (simulated)" : `$${(shipping / 100).toFixed(2)}`}</dd></div>
            <div className="flex justify-between"><dt>Estimated tax (8% demo):</dt><dd>${(tax / 100).toFixed(2)}</dd></div>
            {cart.savingsCents > 0 ? <div className="flex justify-between text-green"><dt>Total savings:</dt><dd>-${(cart.savingsCents / 100).toFixed(2)}</dd></div> : null}
            <div className="flex justify-between border-t border-border pt-2 text-[16px] font-bold text-[#b12704]"><dt>Order total:</dt><dd>${(total / 100).toFixed(2)}</dd></div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
