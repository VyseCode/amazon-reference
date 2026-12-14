"use client";

import { use, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, type Product } from "@/components/api";
import { CheckIcon, HeartIcon, ShieldIcon, TruckIcon } from "@/components/icons";
import { EmptyState, Price, PrimeBadge, ProductImage, Stars, useToast } from "@/components/ui/primitives";

type Review = { id: string; authorName: string; rating: number; title: string; body: string; helpfulCount: number; verifiedPurchase?: boolean; createdAt: string };
type Question = { id: string; authorName: string; question: string; answer?: string; answeredBy?: string; createdAt: string };
type Breakdown = { star: number; count: number; pct: number };
type PriceHist = { history: { date: string; priceCents: number }[]; currentCents: number; lowCents: number; highCents: number; avgCents: number };

function Sparkline({ history, currentCents }: { history: { date: string; priceCents: number }[]; currentCents: number }) {
  const points = history.length ? history : [{ date: "today", priceCents: currentCents }];
  const min = Math.min(...points.map((p) => p.priceCents));
  const max = Math.max(...points.map((p) => p.priceCents));
  const range = Math.max(1, max - min);
  const W = 560;
  const H = 90;
  const coords = points.map((p, i) => {
    const x = points.length === 1 ? W / 2 : (i / (points.length - 1)) * (W - 16) + 8;
    const y = H - 10 - ((p.priceCents - min) / range) * (H - 24);
    return `${x},${y}`;
  }).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Price history sparkline">
      <polyline points={coords} fill="none" stroke="#007185" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {points.length > 1 ? <circle cx={coords.split(" ").pop()?.split(",")[0]} cy={coords.split(" ").pop()?.split(",")[1]} r="4" fill="#cc0c39" /> : null}
    </svg>
  );
}

