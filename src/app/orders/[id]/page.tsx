"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, type Order } from "@/components/api";
import { CheckIcon } from "@/components/icons";
import { ProductImage, Price, useToast } from "@/components/ui/primitives";

export default function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [returnReason, setReturnReason] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setOrder(await api.get<Order>(`/api/orders/${id}`));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Order not found.");
    } finally { setLoading(false); }
  }, [id]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  async function cancel() {
    setBusy(true);
    try {
      await api.post(`/api/orders/${id}/cancel`);
      toast.push("Order cancelled (simulated refund).");
      await load();
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "Could not cancel.", "error");
    } finally { setBusy(false); }
  }

  async function requestReturn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post(`/api/orders/${id}/return`, { reason: returnReason });
      toast.push("Return requested (simulated).");
      setReturnReason("");
      await load();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Could not request return.", "error");
    } finally { setBusy(false); }
  }

  if (loading) return <div className="card-amz animate-pulse h-48" aria-label="Loading order" />;
  if (error || !order) {
    return (
      <div className="card-amz py-10 text-center">
        <p className="text-lg font-bold">Order not found</p>
        <p className="mt-1 text-muted">{error || "This order does not exist or belongs to another account."}</p>
        <Link href="/orders" className="btn-yellow mt-4 inline-block px-6 py-2">Back to orders</Link>
      </div>
    );
  }

  const stepIdx = order.trackingSteps.findIndex((s) => s.status === "current");

  return (
    <div className="space-y-4">
      <div className="card-amz">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-[20px] font-bold">Order details</h1>
          <span className="text-[13px] text-muted">Order # {order.orderNumber}</span>
        </div>
        <p className="mt-1 text-[13px] text-muted">
          Placed {new Date(order.createdAt).toLocaleString()} · Payment: {order.paymentBrand} ending in {order.paymentLast4} (simulated) · Auth {order.authCode}
        </p>
        <p className={`mt-2 inline-block rounded px-2 py-0.5 text-[13px] font-bold ${order.status === "cancelled" ? "bg-[#fde8e8] text-price-red" : "bg-[#e6f4ea] text-green"}`}>
          {order.status.replace(/_/g, " ").toUpperCase()}
        </p>
        {order.returnRequested ? <p className="mt-1 text-[13px] text-muted">Return reason: {order.returnReason}</p> : null}
      </div>

      <section className="card-amz" aria-label="Tracking">
        <h2 className="font-bold">Tracking <span className="text-[12px] font-normal text-muted">(simulated — no carrier scans exist)</span></h2>
        <ol className="mt-4 flex flex-col gap-0 sm:flex-row sm:items-start">
          {order.trackingSteps.map((step, i) => (
            <li key={i} className="relative flex flex-1 items-start gap-3 pb-4 sm:flex-col sm:items-center sm:pb-0 sm:text-center">
              {i < order.trackingSteps.length - 1 ? <span className={`absolute left-[13px] top-7 h-[calc(100%-28px)] w-0.5 sm:left-[calc(50%+18px)] sm:top-[13px] sm:h-0.5 sm:w-[calc(100%-36px)] ${step.status === "done" ? "bg-green" : "bg-[#d5d9d9]"}`} aria-hidden /> : null}
              <span className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${step.status === "done" ? "border-green bg-green text-white" : step.status === "current" ? "border-[#e77600] bg-[#fef8f2] text-[#e77600]" : "border-[#d5d9d9] bg-white text-muted"}`}>
                {step.status === "done" ? <CheckIcon size={14} /> : <span className="text-[11px] font-bold">{i + 1}</span>}
              </span>
              <span>
                <span className={`block text-[13px] ${step.status === "upcoming" ? "text-muted" : "font-bold"}`}>{step.label}</span>
                {step.at ? <span className="block text-[11px] text-muted">{new Date(step.at).toLocaleString()}</span> : null}
                {step.note ? <span className="block text-[11px] text-muted">{step.note}</span> : null}
              </span>
            </li>
          ))}
        </ol>
        {stepIdx >= 0 && order.estimatedDelivery ? (
          <p className="mt-2 text-[13px]">Estimated delivery (simulated): <strong>{new Date(order.estimatedDelivery).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</strong></p>
        ) : null}
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_320px]">
        <section className="card-amz" aria-label="Items">
          <h2 className="mb-3 font-bold">Items in this order</h2>
          <ul className="space-y-4">
            {order.items.map((item, i) => (
              <li key={i} className="flex gap-3">
                <Link href={`/dp/${item.productId}`} className="h-20 w-20 shrink-0 overflow-hidden rounded border border-border">
                  <ProductImage title={item.title} brand={item.brand} size="sm" />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/dp/${item.productId}`} className="line-clamp-2 text-[14px] hover:underline">{item.title}</Link>
                  <p className="text-[12px] text-muted">Sold by {item.sellerName} · Qty {item.quantity}{item.variant ? ` · ${item.variant}` : ""}</p>
                  {item.subscribe ? <p className="text-[12px] text-green">Subscribe &amp; Save · every {item.subscribeFrequency} (simulated)</p> : null}
                  <p className="mt-0.5 text-[13px]">Return window: 30 days after delivery (demo)</p>
                </div>
                <Price cents={item.unitPriceCents * item.quantity} />
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
            {order.status === "placed" ? (
              <button type="button" disabled={busy} onClick={() => void cancel()} className="btn-white px-4 py-1.5 text-[13px]">Cancel order</button>
            ) : null}
            <button type="button" className="btn-white px-4 py-1.5 text-[13px]" onClick={() => router.push("/orders")}>Back to orders</button>
          </div>
          {order.status === "delivered" && !order.returnRequested ? (
            <form onSubmit={requestReturn} className="mt-4 border-t border-border pt-3">
              <label className="block text-[13px] font-bold" htmlFor="return-reason">Request a return (simulated)</label>
              <div className="mt-1 flex gap-2">
                <input id="return-reason" required minLength={3} value={returnReason} onChange={(e) => setReturnReason(e.target.value)} className="input-amz" placeholder="Reason for return" />
                <button type="submit" disabled={busy} className="btn-yellow shrink-0 px-4 py-1.5 text-[13px]">Request return</button>
              </div>
            </form>
          ) : null}
        </section>

        <aside className="card-amz" aria-label="Order summary">
          <h2 className="mb-2 font-bold">Order summary</h2>
          <dl className="space-y-1.5 text-[13px]">
            <div className="flex justify-between"><dt>Items:</dt><dd>${(order.subtotalCents / 100).toFixed(2)}</dd></div>
            <div className="flex justify-between"><dt>Shipping &amp; handling:</dt><dd>{order.shippingCents === 0 ? "FREE" : `$${(order.shippingCents / 100).toFixed(2)}`}</dd></div>
            <div className="flex justify-between"><dt>Tax (8% demo):</dt><dd>${(order.taxCents / 100).toFixed(2)}</dd></div>
            {order.savingsCents > 0 ? <div className="flex justify-between text-green"><dt>Savings:</dt><dd>-${(order.savingsCents / 100).toFixed(2)}</dd></div> : null}
            <div className="flex justify-between border-t border-border pt-2 font-bold text-[#b12704]"><dt>Grand total:</dt><dd>${(order.totalCents / 100).toFixed(2)}</dd></div>
          </dl>
          <div className="mt-3 border-t border-border pt-3 text-[13px]">
            <p className="font-bold">Ship to:</p>
            <p>{order.addressSnapshot.fullName}<br />{order.addressSnapshot.street}<br />{order.addressSnapshot.city}, {order.addressSnapshot.state} {order.addressSnapshot.zip}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
