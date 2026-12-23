
"use client";

import { cleanDisplayText } from "@/lib/displayText";

import { useEffect, useState } from "react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4200/graphql";

type Customer = {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string | null;
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const token = localStorage.getItem("authToken");

        if (!token) {
          setMessage("Please log in as admin to view customers.");
          setLoading(false);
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
                customers {
                  id
                  name
                  email
                  role
                  isActive
                  createdAt
                }
              }
            `,
          }),
          cache: "no-store",
        });

        const result = await response.json();

        if (result.errors) {
          setMessage(result.errors[0].message);
        } else {
          setCustomers(result.data.customers);
        }
      } catch {
        setMessage("Unable to load customers. Please check your backend.");
      } finally {
        setLoading(false);
      }
    };

    fetchCustomers();
  }, []);

  return (
    <main className="min-h-screen bg-slate-100 p-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Customer Management
            </h1>
            <p className="mt-2 text-slate-600">
              View all registered customers.
            </p>
          </div>

          <a
            href="/admin"
            className="rounded-lg bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
          >
            Back to Dashboard
          </a>
        </div>

        <div className="mb-6 rounded-xl bg-white p-6 shadow">
          <p className="text-sm text-slate-500">Total Customers</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {customers.length}
          </p>
        </div>

        <div className="overflow-hidden rounded-xl bg-white shadow">
          {loading ? (
            <p className="p-6 text-slate-600">Loading customers...</p>
          ) : message ? (
            <p className="p-6 text-red-600">{message}</p>
          ) : customers.length === 0 ? (
            <p className="p-6 text-slate-600">
              No customers registered yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-sm text-slate-600">
                  <tr>
                    <th className="p-4">Name</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Role</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Registered Date</th>
                  </tr>
                </thead>

                <tbody>
                  {customers.map((customer) => (
                    <tr key={customer.id} className="border-t">
                      <td className="p-4 font-medium text-slate-900">
                        {cleanDisplayText(customer.name)}
                      </td>
                      <td className="p-4 text-slate-600">
                        {cleanDisplayText(customer.email)}
                      </td>
                      <td className="p-4 capitalize text-slate-600">
                        {customer.role}
                      </td>
                      <td className="p-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            customer.isActive
                              ? "bg-green-100 text-green-700"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {customer.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="p-4 text-slate-600">
                        {customer.createdAt
                          ? new Date(customer.createdAt).toLocaleDateString()
                          : "N/A"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
