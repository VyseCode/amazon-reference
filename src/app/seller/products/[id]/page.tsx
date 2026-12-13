"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, type Product } from "@/components/api";
import { useToast } from "@/components/ui/primitives";

export default function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const [product, setProduct] = useState<Product | null>(null);
  const [form, setForm] = useState({ title: "", brand: "", department: "", description: "", price: "", listPrice: "", stock: "", primeEligible: false, subscribeEligible: false, subscribeDiscountPct: 5 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const all = await api.get<Product[]>("/api/seller/products");
      const found = all.find((p) => p.id === id);
      if (!found) throw new Error("Product not found in your seller catalog.");
      setProduct(found);
      setForm({
        title: found.title, brand: found.brand, department: found.department, description: found.description,
        price: (found.priceCents / 100).toFixed(2),
        listPrice: found.listPriceCents ? (found.listPriceCents / 100).toFixed(2) : "",
        stock: String(found.stock), primeEligible: found.primeEligible,
        subscribeEligible: found.subscribeEligible, subscribeDiscountPct: found.subscribeDiscountPct || 5,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load product.");
    } finally { setLoading(false); }
  }, [id]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.patch(`/api/seller/products/${id}`, {
        title: form.title, brand: form.brand, department: form.department, description: form.description,
        priceCents: Math.round(Number(form.price) * 100),
        listPriceCents: form.listPrice ? Math.round(Number(form.listPrice) * 100) : undefined,
        stock: Number(form.stock), primeEligible: form.primeEligible,
        subscribeEligible: form.subscribeEligible, subscribeDiscountPct: Number(form.subscribeDiscountPct),
      });
      toast.push("Product updated");
      router.push("/seller");
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Update failed.", "error");
    }
  }

  async function remove() {
    if (!window.confirm("Remove this product from the catalog (simulated)?")) return;
    try {
      await api.delete(`/api/seller/products/${id}`);
      toast.push("Product removed");
      router.push("/seller");
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Remove failed.", "error");
    }
  }

  if (loading) return <div className="card-amz animate-pulse h-48" aria-label="Loading product" />;
  if (error || !product) {
    return (
      <div className="card-amz py-10 text-center">
        <p className="font-bold">Product not found</p>
        <p className="mt-1 text-muted">{error}</p>
        <Link href="/seller" className="btn-yellow mt-4 inline-block px-5 py-2">Back to Seller Center</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[640px]">
      <h1 className="mb-3 text-[22px] font-bold">Edit product</h1>
      <form onSubmit={submit} className="card-amz space-y-3" aria-label="Edit product">
        <div>
          <label className="block text-[13px] font-bold" htmlFor="ep-title">Title</label>
          <input id="ep-title" required minLength={5} value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className="input-amz mt-1" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[13px] font-bold" htmlFor="ep-brand">Brand</label>
            <input id="ep-brand" required value={form.brand} onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))} className="input-amz mt-1" />
          </div>
          <div>
            <label className="block text-[13px] font-bold" htmlFor="ep-dept">Department</label>
            <input id="ep-dept" required value={form.department} onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))} className="input-amz mt-1" />
          </div>
        </div>
        <div>
          <label className="block text-[13px] font-bold" htmlFor="ep-desc">Description</label>
          <textarea id="ep-desc" required minLength={10} rows={4} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="input-amz mt-1" />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-[13px] font-bold" htmlFor="ep-price">Price ($)</label>
            <input id="ep-price" type="number" step="0.01" min="0.01" required value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} className="input-amz mt-1" />
          </div>
          <div>
            <label className="block text-[13px] font-bold" htmlFor="ep-list">List price ($)</label>
            <input id="ep-list" type="number" step="0.01" min="0.01" value={form.listPrice} onChange={(e) => setForm((f) => ({ ...f, listPrice: e.target.value }))} className="input-amz mt-1" />
          </div>
          <div>
            <label className="block text-[13px] font-bold" htmlFor="ep-stock">Stock</label>
            <input id="ep-stock" type="number" min={0} required value={form.stock} onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))} className="input-amz mt-1" />
          </div>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-[13px]">
          <input type="checkbox" checked={form.primeEligible} onChange={(e) => setForm((f) => ({ ...f, primeEligible: e.target.checked }))} className="h-4 w-4 accent-[#007185]" /> Prime-simulated eligible
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-[13px]">
          <input type="checkbox" checked={form.subscribeEligible} onChange={(e) => setForm((f) => ({ ...f, subscribeEligible: e.target.checked }))} className="h-4 w-4 accent-[#007185]" /> Subscribe &amp; Save eligible (simulated)
        </label>
        <div className="flex gap-2 pt-1">
          <button type="submit" className="btn-yellow flex-1 px-4 py-2">Save changes</button>
          <button type="button" onClick={() => void remove()} className="btn-white px-4 py-2 text-price-red">Remove product</button>
        </div>
        <p className="text-center text-[12px]"><Link href={`/dp/${product.id}`}>View live listing</Link> · <Link href="/seller">Seller Center</Link></p>
      </form>
    </div>
  );
}