export function ProductPageClient({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const [product, setProduct] = useState<Product | null>(null);
  const [breakdown, setBreakdown] = useState<Breakdown[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [bundle, setBundle] = useState<{ items: Product[]; totalCents: number }>({ items: [], totalCents: 0 });
  const [priceHist, setPriceHist] = useState<PriceHist | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [qty, setQty] = useState(1);
  const [subscribe, setSubscribe] = useState(false);
  const [freq, setFreq] = useState("monthly");
  const [zip, setZip] = useState("");
  const [estimate, setEstimate] = useState<{ fromLabel: string; toLabel: string; label: string } | null>(null);
  const [bundleChecked, setBundleChecked] = useState<Record<string, boolean>>({});
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: "", body: "" });
  const [questionText, setQuestionText] = useState("");
  const [busy, setBusy] = useState(false);
  const [alertTarget, setAlertTarget] = useState("");
  const [myAlerts, setMyAlerts] = useState<{ id: string; type: string; targetCents?: number; status: string }[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const detail = await api.get<{ product: Product; ratingBreakdown: Breakdown[] }>(`/api/products/${id}`);
      setProduct(detail.product);
      setBreakdown(detail.ratingBreakdown);
      setSize(detail.product.sizes?.[0] ?? "");
      setColor(detail.product.colors?.[0] ?? "");
      const [rev, qs, bun, hist] = await Promise.all([
        api.get<{ items: Review[] }>(`/api/reviews?productId=${id}&limit=10`),
        api.get<Question[]>(`/api/questions?productId=${id}`),
        api.get<{ items: Product[]; totalCents: number }>(`/api/products/${id}/bundle`).catch(() => ({ items: [], totalCents: 0 })),
        api.get<PriceHist>(`/api/products/${id}/price-history`).catch(() => null),
      ]);
      setReviews(rev.items);
      setQuestions(qs);
      setBundle(bun);
      setPriceHist(hist);
      const checked: Record<string, boolean> = {};
      bun.items.forEach((b) => { checked[b.id] = true; });
      setBundleChecked(checked);
      try {
        const mine = await api.get<{ id: string; type: string; targetCents?: number; status: string }[]>("/api/alerts").catch(() => []);
        setMyAlerts((mine ?? []).filter((a) => a.status === "active"));
      } catch { /* signed-out shoppers simply see no existing alerts */ }
      try {
        const prev: string[] = JSON.parse(window.localStorage.getItem("amazora-recent") ?? "[]");
        const next = [id, ...prev.filter((x) => x !== id)].slice(0, 12);
        window.localStorage.setItem("amazora-recent", JSON.stringify(next));
        const savedZip = window.localStorage.getItem("amazora-zip") ?? "";
        if (savedZip) setZip(savedZip);
      } catch { /* ignore */ }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Product not found.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  useEffect(() => {
    if (!zip || zip.length !== 5 || !product) return;
    const t = window.setTimeout(async () => {
      try {
        const est = await api.get<{ fromLabel: string; toLabel: string; label: string }>(`/api/delivery-estimate?zip=${zip}&prime=${product.primeEligible ? 1 : 0}`);
        setEstimate(est);
      } catch { setEstimate(null); }
    }, 300);
    return () => window.clearTimeout(t);
  }, [zip, product]);

  const variantLabel = useMemo(() => [size, color].filter(Boolean).join(" / "), [size, color]);
  const bundleTotal = useMemo(() => {
    if (!product) return 0;
    let total = product.priceCents;
    for (const b of bundle.items) if (bundleChecked[b.id]) total += b.priceCents;
    return total;
  }, [product, bundle, bundleChecked]);

  async function addToCart(goCheckout = false) {
    if (!product) return;
    setBusy(true);
    try {
      await api.post("/api/cart/items", {
        productId: product.id,
        variant: variantLabel || undefined,
        quantity: qty,
        subscribe: subscribe && product.subscribeEligible,
        subscribeFrequency: freq,
      });
      toast.push("Added to cart");
      router.push(goCheckout ? "/checkout" : "/cart");
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "Could not add to cart.", "error");
      if (e instanceof Error && /signed in/i.test(e.message)) router.push("/account/login");
    } finally { setBusy(false); }
  }

  async function addBundleToCart() {
    if (!product) return;
    setBusy(true);
    try {
      await api.post("/api/cart/items", { productId: product.id, quantity: 1 });
      for (const b of bundle.items) {
        if (bundleChecked[b.id]) await api.post("/api/cart/items", { productId: b.id, quantity: 1 });
      }
      toast.push("Bundle added to cart");
      router.push("/cart");
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "Could not add bundle.", "error");
    } finally { setBusy(false); }
  }

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post("/api/reviews", { productId: id, rating: reviewForm.rating, title: reviewForm.title, body: reviewForm.body });
      toast.push("Review posted — thanks!");
      setReviewForm({ rating: 5, title: "", body: "" });
      await load();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Could not post review.", "error");
    }
  }

  async function submitQuestion(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post("/api/questions", { productId: id, question: questionText });
      toast.push("Question posted");
      setQuestionText("");
      const qs = await api.get<Question[]>(`/api/questions?productId=${id}`);
      setQuestions(qs);
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Could not post question.", "error");
    }
  }

  async function setPriceAlert() {
    if (!product) return;
    const parsed = Number(alertTarget);
    const targetCents = alertTarget.trim() && Number.isFinite(parsed) && parsed > 0
      ? Math.round(parsed * 100)
      : undefined;
    try {
      const created = await api.post<{ id: string; type: string; targetCents?: number; status: string }>("/api/alerts", {
        productId: product.id,
        type: "price_drop",
        ...(targetCents !== undefined ? { targetCents } : {}),
      });
      setMyAlerts((prev) => [...prev.filter((a) => a.type !== "price_drop"), created]);
      toast.push(`Price alert set${created.targetCents ? ` below $${(created.targetCents / 100).toFixed(2)}` : ""} (simulated)`);
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "Could not set price alert.", "error");
      if (e instanceof Error && /signed in/i.test(e.message)) router.push("/account/login");
    }
  }

  async function setBackInStockAlert() {
    if (!product) return;
    try {
      const created = await api.post<{ id: string; type: string; targetCents?: number; status: string }>("/api/alerts", {
        productId: product.id,
        type: "back_in_stock",
      });
      setMyAlerts((prev) => [...prev.filter((a) => a.type !== "back_in_stock"), created]);
      toast.push("We'll notify you here when this is back in stock (simulated).");
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "Could not set alert.", "error");
      if (e instanceof Error && /signed in/i.test(e.message)) router.push("/account/login");
    }
  }

  async function markHelpful(reviewId: string) {
    try {
      const updated = await api.post<Review>(`/api/reviews/${reviewId}/helpful`);
      setReviews((rs) => rs.map((r) => (r.id === reviewId ? { ...r, helpfulCount: updated.helpfulCount } : r)));
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Could not vote.", "error");
    }
  }

  if (loading) {
    return (
      <div className="card-amz animate-pulse" aria-label="Loading product">
        <div className="h-8 w-2/3 rounded bg-[#e3e6e6]" />
        <div className="mt-4 h-64 rounded bg-[#e3e6e6]" />
      </div>
    );
  }
  if (error || !product) {
    return <EmptyState title="Product not found" body={error || "This item may have been removed."} action={<Link href="/s" className="btn-yellow px-5 py-2">Back to search</Link>} />;
  }

  const discount = product.listPriceCents && product.listPriceCents > product.priceCents
    ? Math.round(((product.listPriceCents - product.priceCents) / product.listPriceCents) * 100) : 0;
  const subscribeUnit = product.subscribeEligible
    ? Math.round(product.priceCents * (1 - (product.subscribeDiscountPct || 5) / 100)) : product.priceCents;

  return (
    <div className="space-y-4">
      <nav className="text-[12px] text-muted" aria-label="Breadcrumb">
        <Link href="/s">All</Link> › <Link href={`/s?department=${encodeURIComponent(product.department)}`}>{product.department}</Link> › <span className="text-text">{product.brand}</span>
      </nav>

      <div className="card-amz grid gap-6 lg:grid-cols-[420px_1fr_260px]">
        <div>
          <div className="aspect-square overflow-hidden rounded border border-border">
            <ProductImage gradient={product.gradient} title={product.title} brand={product.brand} size="lg" />
          </div>
          <div className="mt-2 flex gap-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className={`h-16 w-16 overflow-hidden rounded border ${i === 0 ? "border-[#e77600] ring-1 ring-[#e77600]" : "border-border"}`}>
                <ProductImage gradient={product.gradient} title={product.title} brand={product.brand} size="sm" />
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-muted">Gradient placeholder imagery — no external product photos in this demo.</p>
        </div>

        <div>
          <h1 className="text-[22px] font-medium leading-snug">{product.title}</h1>
          <p className="mt-1 text-[13px]">
            Visit the <Link href={`/s?brand=${encodeURIComponent(product.brand)}`}>{product.brand} Store</Link>
            <span className="mx-2 text-border">|</span>
            <span className="text-muted">Sold by {product.sellerName} (simulated seller)</span>
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2 border-b border-border pb-3">
            <span className="font-medium">{product.ratingAvg.toFixed(1)}</span>
            <Stars rating={product.ratingAvg} size={17} />
            <a href="#reviews" className="text-[13px]">{product.ratingCount.toLocaleString()} ratings</a>
            <span className="text-border">|</span>
            <a href="#qa" className="text-[13px]">{questions.length} answered questions</a>
            {product.primeEligible ? <PrimeBadge /> : null}
          </div>

          <div className="mt-3 flex items-baseline gap-2">
            {discount > 0 ? <span className="text-[28px] font-light text-price-red">-{discount}%</span> : null}
            <Price cents={product.priceCents} />
          </div>
          {product.listPriceCents && product.listPriceCents > product.priceCents ? (
            <p className="text-[13px] text-muted">List Price: <span className="line-through">${(product.listPriceCents / 100).toFixed(2)}</span></p>
          ) : null}
          <p className="text-[12px] text-muted">FREE delivery simulated. Taxes calculated at checkout (8% demo rate).</p>

          {product.sizes && product.sizes.length > 0 ? (
            <fieldset className="mt-4">
              <legend className="mb-1.5 text-[13px] font-bold">Size: <span className="font-normal">{size}</span></legend>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button key={s} type="button" onClick={() => setSize(s)} aria-pressed={size === s} className={`rounded border px-3 py-1.5 text-[13px] ${size === s ? "border-[#e77600] bg-[#fef8f2] shadow-[0_0_0_1px_#e77600]" : "border-[#888c8c] bg-white hover:bg-[#f7fafa]"}`}>{s}</button>
                ))}
              </div>
            </fieldset>
          ) : null}
          {product.colors && product.colors.length > 0 ? (
            <fieldset className="mt-3">
              <legend className="mb-1.5 text-[13px] font-bold">Color: <span className="font-normal">{color}</span></legend>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button key={c} type="button" onClick={() => setColor(c)} aria-pressed={color === c} className={`rounded border px-3 py-1.5 text-[13px] ${color === c ? "border-[#e77600] bg-[#fef8f2] shadow-[0_0_0_1px_#e77600]" : "border-[#888c8c] bg-white hover:bg-[#f7fafa]"}`}>{c}</button>
                ))}
              </div>
            </fieldset>
          ) : null}

          {product.subscribeEligible ? (
            <fieldset className="mt-4 rounded border border-border p-3">
              <legend className="px-1 text-[13px] font-bold">Subscribe &amp; Save <span className="rounded bg-[#067d62] px-1.5 py-0.5 text-[11px] text-white">SIMULATED</span></legend>
              <label className="flex cursor-pointer items-start gap-2 text-[13px]">
                <input type="radio" name="purchase-type" checked={!subscribe} onChange={() => setSubscribe(false)} className="mt-0.5 accent-[#007185]" />
                <span>One-time purchase — <Price cents={product.priceCents} /></span>
              </label>
              <label className="mt-2 flex cursor-pointer items-start gap-2 text-[13px]">
                <input type="radio" name="purchase-type" checked={subscribe} onChange={() => setSubscribe(true)} className="mt-0.5 accent-[#007185]" />
                <span>
                  Subscribe &amp; Save — <Price cents={subscribeUnit} /> <span className="text-green">({product.subscribeDiscountPct}% off, simulated)</span>
                </span>
              </label>
              {subscribe ? (
                <label className="mt-2 block text-[13px]">
                  Deliver every{" "}
                  <select value={freq} onChange={(e) => setFreq(e.target.value)} className="rounded border border-[#888c8c] px-2 py-1" aria-label="Subscription frequency">
                    <option value="monthly">Monthly</option>
                    <option value="every2months">Every 2 months</option>
                    <option value="every3months">Every 3 months</option>
                  </select>
                  <span className="text-muted"> — cancel anytime in this demo (no real billing).</span>
                </label>
              ) : null}
            </fieldset>
          ) : null}

          <div className="mt-4">
            <h2 className="mb-1 font-bold">About this item</h2>
            <p className="text-[14px]">{product.description}</p>
            {product.bullets && product.bullets.length > 0 ? (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px]">
                {product.bullets.map((b, i) => <li key={i}>{b}</li>)}
              </ul>
            ) : null}
          </div>

          <div className="mt-4">
            <label className="block text-[13px] font-bold" htmlFor="zip-input">Delivery estimate by ZIP <span className="font-normal text-muted">(fictional zones)</span></label>
            <div className="mt-1 flex max-w-xs gap-2">
              <input id="zip-input" inputMode="numeric" maxLength={5} placeholder="e.g. 10001" value={zip} onChange={(e) => setZip(e.target.value.replace(/[^\d]/g, ""))} className="input-amz" />
            </div>
            {estimate ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-green"><TruckIcon size={16} /> {product.primeEligible ? "Prime-simulated delivery" : "Delivery"}: <strong>{estimate.fromLabel} – {estimate.toLabel}</strong> <span className="text-muted">({estimate.label})</span></p>
            ) : zip.length === 5 ? <p className="mt-1 text-[12px] text-muted">Estimating…</p> : null}
          </div>
        </div>

        <aside className="h-fit rounded-lg border border-border p-4" aria-label="Buy box">
          <Price cents={subscribe && product.subscribeEligible ? subscribeUnit : product.priceCents} />
          {product.primeEligible ? <p className="mt-1"><PrimeBadge /> <span className="text-[12px] text-muted">FREE One-Day (simulated)</span></p> : null}
          <p className="mt-2 text-[13px] text-green">{estimate ? `${estimate.fromLabel} – ${estimate.toLabel}` : "Enter ZIP for delivery date"}</p>
          <p className={`mt-1 text-[13px] ${product.stock > 0 ? "text-green" : "text-price-red"}`}>
            {product.stock > 0 ? (product.stock <= 5 ? `Only ${product.stock} left in stock — order soon.` : "In Stock") : "Currently unavailable"}
          </p>
          <label className="mt-3 block text-[12px] text-muted" htmlFor="qty-select">Quantity:</label>
          <select id="qty-select" value={qty} onChange={(e) => setQty(Number(e.target.value))} className="mt-0.5 w-full rounded-lg border border-[#888c8c] bg-[#f0f2f2] px-2 py-1.5 shadow-sm" aria-label="Quantity">
            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
          <button type="button" disabled={busy || product.stock <= 0} onClick={() => void addToCart(false)} className="btn-yellow mt-3 w-full px-4 py-2 text-[13px]">Add to Cart</button>
          <button type="button" disabled={busy || product.stock <= 0} onClick={() => void addToCart(true)} className="btn-orange mt-2 w-full px-4 py-2 text-[13px]">Buy Now</button>
          <p className="mt-3 flex items-center gap-1.5 text-[12px] text-muted"><ShieldIcon size={14} /> Secure transaction (simulated)</p>
          <p className="text-[12px] text-muted">Ships from Amazora.demo · Sold by {product.sellerName}</p>
          <p className="mt-2 text-[11px] text-muted">Returns: 30-day demo returns on delivered orders.</p>
          <button
            type="button"
            className="mt-3 flex items-center gap-1.5 text-[13px] text-link hover:underline"
            onClick={async () => {
              try { await api.post("/api/wishlist", { productId: product.id }); toast.push("Saved to wishlist"); }
              catch (e) { toast.push(e instanceof Error ? e.message : "Sign in first.", "error"); }
            }}
          >
            <HeartIcon size={16} /> Add to List
          </button>

          <div className="mt-4 border-t border-border pt-3" aria-label="Price and stock alerts">
            <p className="text-[13px] font-bold">Price &amp; stock alerts <span className="rounded bg-[#cc0c39] px-1.5 py-0.5 text-[11px] text-white">SIMULATED</span></p>
            {product.stock > 0 ? (
              <div className="mt-2">
                <label className="block text-[12px] text-muted" htmlFor="alert-target">Notify me below (optional, defaults to −10%)</label>
                <div className="mt-1 flex gap-2">
                  <input id="alert-target" inputMode="decimal" placeholder={`$${(product.priceCents / 100).toFixed(2)}`} value={alertTarget} onChange={(e) => setAlertTarget(e.target.value.replace(/[^\d.]/g, ""))} className="input-amz" />
                  <button type="button" onClick={() => void setPriceAlert()} className="btn-white shrink-0 px-3 py-1.5 text-[13px]">Set price alert</button>
                </div>
                {myAlerts.some((a) => a.type === "price_drop") ? (
                  <p className="mt-1 text-[12px] text-green">Alert active{myAlerts.find((a) => a.type === "price_drop")?.targetCents ? ` below $${((myAlerts.find((a) => a.type === "price_drop")?.targetCents ?? 0) / 100).toFixed(2)}` : ""} — manage in <Link href="/account/alerts" className="underline">your alerts</Link>.</p>
                ) : null}
              </div>
            ) : (
              <div className="mt-2">
                <button type="button" onClick={() => void setBackInStockAlert()} className="btn-yellow w-full px-4 py-2 text-[13px]">Notify me when back in stock</button>
                {myAlerts.some((a) => a.type === "back_in_stock") ? (
                  <p className="mt-1 text-[12px] text-green">You&apos;re on the list — manage in <Link href="/account/alerts" className="underline">your alerts</Link>.</p>
                ) : null}
              </div>
            )}
          </div>
        </aside>
      </div>

      {bundle.items.length > 0 ? (
        <section className="card-amz" aria-label="Frequently bought together">
          <h2 className="text-lg font-bold">Frequently bought together <span className="rounded bg-[#232f3e] px-1.5 py-0.5 align-middle text-[11px] text-white">CREATIVE</span></h2>
          <p className="text-[13px] text-muted">Bundle builder: tick items to combine prices, then add the whole bundle to your cart.</p>
          <div className="mt-3 flex flex-wrap items-start gap-3">
            <div className="w-36">
              <div className="aspect-square overflow-hidden rounded border border-border"><ProductImage gradient={product.gradient} title={product.title} brand={product.brand} /></div>
              <p className="mt-1 text-[12px] font-bold">This item</p>
              <Price cents={product.priceCents} />
            </div>
            {bundle.items.map((b) => (
              <div key={b.id} className="flex items-start gap-2">
                <span className="pt-10 text-xl text-muted">+</span>
                <div className="w-36">
                  <div className="aspect-square overflow-hidden rounded border border-border"><ProductImage gradient={b.gradient} title={b.title} brand={b.brand} /></div>
                  <label className="mt-1 flex cursor-pointer items-start gap-1.5 text-[12px]">
                    <input type="checkbox" checked={Boolean(bundleChecked[b.id])} onChange={(e) => setBundleChecked((s) => ({ ...s, [b.id]: e.target.checked }))} className="mt-0.5 accent-[#007185]" />
                    <span className="line-clamp-2">{b.title}</span>
                  </label>
                  <Price cents={b.priceCents} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-3">
            <p className="text-[15px]">Total for selected: <Price cents={bundleTotal} /></p>
            <button type="button" disabled={busy} onClick={() => void addBundleToCart()} className="btn-yellow px-5 py-1.5 text-[13px]">Add selected to cart</button>
          </div>
        </section>
      ) : null}

      {priceHist ? (
        <section className="card-amz" aria-label="Price history">
          <h2 className="text-lg font-bold">Price history <span className="rounded bg-[#232f3e] px-1.5 py-0.5 align-middle text-[11px] text-white">CREATIVE</span></h2>
          <p className="text-[13px] text-muted">Seeded 30-day simulated history. Current price vs. typical range helps you spot a real deal.</p>
          <div className="mt-2 max-w-2xl"><Sparkline history={priceHist.history} currentCents={priceHist.currentCents} /></div>
          <div className="mt-2 flex flex-wrap gap-4 text-[13px]">
            <span>Low: <strong>${(priceHist.lowCents / 100).toFixed(2)}</strong></span>
            <span>Average: <strong>${(priceHist.avgCents / 100).toFixed(2)}</strong></span>
            <span>High: <strong>${(priceHist.highCents / 100).toFixed(2)}</strong></span>
            <span>Now: <strong className="text-price-red">${(priceHist.currentCents / 100).toFixed(2)}</strong></span>
          </div>
        </section>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <section id="reviews" className="card-amz" aria-label="Customer reviews">
          <h2 className="text-lg font-bold">Customer reviews</h2>
          <div className="mt-2 flex items-center gap-2">
            <Stars rating={product.ratingAvg} size={18} />
            <span className="font-bold">{product.ratingAvg.toFixed(1)} out of 5</span>
            <span className="text-[13px] text-muted">{product.ratingCount} global ratings</span>
          </div>
          <div className="mt-3 space-y-1.5">
            {breakdown.map((b) => (
              <div key={b.star} className="flex items-center gap-2 text-[13px]">
                <span className="w-12 text-link">{b.star} star</span>
                <div className="h-4 flex-1 overflow-hidden rounded border border-[#888c8c] bg-[#f0f2f2]">
                  <div className="h-full bg-[#ffa41c]" style={{ width: `${b.pct}%` }} />
                </div>
                <span className="w-10 text-right text-link">{b.pct}%</span>
              </div>
            ))}
          </div>

          <h3 className="mt-5 font-bold">Review this product</h3>
          <p className="text-[12px] text-muted">Share your thoughts with other fictional customers.</p>
          <form onSubmit={submitReview} className="mt-2 space-y-2">
            <label className="block text-[13px]">Your rating
              <select value={reviewForm.rating} onChange={(e) => setReviewForm((f) => ({ ...f, rating: Number(e.target.value) }))} className="input-amz mt-1" aria-label="Rating">
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n > 1 ? "s" : ""}</option>)}
              </select>
            </label>
            <label className="block text-[13px]">Headline
              <input required minLength={3} maxLength={140} value={reviewForm.title} onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))} className="input-amz mt-1" placeholder="Summarize your experience" />
            </label>
            <label className="block text-[13px]">Review
              <textarea required minLength={10} maxLength={4000} rows={4} value={reviewForm.body} onChange={(e) => setReviewForm((f) => ({ ...f, body: e.target.value }))} className="input-amz mt-1" placeholder="What did you like or dislike?" />
            </label>
            <button type="submit" className="btn-yellow px-5 py-1.5 text-[13px]">Submit review</button>
          </form>

          <div className="mt-5 space-y-4">
            {reviews.length === 0 ? <p className="text-[13px] text-muted">No reviews yet. Be the first to review this fictional product.</p> : null}
            {reviews.map((r) => (
              <article key={r.id} className="border-t border-border pt-3">
                <p className="flex items-center gap-2 text-[13px] font-bold">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#232f3e] text-[11px] text-white">{r.authorName.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()}</span>
                  {r.authorName}
                  {r.verifiedPurchase ? <span className="flex items-center gap-0.5 text-[11px] font-bold text-[#c45500]"><CheckIcon size={12} /> Verified Purchase (simulated)</span> : null}
                </p>
                <p className="mt-1 flex items-center gap-2"><Stars rating={r.rating} size={14} /><strong className="text-[13px]">{r.title}</strong></p>
                <p className="text-[12px] text-muted">Reviewed in the demo catalog · {new Date(r.createdAt).toLocaleDateString()}</p>
                <p className="mt-1 text-[13px]">{r.body}</p>
                <p className="mt-1 text-[12px] text-muted">{r.helpfulCount} people found this helpful</p>
                <button type="button" onClick={() => void markHelpful(r.id)} className="btn-white mt-1 px-4 py-1 text-[12px]">Helpful</button>
              </article>
            ))}
          </div>
        </section>

        <section id="qa" className="card-amz h-fit" aria-label="Questions and answers">
          <h2 className="text-lg font-bold">Questions and answers</h2>
          <form onSubmit={submitQuestion} className="mt-2 flex gap-2">
            <label className="sr-only" htmlFor="qa-input">Ask a question</label>
            <input id="qa-input" required minLength={8} maxLength={500} value={questionText} onChange={(e) => setQuestionText(e.target.value)} className="input-amz" placeholder="Have a question? Search answers…" />
            <button type="submit" className="btn-yellow shrink-0 px-4 py-1.5 text-[13px]">Ask</button>
          </form>
          <div className="mt-4 space-y-4">
            {questions.length === 0 ? <p className="text-[13px] text-muted">No questions yet. Ask the first one above.</p> : null}
            {questions.map((qq) => (
              <article key={qq.id} className="border-t border-border pt-3 text-[13px]">
                <p><strong>Q:</strong> {qq.question} <span className="text-muted">— {qq.authorName}</span></p>
                {qq.answer ? (
                  <p className="mt-1"><strong>A:</strong> {qq.answer} <span className="text-muted">— {qq.answeredBy || product.sellerName} (simulated answer)</span></p>
                ) : (
                  <p className="mt-1 text-muted">Awaiting a simulated seller answer.</p>
                )}
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
