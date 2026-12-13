"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, type Product } from "@/components/api";
import { HeartIcon } from "@/components/icons";
import { Price, PrimeBadge, ProductImage, Stars, useToast } from "@/components/ui/primitives";

export function ProductCard({ product }: { product: Product }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [wished, setWished] = useState(false);
  const discount =
    product.listPriceCents && product.listPriceCents > product.priceCents
      ? Math.round(((product.listPriceCents - product.priceCents) / product.listPriceCents) * 100)
      : 0;

  async function addToCart() {
    setBusy(true);
    try {
      await api.post("/api/cart/items", { productId: product.id, quantity: 1 });
      toast.push("Added to cart");
      router.refresh();
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "Could not add to cart. Sign in first.", "error");
      if (e instanceof Error && /signed in/i.test(e.message)) router.push("/account/login");
    } finally {
      setBusy(false);
    }
  }

  async function toggleWish() {
    try {
      if (wished) {
        await api.delete(`/api/wishlist?productId=${product.id}`);
        setWished(false);
        toast.push("Removed from wishlist");
      } else {
        await api.post("/api/wishlist", { productId: product.id });
        setWished(true);
        toast.push("Saved to wishlist");
      }
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "Sign in to use wishlist.", "error");
    }
  }

  return (
    <article className="card-amz flex flex-col !p-0 overflow-hidden">
      <div className="relative">
        <Link href={`/dp/${product.id}`} className="block aspect-square" aria-label={product.title}>
          <ProductImage gradient={product.gradient} title={product.title} brand={product.brand} />
        </Link>
        <button
          type="button"
          onClick={() => void toggleWish()}
          aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={wished}
          className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-white shadow hover:bg-[#f7fafa]"
        >
          <HeartIcon size={18} filled={wished} className={wished ? "text-price-red" : "text-[#565959]"} />
        </button>
        {discount > 0 ? (
          <span className="absolute left-2 top-2 rounded-sm bg-price-red px-1.5 py-0.5 text-[12px] font-bold text-white">
            -{discount}%
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <p className="text-[11px] uppercase tracking-wide text-muted">{product.brand}</p>
        <Link href={`/dp/${product.id}`} className="line-clamp-2 text-[15px] leading-snug text-text hover:text-link-hover hover:underline">
          {product.title}
        </Link>
        <div className="flex items-center gap-1.5">
          <Stars rating={product.ratingAvg} size={15} />
          <span className="text-[12px] text-link">{product.ratingCount.toLocaleString()}</span>
          {product.primeEligible ? <PrimeBadge /> : null}
        </div>
        <div className="mt-0.5 flex items-baseline gap-2">
          <Price cents={product.priceCents} />
          {product.listPriceCents && product.listPriceCents > product.priceCents ? (
            <span className="text-[12px] text-muted line-through">
              ${(product.listPriceCents / 100).toFixed(2)}
            </span>
          ) : null}
        </div>
        {product.deal?.isDeal ? (
          <div className="mt-1">
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#f0f2f2]">
              <div className="h-full rounded-full bg-gradient-to-r from-[#cc0c39] to-[#e77600]" style={{ width: `${product.deal.claimedPct}%` }} />
            </div>
            <p className="mt-0.5 text-[11px] font-bold text-price-red">{product.deal.claimedPct}% claimed — deal</p>
          </div>
        ) : null}
        <p className={`text-[12px] ${product.stock > 0 ? "text-green" : "text-price-red"}`}>
          {product.stock > 0 ? (product.stock <= 5 ? `Only ${product.stock} left in stock` : "In stock") : "Out of stock"}
        </p>
        <button
          type="button"
          disabled={busy || product.stock <= 0}
          onClick={() => void addToCart()}
          className="btn-yellow mt-auto w-full px-4 py-1.5 text-[13px]"
        >
          {busy ? "Adding…" : "Add to cart"}
        </button>
      </div>
    </article>
  );
}
