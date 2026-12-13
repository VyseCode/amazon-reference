"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/components/api";
import { SmileLogo } from "@/components/icons";
import { useToast } from "@/components/ui/primitives";

export default function RegisterPage() {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accountType, setAccountType] = useState<"shopper" | "seller">("shopper");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.post("/api/auth/register", { name, email, password, accountType });
      toast.push("Account created — welcome to Amazora.demo!");
      router.push(accountType === "seller" ? "/seller" : "/account");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally { setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-[420px] py-6">
      <div className="mb-4 flex items-center justify-center gap-1">
        <SmileLogo size={34} />
        <span className="text-2xl font-bold">amazora<span className="text-[12px] font-normal text-muted">.demo</span></span>
      </div>
      <form onSubmit={submit} className="card-amz border border-border" aria-label="Create account">
        <h1 className="text-[24px] font-medium">Create account</h1>
        {error ? <p className="mt-2 rounded border border-[#cc0c39] bg-[#fdf0f0] px-3 py-2 text-[13px] text-price-red" role="alert">{error}</p> : null}
        <label className="mt-3 block text-[13px] font-bold" htmlFor="reg-name">Your name</label>
        <input id="reg-name" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} className="input-amz mt-1" autoComplete="name" />
        <label className="mt-3 block text-[13px] font-bold" htmlFor="reg-email">Email</label>
        <input id="reg-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input-amz mt-1" autoComplete="email" />
        <label className="mt-3 block text-[13px] font-bold" htmlFor="reg-password">Password</label>
        <input id="reg-password" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="input-amz mt-1" autoComplete="new-password" />
        <p className="mt-1 text-[11px] text-muted">At least 8 characters with a letter and a number.</p>
        <fieldset className="mt-3">
          <legend className="text-[13px] font-bold">Account type</legend>
          <label className="mt-1 flex cursor-pointer items-center gap-2 text-[13px]">
            <input type="radio" name="acct" checked={accountType === "shopper"} onChange={() => setAccountType("shopper")} className="accent-[#007185]" /> Shopper — buy fictional goods
          </label>
          <label className="mt-1 flex cursor-pointer items-center gap-2 text-[13px]">
            <input type="radio" name="acct" checked={accountType === "seller"} onChange={() => setAccountType("seller")} className="accent-[#007185]" /> Seller — list products in Seller Center
          </label>
        </fieldset>
        <button type="submit" disabled={busy} className="btn-yellow mt-4 w-full px-4 py-2 text-[14px] disabled:opacity-50">{busy ? "Creating…" : "Create your Amazora account"}</button>
        <p className="mt-3 text-[12px]">Already have an account? <Link href="/account/login">Sign in</Link></p>
      </form>
    </div>
  );
}
