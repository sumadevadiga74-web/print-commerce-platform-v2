
import Link from "next/link";
import ProductCustomizer from "../../../components/ProductCustomizer";

export const instant = false;

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4200/graphql";

type Product = {
  id: string;
  name: string;
  slug: string;
  description?: string;
  images: { url: string; alt?: string }[];
 basePrice: number;
stockQuantity: number;
lowStockThreshold: number;
isCustomizable: boolean;
  customizationOptions: {
    key: string;
    label: string;
    required: boolean;
    choices: {
      label: string;
      value: string;
      priceAdjustment: number;
    }[];
  }[];
  quantityPricing: {
    quantity: number;
    totalPrice: number;
  }[];
  category: {
    name: string;
  };
};

async function getProduct(slug: string): Promise<Product | null> {
  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: `
          query ProductBySlug($slug: String!) {
            productBySlug(slug: $slug) {
              id
              name
              slug
              description
              images {
                url
                alt
              }
             basePrice
stockQuantity
lowStockThreshold
isCustomizable
              customizationOptions {
                key
                label
                required
                choices {
                  label
                  value
                  priceAdjustment
                }
              }
              quantityPricing {
                quantity
                totalPrice
              }
              category {
                name
              }
            }
          }
        `,
        variables: { slug },
      }),
      cache: "no-store",
    });

    const result = await response.json();

    if (!response.ok || result.errors) {
      console.error("Product loading error:", result.errors);
      return null;
    }

    return result.data?.productBySlug || null;
  } catch (error) {
    console.error("Product loading error:", error);
    return null;
  }
}

export default async function ProductDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center px-6">
        <h1 className="text-3xl font-bold text-gray-900">
          Product Not Found
        </h1>
        <p className="mt-3 text-gray-600">
          Sorry, this product is unavailable.
        </p>
        <Link
          href="/"
          className="mt-6 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white"
        >
          Back to Home
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="border-b bg-white px-6 py-5">
        <div className="mx-auto max-w-7xl">
          <Link href="/" className="text-lg font-bold text-blue-600">
            ← Print Commerce
          </Link>
        </div>
      </header>

     <div className="mx-auto max-w-7xl px-6 pt-6">
  <nav className="text-sm text-gray-500">
    <Link href="/" className="hover:text-blue-600">
      Home
    </Link>
    <span className="mx-2">/</span>
    <span>{product.category?.name || "Print Products"}</span>
    <span className="mx-2">/</span>
    <span className="font-medium text-gray-900">{product.name}</span>
  </nav>
</div>

<section className="mx-auto grid max-w-7xl gap-12 px-6 py-10 md:grid-cols-2">
        <div className="space-y-4">
  <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
    {product.images?.[0]?.url ? (
      <img
        src={product.images[0].url}
        alt={product.images[0].alt || product.name}
        className="h-[480px] w-full rounded-xl object-contain transition-transform duration-300 hover:scale-105"
      />
    ) : (
      <div className="flex h-[480px] items-center justify-center text-8xl">
        🖨️
      </div>
    )}
  </div>

  <div className="grid grid-cols-3 gap-3">
    <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-center">
      <p className="text-2xl">✨</p>
      <p className="mt-1 text-sm font-semibold text-gray-800">Premium Quality</p>
    </div>

    <div className="rounded-xl border border-gray-200 bg-white p-4 text-center">
      <p className="text-2xl">🎨</p>
      <p className="mt-1 text-sm font-semibold text-gray-800">Custom Designs</p>
    </div>

    <div className="rounded-xl border border-gray-200 bg-white p-4 text-center">
      <p className="text-2xl">📦</p>
      <p className="mt-1 text-sm font-semibold text-gray-800">Bulk Orders</p>
    </div>
  </div>
</div>

        <div className="flex flex-col justify-center rounded-2xl border border-gray-200 bg-white p-6 shadow-sm md:p-8">
          <p className="font-semibold uppercase tracking-wide text-blue-600">
            {product.category?.name || "Print Product"}
          </p>

     <h1 className="mt-3 text-3xl font-extrabold leading-tight text-gray-900 md:text-4xl">
            {product.name}
          </h1>

          <p className="mt-5 leading-7 text-gray-600">
            {product.description || "Customise this print product."}
          </p>

         <div className="mt-5 rounded-xl border border-gray-100 bg-gray-50 p-4">
  {product.stockQuantity <= 0 ? (
    <p className="font-semibold text-red-600">
      Out of Stock
    </p>
  ) : product.stockQuantity <= product.lowStockThreshold ? (
    <p className="font-semibold text-orange-600">
      Only {product.stockQuantity} units available — Low Stock
    </p>
  ) : (
    <p className="font-semibold text-green-700">
      In Stock — {product.stockQuantity} units available
    </p>
  )}
</div>

         <p className="mt-7 text-4xl font-extrabold text-blue-700">
            ₹{product.basePrice.toFixed(2)}
          </p>

          {product.isCustomizable && (
           <p className="mt-4 inline-flex w-fit items-center rounded-full bg-green-50 px-4 py-2 text-sm font-semibold text-green-700">
              ✓ Customisation available
            </p>
          )}

         

          {product.isCustomizable &&
          product.customizationOptions?.length > 0 ? (
            <ProductCustomizer
              product={product}
              customizationOptions={product.customizationOptions}
              quantityPricing={product.quantityPricing || []}
            />
          ) : (
            <p className="mt-5 text-sm text-gray-500">
              {product.isCustomizable
                ? "Customisation options will be available soon."
                : "This product does not have customisation options."}
            </p>
          )}

          <Link
            href="/"
            className="mt-5 text-center font-medium text-gray-600 hover:text-blue-600"
          >
            ← Continue Shopping
          </Link>
        </div>
      </section>
    </main>
  );
}
