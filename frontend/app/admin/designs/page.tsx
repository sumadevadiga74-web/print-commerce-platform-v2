
"use client";

import { cleanDisplayText } from "@/lib/displayText";

import { useEffect, useState } from "react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4200/graphql";

type Design = {
  id: string;
  designName: string;
  customerName: string;
  customerEmail: string;
  productName: string;
  status: string;
  createdAt: string;
  updatedAt: string;
};

export default function AdminDesignsPage() {
  const [designs, setDesigns] = useState<Design[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const loadDesigns = async () => {
      const token = localStorage.getItem("authToken");

      if (!token) {
        setMessage("Please log in as admin.");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            query: `
              query {
                allDesigns {
                  id
                  designName
                  customerName
                  customerEmail
                  productName
                  status
                  createdAt
                  updatedAt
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

        setDesigns(result.data.allDesigns);
      } catch (error) {
        console.error(error);
        setMessage("Unable to load saved designs.");
      } finally {
        setLoading(false);
      }
    };

    loadDesigns();
  }, []);

  return (
    <main className="min-h-screen bg-slate-100 p-4 md:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">
            Customer Designs
          </h1>
          <p className="mt-2 text-slate-600">
            View all designs saved by your customers.
          </p>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total Designs</p>
            <p className="mt-2 text-3xl font-bold">{designs.length}</p>
          </div>

          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Draft Designs</p>
            <p className="mt-2 text-3xl font-bold">
              {designs.filter((design) => design.status === "draft").length}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="rounded-xl bg-white p-8 text-center">
            Loading designs...
          </div>
        ) : message ? (
          <div className="rounded-xl bg-white p-8 text-center text-red-600">
            {message}
          </div>
        ) : designs.length === 0 ? (
          <div className="rounded-xl bg-white p-8 text-center text-slate-500">
            No saved designs yet.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="p-4">Design Name</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Product</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Created</th>
                  <th className="p-4">Action</th>
                </tr>
              </thead>

              <tbody>
                {designs.map((design) => (
                  <tr key={design.id} className="border-t">
                    <td className="p-4 font-medium text-slate-900">
                      {cleanDisplayText(design.designName)}
                    </td>

                    <td className="p-4">
                      <div>{design.customerName || "Unknown"}</div>
                      <div className="text-xs text-slate-500">
                        {design.customerEmail}
                      </div>
                    </td>

                    <td className="p-4">
                      {design.productName || "Unknown"}
                    </td>

                    <td className="p-4">
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">
                        {design.status}
                      </span>
                    </td>

                    <td className="p-4 text-slate-600">
                      {new Date(design.createdAt).toLocaleDateString("en-IN")}
                    </td>

                    <td className="p-4">
  <a
    href={`/admin/designs/${design.id}`}
    className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
  >
    View Design
  </a>
</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <a
          href="/admin"
          className="mt-6 inline-block text-blue-600 hover:underline"
        >
          ← Back to Admin Dashboard
        </a>
      </div>
    </main>
  );
}
