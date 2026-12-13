"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, type User } from "@/components/api";
import { useToast } from "@/components/ui/primitives";

export default function ProfilePage() {
  const router = useRouter();
  const toast = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [name, setName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const me = await api.get<{ user: User | null }>("/api/auth/me");
      if (!me.user) router.push("/account/login?next=/account/profile");
      else { setUser(me.user); setName(me.user.name); }
    } catch {
      router.push("/account/login?next=/account/profile");
    } finally { setLoading(false); }
  }, [router]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await api.patch<{ user: User }>("/api/auth/me", { name });
      setUser(res.user);
      toast.push("Profile updated");
      router.refresh();
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Could not update.", "error");
    }
  }

  async function changePw(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post("/api/auth/me", { currentPassword, newPassword });
      toast.push("Password changed");
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "Could not change password.", "error");
    }
  }

  if (loading || !user) return <div className="card-amz animate-pulse h-48" aria-label="Loading profile" />;

  return (
    <div className="mx-auto max-w-[560px] space-y-4">
      <h1 className="text-[22px] font-bold">Profile &amp; security</h1>
      <form onSubmit={saveName} className="card-amz" aria-label="Edit profile">
        <h2 className="mb-2 font-bold">Your profile</h2>
        <p className="text-[13px] text-muted">Email: {user.email} · Account type: {user.accountType}{user.storeName ? ` · Store: ${user.storeName}` : ""}</p>
        <label className="mt-3 block text-[13px] font-bold" htmlFor="profile-name">Display name</label>
        <input id="profile-name" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} className="input-amz mt-1" />
        <button type="submit" className="btn-yellow mt-3 px-5 py-1.5 text-[13px]">Save changes</button>
      </form>
      <form onSubmit={changePw} className="card-amz" aria-label="Change password">
        <h2 className="mb-2 font-bold">Change password</h2>
        <label className="block text-[13px] font-bold" htmlFor="pw-current">Current password</label>
        <input id="pw-current" type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="input-amz mt-1" autoComplete="current-password" />
        <label className="mt-2 block text-[13px] font-bold" htmlFor="pw-new">New password</label>
        <input id="pw-new" type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="input-amz mt-1" autoComplete="new-password" />
        <p className="mt-1 text-[11px] text-muted">At least 8 characters with a letter and a number.</p>
        <button type="submit" className="btn-yellow mt-3 px-5 py-1.5 text-[13px]">Change password</button>
      </form>
      <p className="text-[13px]"><Link href="/account">← Back to Your Account</Link></p>
    </div>
  );
}
