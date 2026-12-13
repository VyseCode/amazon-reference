"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, type User } from "@/components/api";
import { CartIcon, ChevronDownIcon, MenuIcon, PinIcon, SearchIcon, SmileLogo } from "@/components/icons";
import { useToast } from "@/components/ui/primitives";

const DEPARTMENTS = [
  "Electronics",
  "Home & Kitchen",
  "Books",
  "Clothing & Accessories",
  "Sports & Outdoors",
  "Beauty",
  "Toys & Games",
  "Grocery",
];

export function Header() {
  const router = useRouter();
  const toast = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [query, setQuery] = useState("");
  const [dept, setDept] = useState("All");
  const [zip, setZip] = useState("");

  const refresh = useCallback(async () => {
    try {
      const me = await api.get<{ user: User | null }>("/api/auth/me");
      setUser(me.user);
      if (me.user) {
        try {
          const cart = await api.get<{ itemCount: number }>("/api/cart");
          setCartCount(cart.itemCount);
        } catch {
          setCartCount(0);
        }
      } else {
        setCartCount(0);
      }
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void refresh(), 0);
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("focus", onFocus);
    };
  }, [refresh]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem("amazora-zip");
        if (saved) setZip(saved);
      } catch {
        /* ignore */
      }
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  async function logout() {
    await api.post("/api/auth/logout").catch(() => undefined);
    setUser(null);
    setCartCount(0);
    toast.push("Signed out. See you soon!");
    router.push("/");
    router.refresh();
  }

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (dept !== "All") params.set("department", dept);
    router.push(`/s?${params.toString()}`);
  }

  return (
    <header className="sticky top-0 z-50">
      <div className="bg-navy text-white">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-1 px-2 py-1.5 sm:gap-2 sm:px-3">
          <Link href="/" className="nav-hover flex items-center gap-1 px-2 py-1.5" aria-label="Amazora home">
            <SmileLogo size={30} />
            <span className="text-[19px] font-bold leading-none tracking-tight">
              amazora<span className="text-[11px] font-normal text-white/80">.demo</span>
            </span>
          </Link>

          <button
            type="button"
            className="nav-hover hidden items-center gap-1 px-2 py-1.5 text-left md:flex"
            onClick={() => {
              const next = window.prompt("Enter ZIP code for delivery estimates (fictional zones):", zip || "10001");
              if (next && /^\d{5}/.test(next)) {
                setZip(next.slice(0, 5));
                try {
                  window.localStorage.setItem("amazora-zip", next.slice(0, 5));
                } catch {
                  /* ignore */
                }
                toast.push(`Delivering to ${next.slice(0, 5)} (simulated zones).`);
              }
            }}
            aria-label="Choose delivery location"
          >
            <PinIcon size={18} />
            <span className="leading-tight">
              <span className="block text-[11px] text-white/70">Deliver to</span>
              <span className="block text-[13px] font-bold">{zip || "Set ZIP"}</span>
            </span>
          </button>

          <form onSubmit={submitSearch} className="order-3 flex w-full min-w-0 flex-1 items-stretch md:order-none md:w-auto" role="search">
            <label className="sr-only" htmlFor="search-dept">Department</label>
            <select
              id="search-dept"
              value={dept}
              onChange={(e) => setDept(e.target.value)}
              className="hidden rounded-l border-r border-[#cdcdcd] bg-[#f3f3f3] px-2 text-[12px] text-[#333] sm:block"
            >
              <option>All</option>
              {DEPARTMENTS.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
            <label className="sr-only" htmlFor="search-input">Search Amazora</label>
            <input
              id="search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Amazora (fictional catalog)"
              className="h-[42px] min-w-0 flex-1 rounded-l px-3 text-[15px] text-black outline-none focus:ring-[3px] focus:ring-[#ff9900] sm:rounded-none"
            />
            <button
              type="submit"
              aria-label="Search"
              className="flex h-[42px] w-[46px] items-center justify-center rounded-r bg-search text-[#333] transition-colors hover:bg-search-hover"
            >
              <SearchIcon size={22} />
            </button>
          </form>

          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            {user ? (
              <>
                <Link href="/account" className="nav-hover hidden px-2 py-1.5 leading-tight sm:block">
                  <span className="block text-[11px] text-white/80">Hello, {user.name.split(" ")[0]}</span>
                  <span className="flex items-center gap-0.5 text-[13px] font-bold">
                    Account <ChevronDownIcon size={12} />
                  </span>
                </Link>
                <button type="button" onClick={() => void logout()} className="nav-hover hidden px-2 py-1.5 text-[13px] font-bold md:block">
                  Sign out
                </button>
              </>
            ) : (
              <Link href="/account/login" className="nav-hover px-2 py-1.5 leading-tight">
                <span className="block text-[11px] text-white/80">Hello, sign in</span>
                <span className="flex items-center gap-0.5 text-[13px] font-bold">
                  Account <ChevronDownIcon size={12} />
                </span>
              </Link>
            )}
            <Link href="/orders" className="nav-hover hidden px-2 py-1.5 leading-tight lg:block">
              <span className="block text-[11px] text-white/80">Returns</span>
              <span className="block text-[13px] font-bold">&amp; Orders</span>
            </Link>
            <Link href="/cart" className="nav-hover relative flex items-end gap-1 px-2 py-1.5" aria-label={`Cart, ${cartCount} items`}>
              <span className="relative">
                <CartIcon size={30} />
                <span className="absolute -top-1 left-1/2 -translate-x-1/2 text-[15px] font-bold text-[#f08804]">
                  {cartCount}
                </span>
              </span>
              <span className="hidden text-[13px] font-bold sm:block">Cart</span>
            </Link>
          </div>
        </div>
      </div>

      <nav className="bg-navy2 text-white" aria-label="Departments">
        <div className="no-scrollbar mx-auto flex max-w-[1500px] items-center gap-1 overflow-x-auto px-2 py-1 sm:px-3">
          <Link href="/s" className="nav-hover flex shrink-0 items-center gap-1 px-2 py-1 text-[13px] font-bold">
            <MenuIcon size={16} /> All
          </Link>
          {DEPARTMENTS.map((d) => (
            <Link
              key={d}
              href={`/s?department=${encodeURIComponent(d)}`}
              className="nav-hover shrink-0 whitespace-nowrap px-2 py-1 text-[13px]"
            >
              {d}
            </Link>
          ))}
          <Link href="/deals" className="nav-hover shrink-0 whitespace-nowrap px-2 py-1 text-[13px] font-bold text-[#febd69]">
            Today&apos;s Deals
          </Link>
          <Link href="/seller" className="nav-hover shrink-0 whitespace-nowrap px-2 py-1 text-[13px]">
            Sell on Amazora
          </Link>
          <span className="ml-auto hidden shrink-0 pl-4 text-[12px] text-white/70 xl:block">
            Demo store — simulated payments, fictional data
          </span>
        </div>
      </nav>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-10">
      <button
        type="button"
        className="block w-full bg-navy3 py-3 text-center text-[13px] text-white hover:bg-[#485769]"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      >
        Back to top
      </button>
      <div className="bg-navy2 text-white">
        <div className="mx-auto grid max-w-[1000px] grid-cols-2 gap-8 px-4 py-10 text-[13px] md:grid-cols-4">
          <div>
            <p className="mb-2 font-bold">Get to Know Us</p>
            <ul className="space-y-1.5 text-white/80">
              <li><Link href="/account">Your Account</Link></li>
              <li><Link href="/orders">Your Orders</Link></li>
              <li><Link href="/wishlist">Your Wishlist</Link></li>
              <li><Link href="/seller">Sell on Amazora</Link></li>
            </ul>
          </div>
          <div>
            <p className="mb-2 font-bold">Shop With Us</p>
            <ul className="space-y-1.5 text-white/80">
              <li><Link href="/s">All Departments</Link></li>
              <li><Link href="/deals">Today&apos;s Deals</Link></li>
              <li><Link href="/cart">Your Cart</Link></li>
              <li><Link href="/s?prime=1">Prime-simulated eligible</Link></li>
            </ul>
          </div>
          <div>
            <p className="mb-2 font-bold">Make Money With Us</p>
            <ul className="space-y-1.5 text-white/80">
              <li><Link href="/seller">Sell products</Link></li>
              <li><Link href="/seller/products/new">List a product</Link></li>
              <li><Link href="/seller/orders">Seller orders</Link></li>
            </ul>
          </div>
          <div>
            <p className="mb-2 font-bold">Let Us Help You</p>
            <ul className="space-y-1.5 text-white/80">
              <li><Link href="/account/addresses">Your Addresses</Link></li>
              <li><Link href="/account/payments">Payment methods (simulated)</Link></li>
              <li><Link href="/orders">Track your order</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/15 py-5 text-center text-[12px] text-white/70">
          <p className="font-bold text-white">amazora.demo</p>
          <p className="mt-1">Independent reference implementation inspired by Amazon — not affiliated with or endorsed by Amazon. All data fictional; payments simulated.</p>
        </div>
      </div>
    </footer>
  );
}
