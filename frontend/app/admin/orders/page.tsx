"use client";

import { useEffect, useState } from "react";

import { API_URL } from "@/lib/api";
import { cleanDisplayText } from "@/lib/displayText";

const ORDER_STATUSES = [
  "placed",
  "confirmed",
  "designing",
  "printing",
  "shipped",
  "delivered",
  "cancelled",
];

type Order = {
  id: string;
  orderNumber: string;
  customer: {
    name: string;
    email: string;
  };
  items: {
    productName: string;
    quantity: number;
    unitPrice: number;
     designFileUrl?: string;
    selectedOptions: {
      key: string;
      value: string;
    }[];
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
    country?: string;
  };
  subtotal: number;
  shippingCost: number;
  totalAmount: number;
  paymentStatus: string;
  orderStatus: string;
  paymentMethod: string;
  createdAt: string;
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState("");

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("authToken");

      if (!token) {
        setError("Please log in as admin.");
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
            query {
              orders {
                id
                orderNumber
                customer {
                  name
                  email
                }
                items {
                  productName
                  quantity
                  unitPrice
                    designFileUrl
                  selectedOptions {
                    key
                    value
                  }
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

      if (result.errors) {
        throw new Error(result.errors[0].message);
      }

      setOrders(result.data.orders);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load orders."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchOrders();
  }, []);

  const updateStatus = async (orderId: string, newStatus: string) => {
    try {
      setUpdatingId(orderId);
      setError("");

      const token = localStorage.getItem("authToken");

      if (!token) {
        throw new Error("Please log in as admin.");
      }

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          query: `
            mutation UpdateOrderStatus(
              $id: ID!,
              $input: UpdateOrderStatusInput!
            ) {
              updateOrderStatus(id: $id, input: $input) {
                id
                orderStatus
              }
            }
          `,
          variables: {
            id: orderId,
            input: {
              orderStatus: newStatus,
            },
          },
        }),
      });

      const result = await response.json();

      if (result.errors) {
        throw new Error(result.errors[0].message);
      }

      setOrders((previousOrders) =>
        previousOrders.map((order) =>
          order.id === orderId
            ? { ...order, orderStatus: newStatus }
            : order
        )
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update order."
      );
    } finally {
      setUpdatingId("");
    }
  };

  const formatPrice = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount);

  const formatDate = (date: string) =>
    date ? new Date(date).toLocaleString("en-IN") : "—";

  return (
    <main className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Orders Management
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              View customer orders and manage their status.
            </p>
          </div>

          <button
            onClick={fetchOrders}
            disabled={loading}
            className="rounded-lg bg-gray-900 px-5 py-3 text-sm font-semibold text-white hover:bg-gray-700 disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh Orders"}
          </button>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total Orders</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">
              {orders.length}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Pending Orders</p>
            <p className="mt-2 text-3xl font-bold text-orange-600">
              {orders.filter((o) => o.orderStatus === "placed").length}
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Delivered Orders</p>
            <p className="mt-2 text-3xl font-bold text-green-600">
              {orders.filter((o) => o.orderStatus === "delivered").length}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="rounded-xl border bg-white p-10 text-center text-gray-500">
            Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-xl border bg-white p-12 text-center shadow-sm">
            <h2 className="text-xl font-semibold text-gray-800">
              No orders yet
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Customer orders will appear here when they place an order.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => (
              <section
                key={order.id}
                className="overflow-hidden rounded-xl border bg-white shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b bg-gray-50 p-5">
                  <div>
                    <h2 className="font-bold text-gray-900">
                      Order #{order.orderNumber}
                    </h2>
                    <p className="mt-1 text-xs text-gray-500">
                      {formatDate(order.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold capitalize text-blue-800">
                      Payment: {order.paymentStatus}
                    </span>

                    <select
                      value={order.orderStatus}
                      disabled={updatingId === order.id}
                      onChange={(e) =>
                        updateStatus(order.id, e.target.value)
                      }
                      className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm capitalize text-gray-800 disabled:opacity-50"
                    >
                      {ORDER_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>

                    {updatingId === order.id && (
                      <span className="text-xs text-gray-500">
                        Updating...
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid gap-6 p-5 md:grid-cols-2">
                  <div>
                    <h3 className="mb-3 font-semibold text-gray-800">
                      Customer Details
                    </h3>
                    <p className="text-sm text-gray-700">
                      {order.customer.name}
                    </p>
                    <p className="text-sm text-gray-500">
                      {order.customer.email}
                    </p>
                    <p className="mt-2 text-sm text-gray-600">
                      Payment method:{" "}
                      <span className="font-medium uppercase">
                        {order.paymentMethod}
                      </span>
                    </p>
                  </div>

                  <div>
                    <h3 className="mb-3 font-semibold text-gray-800">
                      Shipping Address
                    </h3>
                    <p className="text-sm text-gray-700">
                      {order.shippingAddress.name}
                    </p>
                    <p className="text-sm text-gray-600">
                      {order.shippingAddress.phone}
                    </p>
                    <p className="text-sm text-gray-600">
                      {order.shippingAddress.addressLine},{" "}
                      {order.shippingAddress.city},{" "}
                      {order.shippingAddress.state} -{" "}
                      {order.shippingAddress.postalCode}
                    </p>
                    <p className="text-sm text-gray-600">
                      {order.shippingAddress.country}
                    </p>
                  </div>
                </div>

                <div className="border-t p-5">
                  <h3 className="mb-3 font-semibold text-gray-800">
                    Ordered Products
                  </h3>

                  <div className="space-y-3">
                    {order.items.map((item, index) => (
                      <div
                        key={`${order.id}-${index}`}
                        className="flex flex-wrap justify-between gap-3 rounded-lg bg-gray-50 p-3"
                      >
                        <div>
                          <p className="font-medium text-gray-800">
                            {cleanDisplayText(item.productName)}
                          </p>
                          <p className="text-sm text-gray-500">
                            Quantity: {item.quantity} ×{" "}
                            {formatPrice(item.unitPrice)}
                          </p>

                          {(item.selectedOptionDetails?.length ||
                            item.selectedOptions?.length) ? (
                            <div className="mt-2 space-y-1 text-xs text-gray-500">
                              {(item.selectedOptionDetails?.length
                                ? item.selectedOptionDetails
                                : item.selectedOptions.map((option) => ({
                                    key: option.key,
                                    label: option.key,
                                    value: option.value,
                                  }))
                              ).map((option) => (
                                <p key={option.key}>
                                  <span className="font-medium">
                                    {cleanDisplayText(option.label)}:
                                  </span>{" "}
                                  {cleanDisplayText(option.value)}
                                </p>
                              ))}
                            </div>
                          ) : null}

                                                    {item.designFileUrl ? (
                            <div className="mt-3">
                              <p className="mb-2 text-xs font-semibold text-gray-600">
                                Customer Artwork
                              </p>
                              <img
                                src={item.designFileUrl}
                                alt={`Artwork for ${cleanDisplayText(item.productName)}`}
                                className="h-32 w-48 rounded-lg border bg-white object-contain"
                              />
                            </div>
                          ) : (
                            <p className="mt-2 text-xs text-gray-400">
                              No custom artwork attached
                            </p>
                          )}
                        </div>

                        <p className="font-semibold text-gray-800">
                          {formatPrice(item.quantity * item.unitPrice)}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 ml-auto max-w-sm space-y-2 text-sm">
                    <div className="flex justify-between text-gray-600">
                      <span>Subtotal</span>
                      <span>{formatPrice(order.subtotal)}</span>
                    </div>

                    <div className="flex justify-between text-gray-600">
                      <span>Shipping</span>
                      <span>{formatPrice(order.shippingCost)}</span>
                    </div>

                    <div className="flex justify-between border-t pt-3 text-base font-bold text-gray-900">
                      <span>Total</span>
                      <span>{formatPrice(order.totalAmount)}</span>
                    </div>
                  </div>
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

