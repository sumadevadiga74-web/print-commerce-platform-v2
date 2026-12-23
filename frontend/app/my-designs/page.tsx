
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { API_URL } from "@/lib/api";
import { cleanDisplayText } from "@/lib/displayText";


type Design = {
  id: string;
  designName: string;
  productName: string;
  productId: string;
  previewImageUrl: string;
  status: string;
  createdAt: string;
  updatedAt: string;
};

export default function MyDesignsPage() {
  const [designs, setDesigns] = useState<Design[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDesigns = async () => {
      const token = localStorage.getItem("authToken");

      if (!token) {
        window.location.href = "/login?redirect=/my-designs";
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
              query MyDesigns {
                myDesigns {
                  id
                  designName
                  productName
                  productId
                  previewImageUrl
                  status
                  createdAt
                  updatedAt
                }
              }
            `,
          }),
        });

        const result = await response.json();

        if (result.errors?.length) {
          throw new Error(result.errors[0].message);
        }

        setDesigns(result.data?.myDesigns || []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load your designs."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDesigns();
  }, []);

  const formatDate = (date: string) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const statusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "approved":
        return "bg-green-100 text-green-700";
      case "rejected":
        return "bg-red-100 text-red-700";
      case "completed":
        return "bg-blue-100 text-blue-700";
      default:
        return "bg-yellow-100 text-yellow-700";
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              My Designs
            </h1>
            <p className="mt-2 text-gray-600">
              View your saved custom designs and their approval status.
            </p>
          </div>

          <Link
            href="/"
            className="rounded-lg bg-black px-5 py-3 text-white hover:bg-gray-800"
          >
            Continue Shopping
          </Link>
        </div>

        {loading && (
          <p className="py-12 text-center text-gray-600">
            Loading your designs...
          </p>
        )}

        {!loading && error && (
          <div className="rounded-lg bg-red-50 p-5 text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && designs.length === 0 && (
          <div className="rounded-xl border bg-white px-6 py-16 text-center">
            <h2 className="text-xl font-semibold text-gray-900">
              No saved designs yet
            </h2>
            <p className="mt-2 text-gray-600">
              Your custom designs will appear here after you save them.
            </p>
            <Link
              href="/"
              className="mt-6 inline-block rounded-lg bg-black px-6 py-3 text-white hover:bg-gray-800"
            >
              Explore Products
            </Link>
          </div>
        )}

        {!loading && !error && designs.length > 0 && (
          <>
            <p className="mb-5 text-sm text-gray-600">
              {designs.length} saved design{designs.length !== 1 ? "s" : ""}
            </p>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
             {designs.map((design) => (
  <Link
    key={design.id}
    href={`/design-editor?design=${design.id}`}
    className="block overflow-hidden rounded-xl border bg-white shadow-sm transition hover:shadow-md"
  >
    <div className="flex h-52 items-center justify-center bg-gray-100">
      {design.previewImageUrl ? (
        <img
          src={design.previewImageUrl}
          alt={cleanDisplayText(design.designName || "Saved design")}
          className="h-full w-full object-contain"
        />
      ) : (
        <div className="text-center text-gray-400">
          <p className="text-4xl">🎨</p>
          <p className="mt-2 text-sm">Design preview unavailable</p>
        </div>
      )}
    </div>

    <div className="p-5">
      <h2 className="text-lg font-semibold text-gray-900">
        {cleanDisplayText(design.designName || "Untitled Design")}
      </h2>

      <p className="mt-1 text-sm text-gray-600">
        Product: {design.productName || "Product"}
      </p>

      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="text-sm text-gray-500">
          {formatDate(design.updatedAt || design.createdAt)}
        </span>

        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusColor(
            design.status
          )}`}
        >
          {design.status || "Draft"}
        </span>
      </div>

      <p className="mt-3 text-sm font-medium text-blue-600">
        Open Design Editor
      </p>
    </div>
  </Link>
))}
            </div>
          </>
        )}
              </div>
    </main>
  );
}
