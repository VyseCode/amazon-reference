"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, type PaymentMethod } from "@/components/api";
import { useToast } from "@/components/ui/primitives";

const TEST_CARDS = [
  { label: "Visa •••• 4242 (approves)", number: "4242424242424242" },
  { label: "Mastercard •••• 5555 (approves)", number: "5555555555555555" },
  { label: "Visa •••• 0002 (declines at checkout)", number: "4000000000000002" },
];

export default function PaymentsPage() {
  const toast = useToast();
  const [payments, setPayments] = useState<PaymentMethod[]>([]);
  const [form, setForm] = useState({ cardholderName: "", cardNumber: "4242424242424242", expiryMonth: 12, expiryYear: 2030, isDefault: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setPayments(await api.get<PaymentMethod[]>("/api/payments"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load payment methods.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post("/api/payments", { ...form, cardNumber: form.cardNumber.replace(/\s/g, "") });
      toast.push("Test card added (simulated — only last 4 stored)");
      setForm({ cardholderName: "", cardNumber: "4242424242424242", expiryMonth: 12, expiryYear: 2030, isDefault: false });
      await load();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Could not add card.", "error");
    }
  }

  async function remove(id: string) {
    try {
      await api.delete(`/api/payments/${id}`);
      toast.push("Payment method removed");
      await load();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Could not remove.", "error");
    }
  }

  if (loading) return <div className="card-amz animate-pulse h-48" aria-label="Loading payment methods" />;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_380px]">
      <section className="card-amz" aria-label="Your payment methods">
        <h1 className="mb-1 text-[20px] font-bold">Payment methods</h1>
        <p className="mb-3 text-[12px] text-muted">
          <span className="rounded bg-[#cc0c39] px-1.5 py-0.5 font-bold text-white">SIMULATED</span> Test cards only — full numbers are never stored, only brand + last 4.
        </p>
        {error ? (
          <div className="py-6 text-center">
            <p className="text-muted">{error}</p>
            <Link href="/account/login" className="btn-yellow mt-3 inline-block px-5 py-2">Sign in</Link>
          </div>
        ) : payments.length === 0 ? (
          <p className="py-6 text-center text-muted">No payment methods yet. Add a test card using the form.</p>
        ) : (
          <ul className="space-y-2">
            {payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 rounded border border-border p-3 text-[13px]">
                <span className="flex h-9 w-12 items-center justify-center rounded bg-[#232f3e] text-[10px] font-bold text-white">{p.brand.toUpperCase()}</span>
                <span className="flex-1"><strong>{p.brand}</strong> ending in {p.last4} · {p.cardholderName} · Exp {String(p.expiryMonth).padStart(2, "0")}/{p.expiryYear} {p.isDefault ? <span className="rounded bg-[#f0f2f2] px-1 text-[11px]">Default</span> : null}</span>
                <button type="button" className="text-link hover:underline" onClick={() => void remove(p.id)}>Remove</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <form onSubmit={submit} className="card-amz" aria-label="Add payment method">
        <h2 className="mb-2 font-bold">Add a test card</h2>
        <label className="block text-[13px] font-bold" htmlFor="pay-name">Name on card</label>
        <input id="pay-name" required value={form.cardholderName} onChange={(e) => setForm((f) => ({ ...f, cardholderName: e.target.value }))} className="input-amz mt-1" />
        <label className="mt-2 block text-[13px] font-bold" htmlFor="pay-number">Card number (test only)</label>
        <input id="pay-number" required inputMode="numeric" value={form.cardNumber} onChange={(e) => setForm((f) => ({ ...f, cardNumber: e.target.value }))} className="input-amz mt-1" />
        <div className="mt-1 flex flex-wrap gap-1.5">
          {TEST_CARDS.map((c) => (
            <button key={c.number} type="button" className="btn-white px-2.5 py-1 text-[11px]" onClick={() => setForm((f) => ({ ...f, cardNumber: c.number }))}>{c.label}</button>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[13px] font-bold" htmlFor="pay-month">Expiry month</label>
            <input id="pay-month" type="number" min={1} max={12} required value={form.expiryMonth} onChange={(e) => setForm((f) => ({ ...f, expiryMonth: Number(e.target.value) }))} className="input-amz mt-1" />
          </div>
          <div>
            <label className="block text-[13px] font-bold" htmlFor="pay-year">Expiry year</label>
            <input id="pay-year" type="number" min={2026} max={2040} required value={form.expiryYear} onChange={(e) => setForm((f) => ({ ...f, expiryYear: Number(e.target.value) }))} className="input-amz mt-1" />
          </div>
        </div>
        <label className="mt-3 flex cursor-pointer items-center gap-2 text-[13px]">
          <input type="checkbox" checked={form.isDefault} onChange={(e) => setForm((f) => ({ ...f, isDefault: e.target.checked }))} className="h-4 w-4 accent-[#007185]" /> Make this my default payment method
        </label>
        <button type="submit" className="btn-yellow mt-3 w-full px-4 py-2 text-[13px]">Add card (simulated)</button>
        <p className="mt-2 text-[11px] text-muted">Non-test card numbers are rejected. The 0002 test card declines at checkout to demo failure handling.</p>
      </form>
    </div>
  );
}
