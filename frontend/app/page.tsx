import { cleanDisplayText } from "../lib/displayText";
export const instant = false;
import type { CSSProperties } from "react";
import { connection } from "next/server";
import Header from "../components/Header";
import Link from "next/link";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4200/graphql";

type Category = {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
};

type Product = {
  id: string;
  name: string;
  slug: string;
  description?: string;
  images: { url: string; alt?: string }[];
  basePrice: number;
  isCustomizable: boolean;
  category: Category;
};

type BrandSettings = {
  brandName: string;
  tagline: string;
  logoUrl: string;
  primaryColor: string;
  secondaryColor: string;
};

async function getHomepageData() {
  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: `
          query HomepageData {
            brandSettings {
              brandName
              tagline
              logoUrl
              primaryColor
              secondaryColor
            }
            categories {
              id
              name
              slug
              description
              image
            }
            products {
              id
              name
              slug
              description
              images {
                url
                alt
              }
              basePrice
              isCustomizable
              category {
                id
                name
                slug
              }
            }
          }
        `,
      }),
      cache: "no-store",
    });

    const result = await response.json();

    if (!response.ok || result.errors) {
      console.error("Homepage GraphQL error:", result.errors);
      return { brand: null, categories: [], products: [] };
    }

    return {
      brand: result.data?.brandSettings as BrandSettings | null,
      categories: (result.data?.categories || []) as Category[],
      products: (result.data?.products || []) as Product[],
    };
  } catch (error) {
    console.error("Homepage loading error:", error);
    return { brand: null, categories: [], products: [] };
  }
}
export default async function Home({
  searchParams,
}: {
searchParams: Promise<{
  search?: string;
  category?: string;
}>;
}) {
   await connection();

  const { brand, categories, products } = await getHomepageData();

  const params = await searchParams;
  const searchTerm = params.search?.trim().toLowerCase() || "";
  const categorySlug = params.category?.trim().toLowerCase() || "";
const filteredProducts = products.filter((product) => {
  const matchesSearch =
    !searchTerm ||
    product.name.toLowerCase().includes(searchTerm) ||
    (product.description || "").toLowerCase().includes(searchTerm) ||
    (product.category?.name || "").toLowerCase().includes(searchTerm);

  const matchesCategory =
    !categorySlug ||
    product.category?.slug?.toLowerCase() === categorySlug;

  return matchesSearch && matchesCategory;
});
  const brandName = cleanDisplayText(brand?.brandName || "Print Commerce");
  const tagline = brand?.tagline || "Your Printing Partner";
  const primaryColor = brand?.primaryColor || "#2563EB";
  const secondaryColor = brand?.secondaryColor || "#1E293B";

  const brandStyle = {
    "--primary-color": primaryColor,
    "--secondary-color": secondaryColor,
  } as CSSProperties;

  return (
    <main className="min-h-screen bg-white" style={brandStyle}>
     <Header />
  <div
  className="px-4 py-3 text-center text-sm font-medium text-white"
  style={{ backgroundColor: primaryColor }}
>
  Special designs, quality printing and customisation for every occasion!
  <Link
   href="/#products"
    className="ml-2 inline-block font-bold underline underline-offset-4"
  >
    Shop Now →
  </Link>
</div>
<section className="overflow-hidden bg-gradient-to-br from-slate-50 via-white to-blue-50 px-6 py-20 md:py-28">
  <div className="mx-auto grid max-w-7xl items-center gap-14 md:grid-cols-2">

    <div>
      <span
        className="inline-block rounded-full px-4 py-2 text-sm font-semibold"
        style={{
          backgroundColor: `${primaryColor}15`,
          color: primaryColor,
        }}
      >
        Welcome to {brandName}
      </span>

      <h1
        className="mt-7 text-4xl font-extrabold leading-tight tracking-tight md:text-6xl"
        style={{ color: secondaryColor }}
      >
        Make Your Ideas
        <br />
        <span style={{ color: primaryColor }}>
          Stand Out.
        </span>
      </h1>

      <p className="mt-6 max-w-lg text-lg leading-8 text-gray-600">
        {tagline.replace(/[.!?]+$/, "")}. Create beautiful business cards, banners,
        invitations, photo gifts and more with personalised printing.
      </p>

      <div className="mt-9 flex flex-wrap gap-4">
        <Link
          href="/#products"
          className="rounded-xl px-8 py-4 font-bold text-white shadow-lg transition hover:-translate-y-1"
          style={{ backgroundColor: primaryColor }}
        >
          Explore Products →
        </Link>

        <Link
        href="/#categories"
          className="rounded-xl border border-gray-300 bg-white px-8 py-4 font-bold text-gray-800 transition hover:bg-gray-50"
        >
          Browse Categories
        </Link>
      </div>

      <div className="mt-10 flex flex-wrap gap-8 text-sm text-gray-600">
        <div>
          <p className="text-xl font-bold text-gray-900">Custom</p>
          <p>Personalised Designs</p>
        </div>

        <div>
          <p className="text-xl font-bold text-gray-900">Quality</p>
          <p>Professional Printing</p>
        </div>

        <div>
          <p className="text-xl font-bold text-gray-900">Easy</p>
          <p>Online Customisation</p>
        </div>
      </div>
    </div>

    <div className="relative">
      <div
        className="absolute inset-0 rounded-full opacity-10 blur-3xl"
        style={{ backgroundColor: primaryColor }}
      />

      <div className="relative rounded-3xl border border-gray-100 bg-white p-4 shadow-2xl md:p-6">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Discover our collection</p>
            <h2 className="mt-1 text-xl font-bold text-gray-900">Prints made for you</h2>
          </div>
          <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">Custom printing</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {products.slice(0, 4).map((product) => (
            <Link key={product.id} href={`/products/${product.slug}`} className="group overflow-hidden rounded-2xl bg-gray-50 transition hover:-translate-y-1 hover:shadow-lg">
              {product.images?.[0]?.url ? (
                <img src={product.images[0].url} alt={cleanDisplayText(product.images[0].alt || product.name)} className="h-36 w-full object-cover transition duration-500 group-hover:scale-105 md:h-44" />
              ) : (
                <div className="flex h-36 items-center justify-center bg-gray-100 text-sm text-gray-400 md:h-44">Product image</div>
              )}
              <div className="p-3">
                <h3 className="font-semibold text-gray-900">{cleanDisplayText(product.name)}</h3>
                <p className="mt-1 text-sm font-bold" style={{ color: primaryColor }}>From ₹{product.basePrice.toFixed(2)}</p>
              </div>
            </Link>
          ))}
        </div>
        <p className="mt-5 text-center text-sm font-medium text-gray-500">Your Ideas. Your Design. Our Printing.</p>
      </div>
    </div>

  </div>
