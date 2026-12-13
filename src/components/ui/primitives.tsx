"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { StarIcon } from "@/components/icons";

export function formatPrice(cents: number) {
  const dollars = Math.floor(Math.abs(cents) / 100);
  const rem = Math.abs(cents) % 100;
  const sign = cents < 0 ? "-" : "";
  return { sign, dollars: dollars.toLocaleString("en-US"), cents: String(rem).padStart(2, "0") };
}

export function Price({ cents, className = "" }: { cents: number; className?: string }) {
  const p = formatPrice(cents);
  return (
    <span className={className} aria-label={`$${p.dollars}.${p.cents}`}>
      <span className="align-top text-[13px] relative top-[3px]">{p.sign}$</span>
      <span className="price-dollars">{p.dollars}</span>
      <span className="price-cents">{p.cents}</span>
    </span>
  );
}

export function Stars({ rating, size = 16 }: { rating: number; size?: number }) {
  const pct = Math.min(100, Math.max(0, (rating / 5) * 100));
  return (
    <span className="relative inline-flex shrink-0" role="img" aria-label={`${rating} out of 5 stars`}>
      <span className="flex text-[#d5d9d9]">
        {[0, 1, 2, 3, 4].map((i) => (
          <StarIcon key={i} size={size} />
        ))}
      </span>
      <span className="absolute inset-0 overflow-hidden" style={{ width: `${pct}%` }}>
        <span className="flex text-star">
          {[0, 1, 2, 3, 4].map((i) => (
            <StarIcon key={i} size={size} />
          ))}
        </span>
      </span>
    </span>
  );
}

export function PrimeBadge() {
  return (
    <span className="inline-flex items-center gap-0.5 align-middle" title="Prime-simulated: free fast delivery in this demo">
      <span className="font-bold italic text-[#00a8e1] text-[13px] leading-none">prime</span>
      <span className="text-[#00a8e1] text-[10px] leading-none">✓</span>
    </span>
  );
}

export function ProductImage({
  gradient,
  title,
  brand,
  size = "md",
}: {
  gradient?: string;
  title: string;
  brand?: string;
  size?: "sm" | "md" | "lg";
}) {
  const initials = title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
  const textSize = size === "lg" ? "text-6xl" : size === "sm" ? "text-xl" : "text-4xl";
  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center gap-1 p-4 text-center"
      style={{ background: gradient || "linear-gradient(135deg,#232f3e,#37475a)" }}
      aria-hidden
    >
      <span className={`font-bold text-white/90 ${textSize}`}>{initials || "?"}</span>
      {brand ? <span className="text-xs font-medium uppercase tracking-widest text-white/70">{brand}</span> : null}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="card-amz animate-pulse" aria-hidden>
      <div className="mb-3 h-44 rounded bg-[#e3e6e6]" />
      <div className="mb-2 h-4 w-3/4 rounded bg-[#e3e6e6]" />
      <div className="mb-2 h-4 w-1/2 rounded bg-[#e3e6e6]" />
      <div className="h-6 w-1/3 rounded bg-[#e3e6e6]" />
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="card-amz flex flex-col items-center gap-2 py-12 text-center">
      <p className="text-lg font-bold">{title}</p>
      <p className="max-w-md text-muted">{body}</p>
      {action}
    </div>
  );
}

type Toast = { id: number; message: string; kind: "success" | "error" };
const ToastCtx = createContext<{ push: (m: string, k?: "success" | "error") => void }>({ push: () => {} });
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const counter = useRef(0);
  const push = useCallback((message: string, kind: "success" | "error" = "success") => {
    const id = ++counter.current;
    setToasts((t) => [...t, { id, message, kind }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);
  return (
    <ToastCtx.Provider value={{ push }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`max-w-sm rounded px-4 py-3 text-sm shadow-lg ${
              t.kind === "error" ? "bg-[#cc0c39] text-white" : "bg-[#067d62] text-white"
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function Spinner({ label = "Loading…" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2" role="status">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#007185] border-t-transparent" />
      <span>{label}</span>
    </span>
  );
}

export function useNow(intervalMs = 1000) {
  // Start at 0 (SSR/prerender-safe under cacheComponents); a 0ms timeout
  // syncs to the real clock right after mount, then ticks on the interval.
  const [now, setNow] = useState(0);
  useEffect(() => {
    const sync = window.setTimeout(() => setNow(Date.now()), 0);
    const t = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => {
      window.clearTimeout(sync);
      window.clearInterval(t);
    };
  }, [intervalMs]);
  return now;
}
