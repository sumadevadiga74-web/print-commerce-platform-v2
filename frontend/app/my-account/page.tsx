"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { notifyAuthUpdated } from "../../lib/cartStorage";
import { cleanDisplayText } from "../../lib/displayText";

type Customer = {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
};

export default function MyAccountPage() {
  const router = useRouter();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("authToken");
    const savedUser = localStorage.getItem("user");

    if (!token || !savedUser) {
      router.replace("/login?redirect=/my-account");
      return;
    }

    try {
      const user = JSON.parse(savedUser);

      if (user.role !== "customer") {
        router.replace("/admin");
        return;
      }

    // eslint-disable-next-line react-hooks/set-state-in-effect
      setCustomer(user);
    } catch {
      localStorage.removeItem("authToken");
      localStorage.removeItem("user");
      notifyAuthUpdated();
      router.replace("/login");
    } finally {
      setLoading(false);
    }
  }, [router]);

  function handleLogout() {
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
    notifyAuthUpdated();
    router.replace("/login");
  }

  if (loading || !customer) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-gray-600">Loading your account...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-12">
      <div className="mx-auto max-w-4xl">
        <Link href="/" className="font-semibold text-blue-700">
          ← Continue Shopping
        </Link>

        <div className="mt-6 rounded-xl bg-white p-8 shadow-sm">
          <h1 className="text-3xl font-bold text-gray-900">My Account</h1>
          <p className="mt-2 text-gray-600">
            Manage your account and shopping activities.
          </p>

          <div className="mt-8 flex items-center gap-4 border-b pb-7">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-2xl font-bold text-blue-700">
              {(customer.name || "C").charAt(0).toUpperCase()}
            </div>

            <div>
              <h2 className="text-xl font-bold text-gray-900">
                {customer.name || "Customer"}
              </h2>
              <p className="text-gray-600">{cleanDisplayText(customer.email)}</p>
              <p className="mt-1 text-sm capitalize text-green-700">
                {customer.role} account
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            <Link
              href="/my-orders"
              className="rounded-xl border border-gray-200 p-6 transition hover:border-blue-500 hover:bg-blue-50"
            >
              <div className="text-3xl">📦</div>
              <h3 className="mt-3 text-lg font-bold">My Orders</h3>
              <p className="mt-2 text-sm text-gray-600">
                View your purchases and track order progress.
              </p>
              <p className="mt-4 font-semibold text-blue-700">
                View Orders →
              </p>
            </Link>

            <Link
              href="/"
              className="rounded-xl border border-gray-200 p-6 transition hover:border-blue-500 hover:bg-blue-50"
            >
              <div className="text-3xl">🛍️</div>
              <h3 className="mt-3 text-lg font-bold">Continue Shopping</h3>
              <p className="mt-2 text-sm text-gray-600">
                Explore products and discover customised printing.
              </p>
              <p className="mt-4 font-semibold text-blue-700">
                Explore Products →
              </p>
            </Link>

            <Link
              href="/design-editor"
              className="rounded-xl border border-gray-200 p-6 transition hover:border-blue-500 hover:bg-blue-50"
            >
              <div className="text-3xl">🎨</div>
              <h3 className="mt-3 text-lg font-bold">Create a Design</h3>
              <p className="mt-2 text-sm text-gray-600">
                Open the design editor and create custom artwork.
              </p>
              <p className="mt-4 font-semibold text-blue-700">
                Start Designing →
              </p>
            </Link>
          </div>

          <div className="mt-8 border-t pt-6">
            <button
              onClick={handleLogout}
              className="rounded-lg border border-red-300 px-6 py-3 font-semibold text-red-600 hover:bg-red-50"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