</section>

      <section id="categories" className="mx-auto max-w-7xl px-6 py-20">
        <div className="mb-12 text-center">
          <h2
            className="text-3xl font-bold md:text-4xl"
            style={{ color: secondaryColor }}
          >
            Explore Our Categories
          </h2>
          <p className="mt-3 text-gray-600">
            Find the perfect print products for your needs.
          </p>
        </div>

        {categories.length === 0 ? (
          <p className="text-center text-gray-500">
            No categories available yet.
          </p>
        ) : (
         <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
            {categories.map((category) => (
              <Link
                key={category.id}
               href={`/?category=${category.slug}#products`}
                className="group block overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm transition duration-300 hover:-translate-y-2 hover:shadow-xl"
              >
                {category.image ? (
                  <img
                    src={category.image}
                    alt={cleanDisplayText(category.name)}
                    className="h-36 w-full object-cover transition duration-500 group-hover:scale-105 sm:h-48"
                  />
                ) : (
                  <div className="flex h-48 items-center justify-center bg-gray-50 text-sm text-gray-400">No image available</div>
                )}
               <div className="p-4 sm:p-5">
                  <h3
                  className="text-lg font-bold sm:text-xl"
                    style={{ color: secondaryColor }}
                  >
                    {cleanDisplayText(category.name)}
                  </h3>
                  <p className="mt-2 min-h-10 text-sm leading-6 text-gray-600">
                    {cleanDisplayText(category.description || "Explore our products.")}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section id="products" className="mx-auto max-w-7xl px-6 py-16">
        <div className="mb-12 text-center">
          <h2
            className="text-3xl font-bold md:text-4xl"
            style={{ color: secondaryColor }}
          >
            Our Products
          </h2>
          <p className="mt-3 text-gray-600">
            Choose a product and bring your ideas to life.
          </p>
        </div>

      {filteredProducts.length === 0 ? (
          <p className="text-center text-gray-500">
          {searchTerm
  ? `No products found for "${searchTerm}". Try another search.`
  : "No products available yet. Please check back soon."}
          </p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
         {filteredProducts.map((product) => (
  <Link
    key={product.id}
    href={`/products/${product.slug}`}
    className="group block overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm transition duration-300 hover:-translate-y-2 hover:shadow-xl"
  >
                {product.images?.[0]?.url ? (
                  <img
                    src={product.images[0].url}
                    alt={cleanDisplayText(product.images[0].alt || product.name)}
                    className="h-60 w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-60 items-center justify-center bg-gray-50 text-sm text-gray-400">No image available</div>
                )}

                <div className="p-5">
                  <p
                    className="mb-2 text-xs font-semibold uppercase"
                    style={{ color: primaryColor }}
                  >
                    {product.category?.name || "Print Product"}
                  </p>

                  <h3
                    className="text-lg font-bold"
                    style={{ color: secondaryColor }}
                  >
                    {cleanDisplayText(product.name)}
                  </h3>

                  <p className="mt-2 min-h-10 line-clamp-2 text-sm leading-6 text-gray-600">
                    {cleanDisplayText(product.description || "Customise this print product.")}
                  </p>

                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-lg font-bold">
                      ₹{product.basePrice.toFixed(2)}
                    </span>
                    {product.isCustomizable && (
                      <span className="text-xs text-green-700">
                        Customisable
                      </span>
                    )}
                  </div>
                </div>
             </Link>
            ))}
          </div>
        )}
      </section>

      <section className="bg-gray-50 px-6 py-20">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <p className="text-sm font-bold uppercase tracking-widest" style={{ color: primaryColor }}>The Print Commerce Promise</p>
            <h2 className="mt-3 text-3xl font-bold text-gray-900 md:text-4xl">Why Choose Us?</h2>
            <p className="mt-3 text-gray-600">Everything you need to turn your ideas into beautiful prints.</p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl bg-white p-7 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-2xl">✦</div>
              <h3 className="mt-5 font-bold text-gray-900">Premium Print Quality</h3>
              <p className="mt-2 text-sm leading-6 text-gray-600">Beautiful printing to bring your designs to life.</p>
            </div>
            <div className="rounded-2xl bg-white p-7 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-green-50 text-2xl">✎</div>
              <h3 className="mt-5 font-bold text-gray-900">Easy Customisation</h3>
              <p className="mt-2 text-sm leading-6 text-gray-600">Personalise products to match your ideas and style.</p>
            </div>
            <div className="rounded-2xl bg-white p-7 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-50 text-2xl">▦</div>
              <h3 className="mt-5 font-bold text-gray-900">Wide Product Range</h3>
              <p className="mt-2 text-sm leading-6 text-gray-600">Explore cards, flyers, mugs, gifts and more.</p>
            </div>
            <div className="rounded-2xl bg-white p-7 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-2xl">✓</div>
              <h3 className="mt-5 font-bold text-gray-900">Simple Ordering</h3>
              <p className="mt-2 text-sm leading-6 text-gray-600">A convenient way to choose and order your prints.</p>
            </div>
          </div>
        </div>
      </section>

      <section
        id="about"
        className="px-6 py-16 text-center"
        style={{ backgroundColor: secondaryColor }}
      >
        <h2 className="text-3xl font-bold text-white">
          Ready to Create Something Special?
        </h2>
        <p className="mt-4 text-gray-300">
          Turn your creative ideas into beautiful printed products.
        </p>
        <Link
         href="/#products"
          className="mt-8 inline-block rounded-lg bg-white px-8 py-4 font-semibold"
          style={{ color: secondaryColor }}
        >
          Explore Products
        </Link>
      </section>

      <footer className="px-6 py-8 text-center text-sm text-gray-500">
        © {new Date().getFullYear()} {brandName}. All rights reserved.
      </footer>
    </main>
  );
}










