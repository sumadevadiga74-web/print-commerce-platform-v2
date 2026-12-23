"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { cleanDisplayText } from "../../lib/displayText";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4200/graphql";

type Order = {
  id: string;
  orderNumber: string;
  items: {
    productName: string;
    quantity: number;
    unitPrice: number;
    selectedOptionDetails?: {
      key: string;
      label: string;
      value: string;
    }[];
  }[];
  shippingAddress: {
    name: string;
    phone: string;
    addressLine: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  subtotal: number;
  shippingCost: number;
  totalAmount: number;
  paymentStatus: string;
  orderStatus: string;
  paymentMethod: string;
  createdAt: string | null;
};

const statuses = [
  "placed",
  "confirmed",
  "designing",
  "printing",
  "shipped",
  "delivered",
];

export default function MyOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadOrders() {
    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("authToken");

      if (!token) {
        window.location.href = "/login?redirect=/my-orders";
        return;
      }

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          query: `
            query MyOrders {
              myOrders {
                id
                orderNumber
                items {
                  productName
                  quantity
                  unitPrice
                  selectedOptionDetails {
                    key
                    label
                    value
                  }
                }
                shippingAddress {
                  name
                  phone
                  addressLine
                  city
                  state
                  postalCode
                  country
                }
                subtotal
                shippingCost
                totalAmount
                paymentStatus
                orderStatus
                paymentMethod
                createdAt
              }
            }
          `,
        }),
      });

      const result = await response.json();

      if (result.errors?.length) {
        throw new Error(result.errors[0].message);
      }

      setOrders(result.data?.myOrders || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load your orders."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadOrders();
  }, []);

  function formatDate(date: string | null) {
    if (!date) return "Date unavailable";
    return new Date(date).toLocaleString("en-IN");
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-5xl">
        <Link href="/" className="text-sm font-semibold text-blue-700">
          ← Continue Shopping
        </Link>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Orders</h1>
            <p className="mt-2 text-gray-600">
              View your orders and track their progress.
            </p>
          </div>

          <button
            onClick={loadOrders}
            disabled={loading}
            className="rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh Orders"}
          </button>
        </div>

        {loading && (
          <p className="mt-10 text-center text-gray-600">
            Loading your orders...
          </p>
        )}

        {error && (
          <div className="mt-8 rounded-lg bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && orders.length === 0 && (
          <div className="mt-10 rounded-xl bg-white p-10 text-center shadow-sm">
            <h2 className="text-xl font-bold">No orders yet</h2>
            <p className="mt-2 text-gray-600">
              Your orders will appear here after checkout.
            </p>
            <Link
              href="/"
              className="mt-5 inline-block rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white"
            >
              Explore Products
            </Link>
          </div>
        )}

        <div className="mt-8 space-y-6">
          {orders.map((order) => {
            const currentStep = statuses.indexOf(order.orderStatus);

            return (
              <article
                key={order.id}
                className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
              >
                <div className="flex flex-wrap justify-between gap-4 border-b pb-5">
                  <div>
                    <p className="text-sm text-gray-500">Order Number</p>
                    <h2 className="mt-1 text-lg font-bold">
                      #{order.orderNumber}
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                      {formatDate(order.createdAt)}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-sm text-gray-500">Order Status</p>
                    <span className="mt-2 inline-block rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold capitalize text-blue-800">
                      {order.orderStatus}
                    </span>
                    <p className="mt-2 text-sm text-gray-600">
                      Payment: {order.paymentStatus}
                    </p>
                  </div>
                </div>

                {order.orderStatus === "cancelled" ? (
                  <p className="mt-5 rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700">
                    This order has been cancelled.
                  </p>
                ) : (
                  <div className="mt-6">
                    <h3 className="mb-4 font-semibold">Order Tracking</h3>
                    <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                      {statuses.map((status, index) => {
                        const completed =
                          currentStep >= 0 && index <= currentStep;

                        return (
                          <div key={status} className="text-center">
                            <div
                              className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white ${
                                completed ? "bg-green-600" : "bg-gray-300"
                              }`}
                            >
                              {completed ? "✓" : index + 1}
                            </div>
                            <p
                              className={`mt-2 text-xs capitalize ${
                                completed
                                  ? "font-semibold text-green-700"
                                  : "text-gray-500"
                              }`}
                            >
                              {status}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="mt-6 border-t pt-5">
                  <h3 className="mb-3 font-semibold">Ordered Products</h3>

                  <div className="space-y-3">
                    {order.items.map((item, index) => (
                      <div
                        key={`${order.id}-${index}`}
                        className="flex justify-between gap-4 text-sm"
                      >
                        <div>
                          <p className="font-semibold">{cleanDisplayText(item.productName)}</p>
                          <p className="text-gray-500">
                            Quantity: {item.quantity} × ₹
                            {item.unitPrice.toFixed(2)}
                          </p>
                          {item.selectedOptionDetails?.map((option) => (
                            <p key={option.key} className="mt-1 text-xs text-gray-500">
                              {cleanDisplayText(option.label)}: {cleanDisplayText(option.value)}
                            </p>
                          ))}
                        </div>
                        <p className="font-semibold">
                          ₹{(item.quantity * item.unitPrice).toFixed(2)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-6 grid gap-6 border-t pt-5 sm:grid-cols-2">
                  <div>
                    <h3 className="mb-2 font-semibold">Delivery Address</h3>
                    <p className="text-sm leading-6 text-gray-600">
                      {order.shippingAddress.name}
                      <br />
                      {order.shippingAddress.phone}
                      <br />
                      {order.shippingAddress.addressLine}
                      <br />
                      {order.shippingAddress.city},{" "}
                      {order.shippingAddress.state} -{" "}
                      {order.shippingAddress.postalCode}
                      <br />
                      {order.shippingAddress.country}
                    </p>
                  </div>

                  <div>
                    <h3 className="mb-2 font-semibold">Payment Summary</h3>
                    <div className="space-y-2 text-sm">
                      <p className="flex justify-between">
                        Subtotal <span>₹{order.subtotal.toFixed(2)}</span>
                      </p>
                      <p className="flex justify-between">
                        Shipping <span>₹{order.shippingCost.toFixed(2)}</span>
                      </p>
                      <p className="flex justify-between border-t pt-3 text-base font-bold">
                        Total <span>₹{order.totalAmount.toFixed(2)}</span>
                      </p>
                      <p className="pt-1 text-gray-600">
                        Payment method:{" "}
                        <span className="font-semibold uppercase">
                          {order.paymentMethod}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </main>
  );
}
