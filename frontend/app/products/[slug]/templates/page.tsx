
"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";

type Template = {
  id: string;
  name: string;
  category: string;
  background: string;
  heading: string;
  subtitle: string;
  accent: string;
};

const templates: Template[] = [
  {
    id: "modern",
    name: "Modern Minimal",
    category: "Modern",
    background: "#f8fafc",
    heading: "YOUR NAME",
    subtitle: "CREATIVE PROFESSIONAL",
    accent: "#2563eb",
  },
  {
    id: "elegant",
    name: "Elegant Gold",
    category: "Elegant",
    background: "#1f2937",
    heading: "YOUR NAME",
    subtitle: "BUSINESS & CONSULTING",
    accent: "#d6b56d",
  },
  {
    id: "creative",
    name: "Creative Style",
    category: "Creative",
    background: "#fff7ed",
    heading: "YOUR NAME",
    subtitle: "DESIGN • CREATE • INSPIRE",
    accent: "#ea580c",
  },
  {
    id: "professional",
    name: "Professional Blue",
    category: "Professional",
    background: "#eff6ff",
    heading: "YOUR NAME",
    subtitle: "BUSINESS PROFESSIONAL",
    accent: "#1d4ed8",
  },
  {
    id: "classic",
    name: "Classic Black",
    category: "Classic",
    background: "#ffffff",
    heading: "YOUR NAME",
    subtitle: "QUALITY • TRUST • SERVICE",
    accent: "#111827",
  },
  {
    id: "nature",
    name: "Natural Green",
    category: "Creative",
    background: "#ecfdf5",
    heading: "YOUR NAME",
    subtitle: "GROW WITH CONFIDENCE",
    accent: "#047857",
  },
];

const categories = [
  "All",
  "Modern",
  "Elegant",
  "Creative",
  "Professional",
  "Classic",
];

function TemplatesPageContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();

  const slug = String(params.slug || "");
  const [activeCategory, setActiveCategory] = useState("All");
  const [productName, setProductName] = useState("Your Product");

  useEffect(() => {
    async function loadProduct() {
      try {
        const response = await fetch(
          process.env.NEXT_PUBLIC_API_URL ||
            "http://localhost:4200/graphql",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              query: `
                query ProductBySlug($slug: String!) {
                  productBySlug(slug: $slug) {
                    name
                  }
                }
              `,
              variables: { slug },
            }),
          }
        );

        const result = await response.json();

        if (result.data?.productBySlug?.name) {
          setProductName(result.data.productBySlug.name);
        }
      } catch (error) {
        console.error("Unable to load product:", error);
      }
    }

    if (slug) loadProduct();
  }, [slug]);

  const filteredTemplates =
    activeCategory === "All"
      ? templates
      : templates.filter(
          (template) => template.category === activeCategory
        );

  function customizeDesign(template: Template) {
    console.log("Clicked template:", template.name, template.id);
    const editorParams = new URLSearchParams();

    editorParams.set("product", slug);
    editorParams.set(
      "options",
      searchParams.get("options") || "{}"
    );
    editorParams.set(
      "quantity",
      searchParams.get("quantity") || "1"
    );
    editorParams.set("template", template.id);

    router.push(`/design-editor?${editorParams.toString()}`);
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <p className="mb-2 text-sm font-medium text-blue-600">
            {productName}
          </p>

          <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">
            Choose a design template
          </h1>

          <p className="mt-3 text-gray-600">
            Explore professionally styled designs and customize
            one to make it your own.
          </p>
        </div>

        <div className="mb-8 flex flex-wrap gap-3">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`rounded-full px-5 py-2 text-sm font-medium transition ${
                activeCategory === category
                  ? "bg-blue-600 text-white"
                  : "border bg-white text-gray-700 hover:border-blue-500"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTemplates.map((template) => (
            <article
              key={template.id}
              className="overflow-hidden rounded-xl border bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="flex aspect-[1.8/1] items-center justify-center bg-gray-100 p-6">
                <div
                  className="flex aspect-[1.8/1] w-full max-w-sm flex-col justify-center rounded-md p-6 shadow-lg"
                  style={{
                    backgroundColor: template.background,
                    border: `2px solid ${template.accent}`,
                  }}
                >
                  <div
                    className="mb-3 h-1 w-12 rounded"
                    style={{ backgroundColor: template.accent }}
                  />

                  <h2
                    className="text-xl font-bold tracking-wide"
                    style={{
                      color: template.accent,
                    }}
                  >
                    {template.heading}
                  </h2>

                  <p
                    className="mt-2 text-xs font-medium tracking-widest"
                    style={{
                      color: template.accent,
                    }}
                  >
                    {template.subtitle}
                  </p>

                  <div
                    className="mt-5 h-px w-full"
                    style={{
                      backgroundColor: template.accent,
                    }}
                  />

                  <p
                    className="mt-2 text-[9px]"
                    style={{
                      color: template.accent,
                    }}
                  >
                    +91 98765 43210 · your@email.com
                  </p>
                </div>
              </div>

              <div className="p-5">
                <div className="mb-4">
                  <h3 className="font-semibold text-gray-900">
                    {template.name}
                  </h3>

                  <p className="mt-1 text-sm text-gray-500">
                    {template.category}
                  </p>
                </div>

                <button
                  onClick={() => customizeDesign(template)}
                  className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700"
                >
                  Customize Design
                </button>
              </div>
            </article>
          ))}
        </div>

        {filteredTemplates.length === 0 && (
          <p className="py-12 text-center text-gray-500">
            No templates found.
          </p>
        )}
      </div>
    </main>
  );
}


export default function TemplatesPage() {
  return (
    <Suspense fallback={<div className="p-8">Loading templates...</div>}>
      <TemplatesPageContent />
    </Suspense>
  );
}


