"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/components/api";
import { useToast } from "@/components/ui/primitives";

const DEPARTMENTS = ["Electronics", "Home & Kitchen", "Books", "Clothing & Accessories", "Sports & Outdoors", "Beauty", "Toys & Games", "Grocery"];

export default function NewProductPage() {
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState({
    title: "", brand: "", department: "Electronics", description: "",
    price: "", listPrice: "", stock: "10",
    primeEligible: false, subscribeEligible: false, subscribeDiscountPct: 5,
    sizes: "", colors: "",
  });
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const created = await api.post<{ id: string }>("/api/seller/products", {
        title: form.title,
        brand: form.brand,
        department: form.department,
        description: form.description,
        priceCents: Math.round(Number(form.price) * 100),
        listPriceCents: form.listPrice ? Math.round(Number(form.listPrice) * 100) : undefined,
        stock: Number(form.stock),
        primeEligible: form.primeEligible,
        subscribeEligible: form.subscribeEligible,
        subscribeDiscountPct: form.subscribeEligible ? Number(form.subscribeDiscountPct) : 0,
        sizes: form.sizes ? form.sizes.split(",").map((s) => s.trim()).filter(Boolean) : undefined,
        colors: form.colors ? form.colors.split(",").map((s) => s.trim()).filter(Boolean) : undefined,
      });
      toast.push("Product listed (simulated marketplace)!");
      router.push(`/seller/products/${created.id}`);
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Could not list product. Seller account required.", "error");
    } finally { setBusy(false); }
  }

  const field = (id: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label className="block text-[13px] font-bold" htmlFor={id}>{label}</label>
      <input id={id} {...props} className="input-amz mt-1" />
    </div>
  );

  return (
    <div className="mx-auto max-w-[640px]">
      <h1 className="mb-3 text-[22px] font-bold">List a product</h1>
      <form onSubmit={submit} className="card-amz space-y-3" aria-label="List product">
        {field("np-title", "Product title", { required: true, minLength: 5, maxLength: 200, value: form.title, onChange: (e) => setForm((f) => ({ ...f, title: e.target.value })) })}
        <div className="grid grid-cols-2 gap-3">
          {field("np-brand", "Brand", { required: true, value: form.brand, onChange: (e) => setForm((f) => ({ ...f, brand: e.target.value })) })}
          <div>
            <label className="block text-[13px] font-bold" htmlFor="np-dept">Department</label>
            <select id="np-dept" value={form.department} onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))} className="input-amz mt-1">
              {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-[13px] font-bold" htmlFor="np-desc">Description</label>
          <textarea id="np-desc" required minLength={10} rows={4} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="input-amz mt-1" />
        </div>
        <div className="grid grid-cols-3 gap-3">
          {field("np-price", "Price ($)", { required: true, type: "number", step: "0.01", min: "0.01", value: form.price, onChange: (e) => setForm((f) => ({ ...f, price: e.target.value })) })}
          {field("np-list", "List price ($, optional)", { type: "number", step: "0.01", min: "0.01", value: form.listPrice, onChange: (e) => setForm((f) => ({ ...f, listPrice: e.target.value })) })}
          {field("np-stock", "Stock", { required: true, type: "number", min: 0, value: form.stock, onChange: (e) => setForm((f) => ({ ...f, stock: e.target.value })) })}
        </div>
        {field("np-sizes", "Sizes (comma-separated, optional)", { value: form.sizes, onChange: (e) => setForm((f) => ({ ...f, sizes: e.target.value })), placeholder: "S, M, L" })}
        {field("np-colors", "Colors (comma-separated, optional)", { value: form.colors, onChange: (e) => setForm((f) => ({ ...f, colors: e.target.value })), placeholder: "Black, White" })}
        <label className="flex cursor-pointer items-center gap-2 text-[13px]">
          <input type="checkbox" checked={form.primeEligible} onChange={(e) => setForm((f) => ({ ...f, primeEligible: e.target.checked }))} className="h-4 w-4 accent-[#007185]" /> Prime-simulated eligible (fast fictional delivery)
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-[13px]">
          <input type="checkbox" checked={form.subscribeEligible} onChange={(e) => setForm((f) => ({ ...f, subscribeEligible: e.target.checked }))} className="h-4 w-4 accent-[#007185]" /> Subscribe &amp; Save eligible (simulated)
        </label>
        {form.subscribeEligible ? (
          <div>
            <label className="block text-[13px] font-bold" htmlFor="np-subpct">Subscribe discount %</label>
            <input id="np-subpct" type="number" min={0} max={30} value={form.subscribeDiscountPct} onChange={(e) => setForm((f) => ({ ...f, subscribeDiscountPct: Number(e.target.value) }))} className="input-amz mt-1" />
          </div>
        ) : null}
        <button type="submit" disabled={busy} className="btn-yellow w-full px-4 py-2 disabled:opacity-50">{busy ? "Listing…" : "List product"}</button>
        <p className="text-center text-[12px]"><Link href="/seller">Back to Seller Center</Link></p>
      </form>
    </div>
  );
}
