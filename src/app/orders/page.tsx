"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, type Order } from "@/components/api";
import { ProductImage } from "@/components/ui/primitives";

const STATUS_LABEL: Record<string, string> = {
  placed: "Order placed",
  shipped: "Shipped",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Return requested",
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get<{ items: Order[] }>("/api/orders?limit=48");
      setOrders(res.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load orders.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  if (loading) return <div className="card-amz animate-pulse h-48" aria-label="Loading orders" />;

  return (
    <div>
      <h1 className="mb-3 text-[22px] font-bold">Your Orders</h1>
      {error ? (
        <div className="card-amz py-10 text-center">
          <p className="font-bold">Sign in to see your orders</p>
          <p className="mt-1 text-muted">{error}</p>
          <Link href="/account/login" className="btn-yellow mt-4 inline-block px-6 py-2">Sign in</Link>
        </div>
      ) : orders.length === 0 ? (
        <div className="card-amz py-10 text-center">
          <p className="text-lg font-bold">No orders yet</p>
          <p className="mt-1 text-muted">When you place a demo order, it will appear here with simulated tracking.</p>
          <Link href="/s" className="btn-yellow mt-4 inline-block px-6 py-2">Start shopping</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <article key={o.id} className="card-amz !p-0 overflow-hidden">
              <div className="flex flex-wrap gap-x-6 gap-y-1 bg-[#f0f2f2] px-4 py-2.5 text-[12px]">
                <span><span className="block text-muted">ORDER PLACED</span><strong>{new Date(o.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</strong></span>
                <span><span className="block text-muted">TOTAL</span><strong>${(o.totalCents / 100).toFixed(2)}</strong></span>
                <span><span className="block text-muted">SHIP TO</span><strong>{o.addressSnapshot.fullName}</strong></span>
                <span className="ml-auto text-right"><span className="block text-muted">ORDER # {o.orderNumber}</span><Link href={`/orders/${o.id}`}>View order details</Link></span>
              </div>
              <div className="flex flex-wrap items-center gap-4 p-4">
                <div className="flex -space-x-3">
                  {o.items.slice(0, 3).map((item, i) => (
                    <div key={i} className="h-16 w-16 overflow-hidden rounded-full border-2 border-white shadow">
                      <ProductImage title={item.title} brand={item.brand} size="sm" />
                    </div>
                  ))}
                </div>
                <div className="min-w-0 flex-1">
                  <p className={`font-bold ${o.status === "cancelled" ? "text-price-red" : "text-green"}`}>{STATUS_LABEL[o.status] ?? o.status}</p>
                  <p className="line-clamp-1 text-[13px] text-muted">{o.items.map((i) => i.title).join(" · ")}</p>
                  {o.estimatedDelivery && o.status !== "delivered" && o.status !== "cancelled" ? (
                    <p className="text-[12px] text-muted">Estimated delivery (simulated): {new Date(o.estimatedDelivery).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</p>
                  ) : null}
                </div>
                <Link href={`/orders/${o.id}`} className="btn-white px-4 py-1.5 text-[13px]">Track package</Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
