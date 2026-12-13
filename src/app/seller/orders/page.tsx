"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, type Order } from "@/components/api";
import { EmptyState } from "@/components/ui/primitives";

type Stats = { productCount: number; orderCount: number; revenueCents: number; unitsSold: number };

export default function SellerOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get<{ orders: Order[]; stats: Stats }>("/api/seller/orders");
      setOrders(res.orders);
      setStats(res.stats);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load seller orders.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  if (loading) return <div className="card-amz animate-pulse h-48" aria-label="Loading seller orders" />;

  return (
    <div>
      <h1 className="mb-1 text-[22px] font-bold">Seller orders</h1>
      <p className="mb-3 text-[13px] text-muted">Orders containing your products (simulated marketplace). Revenue counts only your line items.</p>
      {error ? (
        <div className="card-amz py-10 text-center">
          <p className="font-bold">Seller account required</p>
          <p className="mt-1 text-muted">{error}</p>
          <Link href="/seller" className="btn-yellow mt-4 inline-block px-5 py-2">Go to Seller Center</Link>
        </div>
      ) : orders.length === 0 ? (
        <EmptyState title="No orders yet" body="When shoppers buy your products in this demo, orders appear here." action={<Link href="/seller/products/new" className="btn-yellow px-5 py-2">List a product</Link>} />
      ) : (
        <>
          {stats ? (
            <div className="mb-4 grid grid-cols-3 gap-3">
              <div className="card-amz text-center"><p className="text-[12px] text-muted">ORDERS</p><p className="text-xl font-bold">{stats.orderCount}</p></div>
              <div className="card-amz text-center"><p className="text-[12px] text-muted">UNITS SOLD</p><p className="text-xl font-bold">{stats.unitsSold}</p></div>
              <div className="card-amz text-center"><p className="text-[12px] text-muted">REVENUE (SIM)</p><p className="text-xl font-bold">${(stats.revenueCents / 100).toFixed(2)}</p></div>
            </div>
          ) : null}
          <div className="space-y-3">
            {orders.map((o) => (
              <article key={o.id} className="card-amz">
                <div className="flex flex-wrap gap-x-5 text-[12px] text-muted">
                  <span>Order <strong className="text-text">#{o.orderNumber}</strong></span>
                  <span>{new Date(o.createdAt).toLocaleDateString()}</span>
                  <span className="font-bold text-green">{o.status.replace(/_/g, " ")}</span>
                  <span className="ml-auto">Ship to {o.addressSnapshot.city}, {o.addressSnapshot.state} {o.addressSnapshot.zip}</span>
                </div>
                <ul className="mt-2 divide-y divide-border text-[13px]">
                  {o.items.map((item, i) => (
                    <li key={i} className="flex items-center gap-3 py-2">
                      <span className="min-w-0 flex-1 line-clamp-1">{item.title} × {item.quantity}</span>
                      <span>${((item.unitPriceCents * item.quantity) / 100).toFixed(2)}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
