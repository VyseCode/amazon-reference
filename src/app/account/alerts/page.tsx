"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, type Product } from "@/components/api";
import { Price, ProductImage, useToast } from "@/components/ui/primitives";

type PriceAlert = {
  id: string;
  productId: string;
  type: "price_drop" | "back_in_stock";
  targetCents?: number;
  status: "active" | "triggered" | "dismissed";
  triggeredAt?: string;
  triggerPriceCents?: number;
  createdAt: string;
  product: Product | null;
};

function fmtDate(iso?: string) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function AlertsPage() {
  const toast = useToast();
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setAlerts(await api.get<PriceAlert[]>("/api/alerts"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load alerts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  async function dismiss(id: string) {
    setBusyId(id);
    try {
      await api.patch(`/api/alerts/${id}`, { status: "dismissed" });
      toast.push("Alert dismissed");
      await load();
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "Could not dismiss.", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(id: string) {
    setBusyId(id);
    try {
      await api.delete(`/api/alerts/${id}`);
      toast.push("Alert deleted");
      await load();
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "Could not delete.", "error");
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <div className="card-amz animate-pulse h-48" aria-label="Loading alerts" />;

  const triggered = alerts.filter((a) => a.status === "triggered");
  const active = alerts.filter((a) => a.status === "active");

  return (
    <div>
      <h1 className="mb-1 text-[22px] font-bold">Price &amp; stock alerts</h1>
      <p className="mb-4 text-[13px] text-muted">
        <span className="rounded bg-[#cc0c39] px-1.5 py-0.5 font-bold text-white">SIMULATED</span>{" "}
        In-app notifications only — no email, push, or SMS. Alerts fire when a seller lowers a price or restocks in this demo.
      </p>

      {error ? (
        <div className="card-amz py-8 text-center">
          <p className="text-muted">{error}</p>
          <Link href="/account/login" className="btn-yellow mt-3 inline-block px-5 py-2">Sign in</Link>
        </div>
      ) : alerts.length === 0 ? (
        <div className="card-amz py-10 text-center">
          <p className="font-bold">No alerts yet</p>
          <p className="mt-1 text-[13px] text-muted">Open a product and choose “Set price alert” or “Notify me when back in stock”.</p>
          <Link href="/s" className="btn-yellow mt-3 inline-block px-5 py-2">Browse products</Link>
        </div>
      ) : (
        <div className="space-y-6">
          {triggered.length > 0 ? (
            <section aria-label="Triggered alerts">
              <h2 className="mb-2 text-[16px] font-bold">Triggered <span className="rounded bg-[#cc0c39] px-1.5 py-0.5 text-[11px] text-white">{triggered.length}</span></h2>
              <ul className="space-y-3">
                {triggered.map((a) => (
                  <li key={a.id} className="card-amz flex flex-wrap gap-4 border-l-4 border-l-[#cc0c39]">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded border border-border">
                      <ProductImage gradient={a.product?.gradient} title={a.product?.title ?? "?"} brand={a.product?.brand} size="sm" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-medium">
                        {a.product ? <Link href={`/dp/${a.product.id}`} className="hover:underline">{a.product.title}</Link> : "Product unavailable"}
                      </p>
                      <p className="mt-0.5 text-[13px]">
                        {a.type === "price_drop" ? (
                          <>Price dropped to <strong><Price cents={a.triggerPriceCents ?? a.product?.priceCents ?? 0} /></strong>{a.targetCents ? <> (your target <Price cents={a.targetCents} />)</> : null}</>
                        ) : (
                          <>Back in stock{a.triggerPriceCents ? <> at <Price cents={a.triggerPriceCents} /></> : null}</>
                        )}
                        <span className="text-muted"> · {fmtDate(a.triggeredAt)}</span>
                      </p>
                      <div className="mt-2 flex gap-2 text-[13px]">
                        {a.product ? <Link href={`/dp/${a.product.id}`} className="btn-yellow px-3 py-1.5">View product</Link> : null}
                        <button type="button" disabled={busyId === a.id} onClick={() => void dismiss(a.id)} className="btn-white px-3 py-1.5 disabled:opacity-50">Dismiss</button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section aria-label="Active alerts">
            <h2 className="mb-2 text-[16px] font-bold">Watching</h2>
            {active.length === 0 ? (
              <p className="text-[13px] text-muted">No active alerts. Dismissed alerts are hidden here — re-create one from the product page anytime.</p>
            ) : (
              <ul className="space-y-3">
                {active.map((a) => (
                  <li key={a.id} className="card-amz flex flex-wrap gap-4">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded border border-border">
                      <ProductImage gradient={a.product?.gradient} title={a.product?.title ?? "?"} brand={a.product?.brand} size="sm" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-medium">
                        {a.product ? <Link href={`/dp/${a.product.id}`} className="hover:underline">{a.product.title}</Link> : "Product unavailable"}
                      </p>
                      <p className="mt-0.5 text-[13px] text-muted">
                        {a.type === "price_drop" ? (
                          <>Notify me below <strong className="text-text"><Price cents={a.targetCents ?? 0} /></strong> · now <Price cents={a.product?.priceCents ?? 0} /></>
                        ) : (
                          <>Notify me when back in stock{a.product ? <> · currently {a.product.stock > 0 ? `${a.product.stock} in stock` : "out of stock"}</> : null}</>
                        )}
                      </p>
                      <div className="mt-2 flex gap-2 text-[13px]">
                        <button type="button" disabled={busyId === a.id} onClick={() => void remove(a.id)} className="text-price-red hover:underline disabled:opacity-50">Delete alert</button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
