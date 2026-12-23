
"use client";

import { cleanDisplayText } from "@/lib/displayText";

import Link from "next/link";
import { useEffect, useState } from "react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4200/graphql";

type DashboardStats = {
  totalProducts: number;
  totalCategories: number;
  totalOrders: number;
  totalCustomers: number;
  totalDesigns: number;
  pendingOrders: number;
  totalRevenue: number;
};

type RecentOrder = {
  id: string;
  orderNumber: string;
  customer: {
    name: string;
    email: string;
  };
  totalAmount: number;
  orderStatus: string;
  createdAt: string;
};

type OrderStatusCount = {
  status: string;
  count: number;
};

type MonthlySale = {
  month: string;
  revenue: number;
  orders: number;
};

type ProductPerformance = {
  productName: string;
  quantitySold: number;
  totalOrders: number;
  revenue: number;
};

const dashboardItems = [
  {
    title: "Products",
    description: "Manage print products.",
    href: "/admin/products",
  },
  {
    title: "Categories",
    description: "Manage product categories.",
    href: "/admin/categories",
  },
  {
    title: "Orders",
    description: "View customer orders.",
    href: "/admin/orders",
  },
  {
    title: "Brand Settings",
    description: "Manage your website name and logo.",
    href: "/admin/brand-settings",
  },
  {
    title: "Customers",
    description: "View registered customers.",
    href: "/admin/customers",
  },
  {
    title: "Designs",
    description: "View saved customer designs.",
    href: "/admin/designs",
  },
];

const statusColors: Record<string, string> = {
  placed: "bg-yellow-500",
  confirmed: "bg-blue-500",
  designing: "bg-purple-500",
  printing: "bg-orange-500",
  shipped: "bg-indigo-500",
  delivered: "bg-green-500",
  cancelled: "bg-red-500",
};

export default function AdminPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [statusSummary, setStatusSummary] = useState<OrderStatusCount[]>([]);
  const [monthlySales, setMonthlySales] = useState<MonthlySale[]>([]);
  const [productPerformance, setProductPerformance] = useState<
    ProductPerformance[]
  >([]);

  const [allOrders, setAllOrders] = useState<RecentOrder[]>([]);

const [startDate, setStartDate] = useState("");
const [todayDate, setTodayDate] = useState("");
const [endDate, setEndDate] = useState("");

