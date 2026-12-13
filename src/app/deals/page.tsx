"use client";

import { useCallback, useEffect, useState } from "react";
import { api, type Product } from "@/components/api";
import { ProductCard } from "@/components/ProductCard";
import { EmptyState, SkeletonCard, useNow } from "@/components/ui/primitives";

function pad(n: number) { return String(n).padStart(2, "0"); }

export default function DealsPage() {
  const [items, setItems] = useState<Product[]>([]);
  const [endsAt, setEndsAt] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const now = useNow(1000);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get<{ items: Product[]; endsAt: string }>("/api/deals");
      setItems(res.items);
      setEndsAt(res.endsAt);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load deals.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const remaining = endsAt ? Math.max(0, new Date(endsAt).getTime() - now) : 0;
  const h = Math.floor(remaining / 3600000);
  const m = Math.floor((remaining % 3600000) / 60000);
  const s = Math.floor((remaining % 60000) / 1000);

  return (
    <div>
      <div className="card-amz mb-4 flex flex-wrap items-center gap-4 bg-gradient-to-r from-[#cc0c39] to-[#e77600] !text-white" style={{ color: "#fff" }}>
        <div>
          <h1 className="text-2xl font-bold">Today&apos;s Deals</h1>
          <p className="text-[13px] text-white/85">Limited-time simulated deals. When the timer ends, tomorrow&apos;s deals take over.</p>
        </div>
        <div className="ml-auto flex items-center gap-2" role="timer" aria-label={`Deal ends in ${h} hours ${m} minutes ${s} seconds`}>
          <span className="text-[12px] font-bold uppercase tracking-wide">Ends in</span>
          {[pad(h), pad(m), pad(s)].map((v, i) => (
            <span key={i} className="flex items-center gap-2">
              <span className="rounded bg-white px-2 py-1 font-mono text-lg font-bold text-[#cc0c39]">{v}</span>
              {i < 2 ? <span className="font-bold">:</span> : null}
            </span>
          ))}
        </div>
      </div>

      {error ? (
        <EmptyState title="Deals unavailable" body={error} action={<button type="button" className="btn-yellow px-5 py-2" onClick={() => void load()}>Retry</button>} />
      ) : loading ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{[0,1,2,3,4,5,6,7].map((i) => <SkeletonCard key={i} />)}</div>
      ) : items.length === 0 ? (
        <EmptyState title="No deals right now" body="Check back tomorrow — new simulated deals drop daily. Browse the full catalog meanwhile." />
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {items.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}
