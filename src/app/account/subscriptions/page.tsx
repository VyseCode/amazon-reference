"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, type Product } from "@/components/api";
import { Price, ProductImage, useToast } from "@/components/ui/primitives";

type Subscription = {
  id: string;
  productId: string;
  variant?: string;
  quantity: number;
  frequency: string;
  discountPct: number;
  status: "active" | "paused" | "cancelled";
  nextDeliveryAt?: string;
  lastOrderId?: string;
  skippedCount?: number;
  createdAt: string;
  product: Product | null;
};

const FREQUENCY_LABEL: Record<string, string> = {
  monthly: "Monthly",
  every2months: "Every 2 months",
  every3months: "Every 3 months",
};

function fmtDate(iso?: string) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function SubscriptionsPage() {
  const toast = useToast();
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setSubs(await api.get<Subscription[]>("/api/subscriptions"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load subscriptions.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  async function act(id: string, patch: Record<string, unknown>, message: string) {
    setBusyId(id);
    try {
      await api.patch(`/api/subscriptions/${id}`, patch);
      toast.push(message);
      await load();
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "Update failed.", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function cancel(id: string) {
    setBusyId(id);
    try {
      await api.delete(`/api/subscriptions/${id}`);
      toast.push("Subscription cancelled (simulated — no further deliveries).");
      await load();
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "Cancel failed.", "error");
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <div className="card-amz animate-pulse h-48" aria-label="Loading subscriptions" />;

  return (
    <div>
      <h1 className="mb-1 text-[22px] font-bold">Your Subscriptions</h1>
      <p className="mb-4 text-[13px] text-muted">
        <span className="rounded bg-[#cc0c39] px-1.5 py-0.5 font-bold text-white">SIMULATED</span>{" "}
        Subscribe &amp; Save plans are fictional in this demo — no recurring charges are ever made. Pause, skip, or cancel anytime.
      </p>

      {error ? (
        <div className="card-amz py-8 text-center">
          <p className="text-muted">{error}</p>
          <Link href="/account/login" className="btn-yellow mt-3 inline-block px-5 py-2">Sign in</Link>
        </div>
      ) : subs.length === 0 ? (
        <div className="card-amz py-10 text-center">
          <p className="font-bold">No subscriptions yet</p>
          <p className="mt-1 text-[13px] text-muted">Choose “Subscribe &amp; Save” on an eligible product, then check out to create a plan here.</p>
          <Link href="/s" className="btn-yellow mt-3 inline-block px-5 py-2">Browse products</Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {subs.map((s) => {
            const cancelled = s.status === "cancelled";
            const paused = s.status === "paused";
            return (
              <li key={s.id} className={`card-amz flex flex-wrap gap-4 ${cancelled ? "opacity-70" : ""}`}>
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded border border-border">
                  <ProductImage gradient={s.product?.gradient} title={s.product?.title ?? "?"} brand={s.product?.brand} size="sm" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-medium">
                    {s.product ? <Link href={`/dp/${s.product.id}`} className="hover:underline">{s.product.title}</Link> : "Product unavailable"}
                  </p>
                  <p className="mt-0.5 text-[13px] text-muted">
                    Qty {s.quantity}{s.variant ? ` · ${s.variant}` : ""} · {FREQUENCY_LABEL[s.frequency] ?? s.frequency}
                    {s.discountPct > 0 ? ` · ${s.discountPct}% off (simulated)` : ""}
                  </p>
                  <p className="mt-1 text-[13px]">
                    <span className={`rounded px-1.5 py-0.5 text-[11px] font-bold text-white ${cancelled ? "bg-[#888c8c]" : paused ? "bg-[#b12704]" : "bg-[#067d62]"}`}>
                      {s.status.toUpperCase()}
                    </span>{" "}
                    {!cancelled ? (
                      <span className="text-muted">Next delivery (simulated): <strong className="text-text">{fmtDate(s.nextDeliveryAt)}</strong></span>
                    ) : (
                      <span className="text-muted">No further deliveries.</span>
                    )}
                    {s.skippedCount ? <span className="text-muted"> · Skipped {s.skippedCount}×</span> : null}
                  </p>
                  {s.product ? (
                    <p className="mt-1 text-[13px]">Per delivery: <Price cents={Math.round(s.product.priceCents * (1 - (s.discountPct || 0) / 100)) * s.quantity} /> <span className="text-muted">(simulated, not charged)</span></p>
                  ) : null}

                  {!cancelled ? (
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px]">
                      {paused ? (
                        <button type="button" disabled={busyId === s.id} onClick={() => void act(s.id, { action: "resume" }, "Subscription resumed")} className="btn-yellow px-3 py-1.5 disabled:opacity-50">Resume</button>
                      ) : (
                        <>
                          <button type="button" disabled={busyId === s.id} onClick={() => void act(s.id, { action: "pause" }, "Subscription paused")} className="btn-white px-3 py-1.5 disabled:opacity-50">Pause</button>
                          <button type="button" disabled={busyId === s.id} onClick={() => void act(s.id, { action: "skip_next" }, "Next delivery skipped")} className="btn-white px-3 py-1.5 disabled:opacity-50">Skip next delivery</button>
                        </>
                      )}
                      <label className="flex items-center gap-1 text-muted">
                        Every
                        <select
                          value={s.frequency}
                          disabled={busyId === s.id}
                          onChange={(e) => void act(s.id, { frequency: e.target.value }, "Frequency updated")}
                          className="rounded border border-[#888c8c] px-1.5 py-1 text-text"
                          aria-label="Subscription frequency"
                        >
                          <option value="monthly">Monthly</option>
                          <option value="every2months">Every 2 months</option>
                          <option value="every3months">Every 3 months</option>
                        </select>
                      </label>
                      <label className="flex items-center gap-1 text-muted">
                        Qty
                        <select
                          value={s.quantity}
                          disabled={busyId === s.id}
                          onChange={(e) => void act(s.id, { quantity: Number(e.target.value) }, "Quantity updated")}
                          className="rounded border border-[#888c8c] px-1.5 py-1 text-text"
                          aria-label="Subscription quantity"
                        >
                          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
                        </select>
                      </label>
                      <button type="button" disabled={busyId === s.id} onClick={() => void cancel(s.id)} className="text-[13px] text-price-red hover:underline disabled:opacity-50">Cancel subscription</button>
                    </div>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
