
"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Canvas } from "fabric";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4200/graphql";

type Design = {
  id: string;
  designName: string;
  customerName: string;
  customerEmail: string;
  productName: string;
  status: string;
   editorData: string;
  previewImageUrl: string;
  canvas: {
    width: number;
    height: number;
    unit: string;
  };
  printSettings: {
    dpi: number;
    bleed: number;
    safeMargin: number;
  };
};

function AdminDesignPreviewContent() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const canvasElementRef = useRef<HTMLCanvasElement>(null);
  const [design, setDesign] = useState<Design | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const [updatingStatus, setUpdatingStatus] = useState(false);
const [statusMessage, setStatusMessage] = useState("");

const updateDesignStatus = async (status: "approved" | "rejected") => {
  const token = localStorage.getItem("authToken");

  if (!token || !design) {
    setStatusMessage("Please log in as admin.");
    return;
  }

  const confirmed = window.confirm(
    `Are you sure you want to ${status} this design?`
  );

  if (!confirmed) return;

  setUpdatingStatus(true);
  setStatusMessage("");

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        query: `
          mutation UpdateDesignStatus($id: ID!, $status: DesignStatus!) {
            updateDesignStatus(id: $id, status: $status) {
              id
              status
            }
          }
        `,
        variables: {
          id: design.id,
          status,
        },
      }),
    });

    const result = await response.json();

    if (result.errors) {
      setStatusMessage(result.errors[0].message);
      return;
    }

    setDesign((previous) =>
      previous
        ? { ...previous, status: result.data.updateDesignStatus.status }
        : previous
    );

    setStatusMessage(`Design ${status} successfully!`);
  } catch (error) {
    console.error(error);
    setStatusMessage("Unable to update design status.");
  } finally {
    setUpdatingStatus(false);
  }
};

  useEffect(() => {
    const loadDesign = async () => {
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
              query AdminDesign($id: ID!) {
                adminDesign(id: $id) {
                  id
                  designName
                  customerName
                  customerEmail
                  productName
                  status
                  editorData
                  previewImageUrl
                  canvas {
                    width
                    height
                    unit
                  }
                  printSettings {
                    dpi
                    bleed
                    safeMargin
                  }
                }
              }
            `,
            variables: { id },
          }),
          cache: "no-store",
        });

        const result = await response.json();

        if (result.errors) {
          setMessage(result.errors[0].message);
          return;
        }

        if (!result.data?.adminDesign) {
          setMessage("Design not found.");
          return;
        }

        setDesign(result.data.adminDesign);
      } catch (error) {
        console.error(error);
        setMessage("Unable to load this design.");
      } finally {
        setLoading(false);
      }
    };

    loadDesign();
  }, [id]);

  useEffect(() => {
    if (!design || !canvasElementRef.current) return;

    let fabricCanvas: Canvas | null = null;
    let cancelled = false;
const renderDesign = async () => {
  try {
    const editorData = JSON.parse(design.editorData);

    console.log("Saved editor data:", editorData);
    console.log("Saved objects:", editorData.objects);

    console.log(
  "FIRST SAVED OBJECT DETAILS:",
  JSON.stringify(editorData.objects?.[0], null, 2)
);

    fabricCanvas = new Canvas(canvasElementRef.current!, {
      width: editorData.width || 900,
      height: editorData.height || 514,
      selection: false,
      backgroundColor: "#ffffff",
    });

    await fabricCanvas.loadFromJSON(editorData);

    console.log("Fabric loaded objects:", fabricCanvas.getObjects().length);

    if (!cancelled && fabricCanvas) {
      fabricCanvas.renderAll();
    }
  } catch (error) {
    console.error("Artwork preview error:", error);
    setMessage("Unable to display the saved artwork.");
  }
};

    renderDesign();

    return () => {
      cancelled = true;
      fabricCanvas?.dispose();
    };
  }, [design]);

  return (
    <main className="min-h-screen bg-slate-100 p-4 md:p-8">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/admin/designs"
          className="mb-6 inline-block text-blue-600 hover:underline"
        >
          ← Back to Customer Designs
        </Link>

        <h1 className="mb-2 text-3xl font-bold text-slate-900">
          Design Preview
        </h1>

        {loading ? (
          <div className="rounded-xl bg-white p-8 text-center">
            Loading design...
          </div>
        ) : message ? (
          <div className="rounded-xl bg-white p-8 text-center text-red-600">
            {message}
          </div>
        ) : design ? (
          <>
            <div className="mb-6 rounded-xl bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold">{design.designName}</h2>
              <p className="mt-2 text-slate-600">
                Product: {design.productName || "Unknown"}
              </p>
              <p className="text-slate-600">
                Customer: {design.customerName || "Unknown"}
              </p>
              <p className="text-slate-600">
                Email: {design.customerEmail || "Unknown"}
              </p>
              <p className="text-slate-600">
                Status: {design.status}
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
  <button
    onClick={() => updateDesignStatus("approved")}
    disabled={updatingStatus || design.status === "approved"}
    className="rounded-lg bg-green-600 px-5 py-2 font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
  >
    {updatingStatus ? "Updating..." : "Approve Design"}
  </button>

  <button
    onClick={() => updateDesignStatus("rejected")}
    disabled={updatingStatus || design.status === "rejected"}
    className="rounded-lg bg-red-600 px-5 py-2 font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
  >
    {updatingStatus ? "Updating..." : "Reject Design"}
  </button>
</div>

{statusMessage && (
  <p className="mt-3 text-sm font-medium text-blue-700">
    {statusMessage}
  </p>
)}
            </div>

            <div className="mb-6 overflow-x-auto rounded-xl bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-semibold">
                Saved Artwork
              </h2>
              {design.previewImageUrl ? (
  <div className="flex justify-center rounded-lg bg-slate-100 p-4">
    <img
      src={design.previewImageUrl}
      alt={design.designName}
      className="max-h-[600px] max-w-full object-contain"
    />
  </div>
) : (
  <p className="text-center text-slate-500">
    Preview image is not available.
  </p>
)}
            </div>

            <div className="rounded-xl bg-white p-6 shadow-sm">
              <h2 className="mb-3 text-lg font-semibold">
                Print Settings
              </h2>
              <p>Canvas: {design.canvas.width} × {design.canvas.height} {design.canvas.unit}</p>
              <p>DPI: {design.printSettings.dpi}</p>
              <p>Bleed: {design.printSettings.bleed}</p>
              <p>Safe Margin: {design.printSettings.safeMargin}</p>
            </div>
          </>
        ) : null}
      </div>
    </main>
  );
}

export default function AdminDesignPreviewPage() {
  return (
    <Suspense fallback={<div>Loading design preview...</div>}>
      <AdminDesignPreviewContent />
    </Suspense>
  );
}

