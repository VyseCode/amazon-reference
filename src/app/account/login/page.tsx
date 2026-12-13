"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/components/api";
import { SmileLogo } from "@/components/icons";
import { useToast } from "@/components/ui/primitives";

function LoginInner() {
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const [email, setEmail] = useState("shopper@amazora.demo");
  const [password, setPassword] = useState("Demo1234!");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.post("/api/auth/login", { email, password });
      toast.push("Welcome back!");
      router.push(params.get("next") ?? "/account");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
    } finally { setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-[420px] py-6">
      <div className="mb-4 flex items-center justify-center gap-1">
        <SmileLogo size={34} />
        <span className="text-2xl font-bold">amazora<span className="text-[12px] font-normal text-muted">.demo</span></span>
      </div>
      <form onSubmit={submit} className="card-amz border border-border" aria-label="Sign in">
        <h1 className="text-[24px] font-medium">Sign in</h1>
        {error ? <p className="mt-2 rounded border border-[#cc0c39] bg-[#fdf0f0] px-3 py-2 text-[13px] text-price-red" role="alert">{error}</p> : null}
        <label className="mt-3 block text-[13px] font-bold" htmlFor="login-email">Email</label>
        <input id="login-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input-amz mt-1" autoComplete="email" />
        <label className="mt-3 block text-[13px] font-bold" htmlFor="login-password">Password</label>
        <input id="login-password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input-amz mt-1" autoComplete="current-password" />
        <button type="submit" disabled={busy} className="btn-yellow mt-4 w-full px-4 py-2 text-[14px] disabled:opacity-50">{busy ? "Signing in…" : "Sign in"}</button>
        <p className="mt-3 text-[12px] text-muted">
          Demo accounts (password <strong>Demo1234!</strong>): shopper@amazora.demo · seller@amazora.demo
        </p>
        <p className="mt-2 text-[12px]">
          New to Amazora? <Link href="/account/register">Create your account</Link>
        </p>
      </form>
    </div>
  );
}

export default function LoginPage() {
  return <Suspense fallback={<div className="card-amz mx-auto max-w-[420px] animate-pulse h-64" />}><LoginInner /></Suspense>;
}
