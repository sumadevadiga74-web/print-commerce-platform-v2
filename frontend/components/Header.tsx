
"use client";

import {
  getCartStorageKey,
  notifyAuthUpdated,
} from "../lib/cartStorage";
import { cleanDisplayText } from "../lib/displayText";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4200/graphql";

type BrandSettings = {
  brandName: string;
  logoUrl: string;
  primaryColor: string;
};

type AuthUser = {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
};

export default function Header() {
  const router = useRouter();
  const [brand, setBrand] = useState<BrandSettings>({
    brandName: "Print Commerce",
    logoUrl: "",
    primaryColor: "#2563EB",
  });

  const [search, setSearch] = useState("");
  const [cartCount, setCartCount] = useState(0);
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    async function loadBrand() {
      try {
        const response = await fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: `
              query {
                brandSettings {
                  brandName
                  logoUrl
                  primaryColor
                }
              }
            `,
          }),
        });

        const result = await response.json();

        if (result.data?.brandSettings) {
          setBrand((previous) => ({
            ...previous,
            ...result.data.brandSettings,
          }));
        }
      } catch (error) {
        console.error("Unable to load brand settings:", error);
      }
    }

    function loadUser() {
      try {
        const savedUser = localStorage.getItem("user");
        setUser(savedUser ? JSON.parse(savedUser) : null);
      } catch {
        setUser(null);
      }
    }

    function loadCart() {
      try {
        const savedCart = localStorage.getItem(getCartStorageKey());
        const items = savedCart ? JSON.parse(savedCart) : [];
        setCartCount(
          Array.isArray(items)
            ? items.reduce(
                (total: number, item: { quantity?: number }) =>
                  total + (item.quantity || 1),
                0
              )
            : 0
        );
      } catch {
        setCartCount(0);
      }
    }

    function handleStorageChange() {
      loadUser();
      loadCart();
    }

    loadBrand();
    loadUser();
    loadCart();

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("auth:updated", handleStorageChange);
    window.addEventListener("cart:updated", loadCart);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("auth:updated", handleStorageChange);
      window.removeEventListener("cart:updated", loadCart);
    };
  }, []);

  function handleLogout() {
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
    setUser(null);
    notifyAuthUpdated();
    router.push("/");
  }

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const value = search.trim();
    if (!value) return;

    router.push( `/?search=${encodeURIComponent(value)}#products`);
  }

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm">
      <div className="border-b border-gray-100">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-3 sm:flex-nowrap sm:gap-4 sm:px-4 sm:py-4 md:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2">
            {brand.logoUrl ? (
              <img
                src={brand.logoUrl}
                alt={cleanDisplayText(brand.brandName)}
                className="h-10 max-w-36 object-contain"
              />
            ) : (
              <span
                className="text-xl font-bold md:text-2xl"
                style={{ color: brand.primaryColor }}
              >
                {cleanDisplayText(brand.brandName)}
              </span>
            )}
          </Link>

          <form
            onSubmit={handleSearch}
            className="hidden max-w-xl flex-1 md:flex"
          >
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search business cards, T-shirts, banners..."
              className="w-full rounded-l-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              className="rounded-r-lg px-6 font-semibold text-white"
              style={{ backgroundColor: brand.primaryColor }}
            >
              Search
            </button>
          </form>

          <div className="flex shrink-0 items-center gap-4 text-sm font-medium text-gray-700">
            <div className="flex items-center gap-3">
              {user ? (
                <>
                  <span className="max-w-32 truncate">
                    {cleanDisplayText(user.name || user.email || "My Account")}
                  </span>

                  {user.role === "admin" ? (
                    <Link href="/admin" className="hover:text-blue-600">
                      Dashboard
                    </Link>
                  ) : (
                    <Link href="/my-account" className="hover:text-blue-600">
                      My Account
                    </Link>
                  )}

                  <button
                    onClick={handleLogout}
                    className="hover:text-red-600"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link href="/login" className="hover:text-blue-600">
                    Login
                  </Link>

                  <Link href="/admin/login" className="hover:text-blue-600">
                    Admin
                  </Link>
                </>
              )}
            </div>

            <Link href="/cart" className="relative hover:text-blue-600">
              <span className="text-xl">🛒</span>
              <span>Cart</span>
              {cartCount > 0 && (
                <span className="ml-1 rounded-full bg-red-600 px-2 py-0.5 text-xs text-white">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        <form
          onSubmit={handleSearch}
          className="flex gap-2 px-4 pb-3 md:hidden"
        >
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search print products..."
            className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-lg px-4 text-sm font-semibold text-white"
            style={{ backgroundColor: brand.primaryColor }}
          >
            Search
          </button>
        </form>
      </div>

      <nav className="mx-auto flex max-w-7xl items-center gap-7 overflow-x-auto whitespace-nowrap px-4 py-3 text-sm font-medium text-gray-700 md:px-6">
        <Link href="/" className="hover:text-blue-600">
          Home
        </Link>
        <Link href="/#categories" className="hover:text-blue-600">
          All Products
        </Link>
        <Link href="/#products" className="hover:text-blue-600">
          Popular Products
        </Link>
        <Link href="/#about" className="hover:text-blue-600">
          About Us
        </Link>
      </nav>
    </header>
  );
}
