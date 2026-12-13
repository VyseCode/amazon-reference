"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, type Address } from "@/components/api";
import { useToast } from "@/components/ui/primitives";

const EMPTY = { label: "Home", fullName: "", street: "", city: "", state: "", zip: "", country: "United States", isDefault: false };

export default function AddressesPage() {
  const toast = useToast();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [form, setForm] = useState({ ...EMPTY });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setAddresses(await api.get<Address[]>("/api/addresses"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load addresses.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editingId) {
        await api.patch(`/api/addresses/${editingId}`, form);
        toast.push("Address updated");
      } else {
        await api.post("/api/addresses", form);
        toast.push("Address added");
      }
      setForm({ ...EMPTY });
      setEditingId(null);
      await load();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Could not save address.", "error");
    }
  }

  async function remove(id: string) {
    try {
      await api.delete(`/api/addresses/${id}`);
      toast.push("Address removed");
      await load();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Could not remove.", "error");
    }
  }

  async function makeDefault(a: Address) {
    try {
      await api.patch(`/api/addresses/${a.id}`, { isDefault: true });
      toast.push("Default address updated");
      await load();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Update failed.", "error");
    }
  }

  if (loading) return <div className="card-amz animate-pulse h-48" aria-label="Loading addresses" />;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_380px]">
      <section className="card-amz" aria-label="Your addresses">
        <h1 className="mb-3 text-[20px] font-bold">Your Addresses</h1>
        {error ? (
          <div className="py-6 text-center">
            <p className="text-muted">{error}</p>
            <Link href="/account/login" className="btn-yellow mt-3 inline-block px-5 py-2">Sign in</Link>
          </div>
        ) : addresses.length === 0 ? (
          <p className="py-6 text-center text-muted">No addresses yet. Add your first shipping address using the form.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {addresses.map((a) => (
              <li key={a.id} className="rounded border border-border p-4 text-[13px]">
                <p className="font-bold">{a.label} {a.isDefault ? <span className="rounded bg-[#f0f2f2] px-1 text-[11px]">Default</span> : null}</p>
                <p className="mt-1">{a.fullName}<br />{a.street}<br />{a.city}, {a.state} {a.zip}<br />{a.country}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" className="text-link hover:underline" onClick={() => { setEditingId(a.id); setForm({ label: a.label, fullName: a.fullName, street: a.street, city: a.city, state: a.state, zip: a.zip, country: a.country, isDefault: a.isDefault }); }}>Edit</button>
                  <button type="button" className="text-link hover:underline" onClick={() => void remove(a.id)}>Remove</button>
                  {!a.isDefault ? <button type="button" className="text-link hover:underline" onClick={() => void makeDefault(a)}>Set as default</button> : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <form onSubmit={submit} className="card-amz" aria-label={editingId ? "Edit address" : "Add address"}>
        <h2 className="mb-2 font-bold">{editingId ? "Edit address" : "Add a new address"}</h2>
        <label className="block text-[13px] font-bold" htmlFor="addr-label">Label</label>
        <input id="addr-label" value={form.label} onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))} className="input-amz mt-1" placeholder="Home, Office…" />
        <label className="mt-2 block text-[13px] font-bold" htmlFor="addr-name">Full name</label>
        <input id="addr-name" required value={form.fullName} onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))} className="input-amz mt-1" />
        <label className="mt-2 block text-[13px] font-bold" htmlFor="addr-street">Street address</label>
        <input id="addr-street" required value={form.street} onChange={(e) => setForm((f) => ({ ...f, street: e.target.value }))} className="input-amz mt-1" />
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[13px] font-bold" htmlFor="addr-city">City</label>
            <input id="addr-city" required value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} className="input-amz mt-1" />
          </div>
          <div>
            <label className="block text-[13px] font-bold" htmlFor="addr-state">State</label>
            <input id="addr-state" required value={form.state} onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))} className="input-amz mt-1" />
          </div>
        </div>
        <label className="mt-2 block text-[13px] font-bold" htmlFor="addr-zip">ZIP code</label>
        <input id="addr-zip" required pattern="\d{5}(-\d{4})?" value={form.zip} onChange={(e) => setForm((f) => ({ ...f, zip: e.target.value }))} className="input-amz mt-1" placeholder="10001" />
        <label className="mt-3 flex cursor-pointer items-center gap-2 text-[13px]">
          <input type="checkbox" checked={form.isDefault} onChange={(e) => setForm((f) => ({ ...f, isDefault: e.target.checked }))} className="h-4 w-4 accent-[#007185]" /> Make this my default address
        </label>
        <button type="submit" className="btn-yellow mt-3 w-full px-4 py-2 text-[13px]">{editingId ? "Save changes" : "Add address"}</button>
        {editingId ? (
          <button type="button" className="mt-2 w-full text-[13px] text-link hover:underline" onClick={() => { setEditingId(null); setForm({ ...EMPTY }); }}>Cancel edit</button>
        ) : null}
      </form>
    </div>
  );
}