const [datePreset, setDatePreset] = useState("this-month");

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const today = new Date();
    const todayString = today.toISOString().split("T")[0];
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split("T")[0];
    setStartDate(monthStart);
    setTodayDate(todayString);
    setEndDate(todayString);

    const fetchDashboardData = async () => {
      try {
        const token = localStorage.getItem("authToken");

        if (!token) {
          setMessage("Please log in as admin to view dashboard statistics.");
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
                adminDashboardStats {
                  totalProducts
                  totalCategories
                  totalOrders
                  totalCustomers
                  totalDesigns
                  pendingOrders
                  totalRevenue
                }

                orders {
                  id
                  orderNumber
                  customer {
                    name
                    email
                  }
                  totalAmount
                  orderStatus
                  createdAt
                }

                orderStatusSummary {
                  status
                  count
                }

                monthlySales {
                  month
                  revenue
                  orders
                }

                productPerformance {
                  productName
                  quantitySold
                  totalOrders
                  revenue
                }
              }
            `,
          }),
          cache: "no-store",
        });

        const result = await response.json();

        if (result.errors) {
          setMessage(result.errors[0].message);
          return;
        }

        setStats(result.data.adminDashboardStats);
        setRecentOrders(result.data.orders.slice(0, 5));

        setAllOrders(result.data.orders || []);
        setStatusSummary(result.data.orderStatusSummary);
        setMonthlySales(result.data.monthlySales || []);
        setProductPerformance(result.data.productPerformance || []);
      } catch {
        setMessage("Unable to load dashboard data.");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const statCards = [
    { title: "Total Products", value: stats?.totalProducts },
    { title: "Total Categories", value: stats?.totalCategories },
    { title: "Total Orders", value: stats?.totalOrders },
    { title: "Total Customers", value: stats?.totalCustomers },
    { title: "Total Designs", value: stats?.totalDesigns },
    { title: "Pending Orders", value: stats?.pendingOrders },
    { title: "Total Revenue", value: stats?.totalRevenue },
  ];

  const formatPrice = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount);

  const formatDate = (date: string) =>
    date ? new Date(date).toLocaleDateString("en-IN") : "—";

  const formatMonth = (month: string) => {
    const [year, monthNumber] = month.split("-").map(Number);
    return new Date(year, monthNumber - 1, 1).toLocaleDateString("en-IN", {
      month: "short",
      year: "numeric",
    });
  };

  const maxStatusCount = Math.max(
    1,
    ...statusSummary.map((item) => item.count)
  );

  const maxMonthlyRevenue = Math.max(
    1,
    ...monthlySales.map((item) => item.revenue)
  );

  const maxProductQuantity = Math.max(
    1,
    ...productPerformance.map((item) => item.quantitySold)
  );

  const bestSellingProduct = productPerformance[0];

  const handleDatePreset = (preset: string) => {
  const now = new Date();

  const formatLocalDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  let start = new Date(now);
  let end = new Date(now);

  if (preset === "today") {
    // Today
  } else if (preset === "last-7-days") {
    start.setDate(now.getDate() - 6);
  } else if (preset === "this-month") {
    start = new Date(now.getFullYear(), now.getMonth(), 1);
  } else if (preset === "last-month") {
    start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    end = new Date(now.getFullYear(), now.getMonth(), 0);
  }

  setStartDate(formatLocalDate(start));
  setEndDate(formatLocalDate(end));
  setDatePreset(preset);
};

  const filteredSalesOrders = allOrders.filter((order) => {
  if (order.orderStatus === "cancelled") return false;

  const orderDate = new Date(order.createdAt)
    .toISOString()
    .split("T")[0];

  return orderDate >= startDate && orderDate <= endDate;
});

const salesReportRevenue = filteredSalesOrders.reduce(
  (total, order) => total + order.totalAmount,
  0
);

const salesReportOrders = filteredSalesOrders.length;

const analyticsOrders = allOrders.filter(
  (order) => order.orderStatus !== "cancelled"
);

const averageOrderValue =
  analyticsOrders.length > 0
    ? analyticsOrders.reduce(
        (total, order) => total + order.totalAmount,
        0
      ) / analyticsOrders.length
    : 0;

const highestValueOrder = analyticsOrders.reduce<RecentOrder | null>(
  (highest, order) =>
    !highest || order.totalAmount > highest.totalAmount
      ? order
      : highest,
  null
);

const exportSalesReport = () => {
  const headers = [
    "Order Number",
    "Customer Name",
    "Customer Email",
    "Amount",
    "Status",
    "Order Date",
  ];

  const rows = filteredSalesOrders.map((order) => [
    order.orderNumber,
    order.customer?.name || "",
    order.customer?.email || "",
    order.totalAmount,
    order.orderStatus,
    formatDate(order.createdAt),
  ]);

  const csvContent = [
    headers,
    ...rows,
  ]
    .map((row) =>
      row
        .map((value) => `"${String(value).replace(/"/g, '""')}"`)
        .join(",")
    )
    .join("\n");

  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `sales-report-${startDate}-to-${endDate}.csv`;

  link.click();

  URL.revokeObjectURL(url);
};

  return (
    <main className="min-h-screen bg-slate-100 p-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-slate-900">
            Admin Dashboard
          </h1>

          <Link
            href="/admin/login"
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Admin Login
          </Link>
        </div>

        <p className="mt-2 text-slate-600">
          Welcome to your Print Commerce administration panel.
        </p>

        <h2 className="mt-8 text-xl font-bold text-slate-900">
          Dashboard Overview
        </h2>

        {loading ? (
          <p className="mt-4 text-slate-600">Loading dashboard...</p>
        ) : message ? (
          <p className="mt-4 text-red-600">{message}</p>
        ) : (
          <>
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {statCards.map((card) => (
                <div
                  key={card.title}
                  className="rounded-xl bg-white p-6 shadow"
                >
                  <p className="text-sm font-medium text-slate-500">
                    {card.title}
                  </p>
                  <p className="mt-3 text-3xl font-bold text-slate-900">
                    {card.title === "Total Revenue"
                      ? formatPrice(Number(card.value || 0))
                      : card.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Admin Order Analytics */}
<div className="mt-10 rounded-xl bg-white p-6 shadow">
  <h2 className="text-xl font-bold text-slate-900">
    Admin Order Analytics
  </h2>

  <p className="mt-1 text-sm text-slate-500">
    Insights into your store orders. Cancelled orders are excluded.
  </p>

  <div className="mt-6 grid gap-5 sm:grid-cols-2">
    <div className="rounded-lg bg-blue-50 p-5">
      <p className="text-sm font-medium text-blue-700">
        Average Order Value
      </p>
      <p className="mt-2 text-2xl font-bold text-slate-900">
        {formatPrice(averageOrderValue)}
      </p>
    </div>

    <div className="rounded-lg bg-green-50 p-5">
      <p className="text-sm font-medium text-green-700">
        Highest-Value Order
      </p>

      <p className="mt-2 text-2xl font-bold text-slate-900">
        {highestValueOrder
          ? formatPrice(highestValueOrder.totalAmount)
          : formatPrice(0)}
      </p>

      <p className="mt-1 text-xs text-slate-600">
        {highestValueOrder?.orderNumber || "No orders available"}
      </p>
    </div>
  </div>

  <div className="mt-8">
    <h3 className="text-lg font-bold text-slate-900">
      Most Frequently Ordered Products
    </h3>

    <p className="mt-1 text-sm text-slate-500">
      Products ranked by total units sold.
    </p>

    <div className="mt-4 space-y-4">
      {productPerformance.slice(0, 5).map((product, index) => (
        <div
          key={`${cleanDisplayText(product.productName)}-analytics-${index}`}
          className="flex items-center justify-between gap-4 rounded-lg border p-4"
        >
          <div>
            <p className="font-semibold text-slate-800">
              {index + 1}. {cleanDisplayText(product.productName)}
            </p>
            <p className="text-sm text-slate-500">
              {product.totalOrders} orders
            </p>
          </div>

          <p className="font-bold text-blue-700">
            {product.quantitySold} units
          </p>
        </div>
      ))}

      {productPerformance.length === 0 && (
        <p className="py-4 text-center text-slate-500">
          No product sales available.
        </p>
      )}
    </div>
  </div>
</div>

            {/* Sales Report */}
<div className="mt-10 rounded-xl bg-white p-6 shadow">
  <h2 className="text-xl font-bold text-slate-900">
    Sales Report
  </h2>

  <p className="mt-1 text-sm text-slate-500">
    View sales revenue and orders for a selected date range.
    Cancelled orders are excluded.
  </p>

  <div className="mt-6 flex flex-wrap gap-3">
  {[
    { label: "Today", value: "today" },
    { label: "Last 7 Days", value: "last-7-days" },
    { label: "This Month", value: "this-month" },
    { label: "Last Month", value: "last-month" },
  ].map((preset) => (
    <button
      key={preset.value}
      onClick={() => handleDatePreset(preset.value)}
      className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
        datePreset === preset.value
          ? "bg-blue-600 text-white"
          : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
      }`}
    >
      {preset.label}
    </button>
  ))}
</div>

  <div className="mt-6 grid gap-4 sm:grid-cols-2">
    <div>
      <label className="mb-2 block text-sm font-medium text-slate-700">
        Start Date
      </label>
      <input
        type="date"
        value={startDate}
        max={endDate}
        onChange={(e) => setStartDate(e.target.value)}
        className="w-full rounded-lg border border-slate-300 p-3"
      />
    </div>

    <div>
      <label className="mb-2 block text-sm font-medium text-slate-700">
        End Date
      </label>
      <input
        type="date"
        value={endDate}
        min={startDate}
       max={todayDate}
        onChange={(e) => setEndDate(e.target.value)}
        className="w-full rounded-lg border border-slate-300 p-3"
      />
    </div>
  </div>

  <div className="mt-6 grid gap-5 sm:grid-cols-2">
    <div className="rounded-lg bg-blue-50 p-5">
      <p className="text-sm font-medium text-blue-700">
        Total Sales Revenue
      </p>
      <p className="mt-2 text-2xl font-bold text-slate-900">
        {formatPrice(salesReportRevenue)}
      </p>
    </div>

    <div className="rounded-lg bg-green-50 p-5">
      <p className="text-sm font-medium text-green-700">
        Total Orders
      </p>
      <p className="mt-2 text-2xl font-bold text-slate-900">
        {salesReportOrders}
      </p>
    </div>
  </div>

  <div className="mt-6">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
  <h3 className="font-semibold text-slate-800">
    Orders in Selected Period
  </h3>

  <button
    onClick={exportSalesReport}
    disabled={filteredSalesOrders.length === 0}
    className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-slate-300"
  >
    Export to Excel (CSV) ↓
  </button>
</div>

    {filteredSalesOrders.length === 0 ? (
      <p className="py-5 text-center text-slate-500">
        No sales found for the selected dates.
      </p>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-slate-50 text-sm text-slate-600">
            <tr>
              <th className="p-3">Order Number</th>
              <th className="p-3">Amount</th>
              <th className="p-3">Status</th>
              <th className="p-3">Date</th>
            </tr>
          </thead>

          <tbody>
            {filteredSalesOrders.map((order) => (
              <tr key={order.id} className="border-t">
                <td className="p-3 font-medium text-slate-900">
                  {order.orderNumber}
                </td>
                <td className="p-3">
                  {formatPrice(order.totalAmount)}
                </td>
                <td className="p-3 capitalize">
                  {order.orderStatus}
                </td>
                <td className="p-3">
                  {formatDate(order.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </div>
</div>

            {/* Monthly Sales Chart */}
            <div className="mt-10 rounded-xl bg-white p-6 shadow">
              <h2 className="text-xl font-bold text-slate-900">
                Monthly Sales
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Revenue and number of orders over the last 6 months.
                Cancelled orders are excluded.
              </p>

              {monthlySales.length === 0 ? (
                <p className="py-8 text-center text-slate-500">
                  No monthly sales data available.
                </p>
              ) : (
                <div className="mt-8 space-y-6">
                  {monthlySales.map((item) => (
                    <div key={item.month}>
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-slate-800">
                          {formatMonth(item.month)}
                        </span>

                        <div className="flex gap-4 text-sm">
                          <span className="font-semibold text-blue-700">
                            {formatPrice(item.revenue)}
                          </span>
                          <span className="text-slate-500">
                            {item.orders}{" "}
                            {item.orders === 1 ? "order" : "orders"}
                          </span>
                        </div>
                      </div>

                      <div className="h-5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-blue-600 transition-all duration-500"
                          style={{
                            width: `${
                              (item.revenue / maxMonthlyRevenue) * 100
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Product Performance Report */}
            <div className="mt-10 rounded-xl bg-white p-6 shadow">
              <h2 className="text-xl font-bold text-slate-900">
                Product Performance Report
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Sales performance of your products. Cancelled orders are
                excluded.
              </p>

              {productPerformance.length === 0 ? (
                <p className="py-8 text-center text-slate-500">
                  No product sales available yet.
                </p>
              ) : (
                <>
                  {/* Best Selling Product */}
                  <div className="mt-6 rounded-lg border border-blue-200 bg-blue-50 p-5">
                    <p className="text-sm font-medium text-blue-700">
                      Best-Selling Product
                    </p>

                    <h3 className="mt-2 text-xl font-bold text-slate-900">
                      {cleanDisplayText(bestSellingProduct.productName)}
                    </h3>

                    <p className="mt-1 text-sm text-slate-600">
                      {bestSellingProduct.quantitySold} units sold
                    </p>
                  </div>

                  {/* Product Sales Table */}
                  <div className="mt-6 overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 text-sm text-slate-600">
                        <tr>
                          <th className="p-4">Product Name</th>
                          <th className="p-4">Quantity Sold</th>
                          <th className="p-4">Orders</th>
                          <th className="p-4">Revenue</th>
                        </tr>
                      </thead>

                      <tbody>
                        {productPerformance.map((item, index) => (
                          <tr
                            key={`${cleanDisplayText(item.productName)}-${index}`}
                            className="border-t"
                          >
                            <td className="p-4 font-medium text-slate-900">
                              {cleanDisplayText(item.productName)}
                              {index === 0 && (
                                <span className="ml-2 rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-700">
                                  Top Seller
                                </span>
                              )}
                            </td>

                            <td className="p-4 text-slate-700">
                              {item.quantitySold}
                            </td>

                            <td className="p-4 text-slate-700">
                              {item.totalOrders}
                            </td>

                            <td className="p-4 font-semibold text-slate-900">
                              {formatPrice(item.revenue)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Quantity Sold Chart */}
                  <h3 className="mt-8 text-lg font-bold text-slate-900">
                    Products by Quantity Sold
                  </h3>

                  <div className="mt-5 space-y-5">
                    {productPerformance.map((item, index) => (
                      <div key={`${cleanDisplayText(item.productName)}-bar-${index}`}>
                        <div className="mb-2 flex justify-between gap-3">
                          <span className="text-sm font-medium text-slate-700">
                            {cleanDisplayText(item.productName)}
                          </span>

                          <span className="text-sm font-bold text-slate-900">
                            {item.quantitySold}
                          </span>
                        </div>

                        <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-blue-600 transition-all duration-500"
                            style={{
                              width: `${
                                (item.quantitySold / maxProductQuantity) * 100
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Order Status Summary Chart */}
            <div className="mt-10 rounded-xl bg-white p-6 shadow">
              <h2 className="text-xl font-bold text-slate-900">
                Order Status Summary
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Overview of all customer orders by status.
              </p>

              <div className="mt-6 space-y-5">
                {statusSummary.map((item) => (
                  <div key={item.status}>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-sm font-medium capitalize text-slate-700">
                        {item.status}
                      </span>

                      <span className="text-sm font-bold text-slate-900">
                        {item.count}
                      </span>
                    </div>

                    <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          statusColors[item.status] || "bg-slate-500"
                        }`}
                        style={{
                          width: `${
                            (item.count / maxStatusCount) * 100
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Orders */}
            <div className="mt-10 rounded-xl bg-white p-6 shadow">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Recent Orders
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Latest five customer orders.
                  </p>
                </div>

                <Link
                  href="/admin/orders"
                  className="text-sm font-semibold text-blue-600 hover:text-blue-800"
                >
                  View All Orders →
                </Link>
              </div>

              {recentOrders.length === 0 ? (
                <p className="py-6 text-center text-slate-500">
                  No orders available yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-sm text-slate-600">
                      <tr>
                        <th className="p-4">Order Number</th>
                        <th className="p-4">Customer</th>
                        <th className="p-4">Amount</th>
                        <th className="p-4">Status</th>
                        <th className="p-4">Date</th>
                      </tr>
                    </thead>

                    <tbody>
                      {recentOrders.map((order) => (
                        <tr key={order.id} className="border-t">
                          <td className="p-4 font-medium text-slate-900">
                            {order.orderNumber}
                          </td>

                          <td className="p-4">
                            <p className="font-medium text-slate-800">
                              {order.customer.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {order.customer.email}
                            </p>
                          </td>

                          <td className="p-4 font-medium text-slate-800">
                            {formatPrice(order.totalAmount)}
                          </td>

                          <td className="p-4">
                            <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold capitalize text-blue-700">
                              {order.orderStatus}
                            </span>
                          </td>

                          <td className="p-4 text-sm text-slate-600">
                            {formatDate(order.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        <h2 className="mt-10 text-xl font-bold text-slate-900">
          Manage Your Store
        </h2>

        <div className="mt-5 grid gap-6 md:grid-cols-3">
          {dashboardItems.map((item) => (
            <Link
              key={item.title}
              href={item.href}
              className="rounded-xl bg-white p-6 shadow transition hover:-translate-y-1 hover:shadow-lg"
            >
              <h3 className="text-lg font-semibold text-slate-900">
                {item.title}
              </h3>

              <p className="mt-2 text-slate-500">
                {cleanDisplayText(item.description)}
              </p>

              <p className="mt-4 text-sm font-medium text-blue-600">
                Manage →
              </p>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}



