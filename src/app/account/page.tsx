"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, type User } from "@/components/api";
import { BoxIcon } from "@/components/icons";

const CARDS = [
  { href: "/orders", title: "Your Orders", body: "Track, cancel, or return demo orders." },
  { href: "/account/addresses", title: "Your Addresses", body: "Add and edit shipping addresses." },
  { href: "/account/payments", title: "Payment methods", body: "Simulated test cards only." },
  { href: "/account/subscriptions", title: "Your Subscriptions", body: "Subscribe & Save plans — pause, skip, or cancel (simulated)." },
  { href: "/account/alerts", title: "Price & stock alerts", body: "Price-drop and back-in-stock notifications (simulated)." },
  { href: "/wishlist", title: "Your Wishlist", body: "Saved items and move-to-cart." },
  { href: "/cart", title: "Your Cart", body: "Review items and savings." },
  { href: "/account/profile", title: "Profile & security", body: "Name and password settings." },
  { href: "/seller", title: "Seller Center", body: "List products and view seller orders." },
];

export default function AccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const me = await api.get<{ user: User | null }>("/api/auth/me");
      if (!me.user) router.push("/account/login?next=/account");
      else setUser(me.user);
    } catch {
      router.push("/account/login?next=/account");
    } finally { setLoading(false); }
  }, [router]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  if (loading || !user) return <div className="card-amz animate-pulse h-48" aria-label="Loading account" />;

  return (
    <div>
      <h1 className="mb-1 text-[22px] font-bold">Your Account</h1>
      <p className="mb-4 text-[13px] text-muted">
        Signed in as <strong className="text-text">{user.name}</strong> ({user.email}) · {user.accountType === "seller" ? `Seller — ${user.storeName}` : "Shopper"}
      </p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CARDS.map((c) => (
          <Link key={c.href} href={c.href} className="card-amz flex gap-3 hover:shadow-md">
            <BoxIcon size={28} className="mt-0.5 shrink-0 text-[#007185]" />
            <span>
              <span className="block text-[16px] font-medium">{c.title}</span>
              <span className="block text-[13px] text-muted">{c.body}</span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
