
"use client";

import { getCartStorageKey, notifyCartUpdated } from "../../lib/cartStorage";
import { cleanDisplayText } from "../../lib/displayText";

import { useEffect, useState } from "react";
import Link from "next/link";

type CartItem = {
  productId: string;
  cartItemId?: string;
  name: string;
  slug: string;
  price: number;
  image?: string;
  quantity: number;
  selectedOptions?: Record<string, string>;
  selectedOptionDisplay?: Array<{ key: string; label: string; value: string }>;
  quantityPricing?: Array<{ quantity: number; totalPrice: number }>;
  basePrice?: number;
  extraPricePerUnit?: number;
  stockQuantity?: number;
  quantityTier?: boolean;
  designId?: string;
  designPreviewUrl?: string;
};

const optionLabels: Record<string, string> = {
  paperSize: "Paper Size",
  paperQuality: "Paper Quality",
  paperType: "Paper Type",
  paper: "Paper",
  finish: "Finish",
  photoFinish: "Photo Finish",
  cornerStyle: "Corner Style",
  printingSides: "Printing Sides",
  printSize: "Print Size",
  mugType: "Mug Type",
  printArea: "Print Area",
  packaging: "Packaging",
  size: "Size",
  tshirtSize: "T-shirt Size",
  color: "Color",
  printPosition: "Print Position",
  shape: "Shape",
  material: "Material",
  fold: "Fold Style",
  foldType: "Fold Style",
  finishing: "Finishing",
};

const choiceLabels: Record<string, string> = {
  standard: "Standard",
  premium: "Premium",
  textured: "Textured Paper",
  matte: "Matte",
  gloss: "Glossy",
  glossy: "Glossy",
  softTouch: "Soft Touch",
  square: "Square Corners",
  rounded: "Rounded Corners",
  single: "Single-sided",
  double: "Double-sided",
  magic: "Magic Mug",
  white: "White Ceramic",
  both: "Both Sides",
  gift: "Gift Box",
  front: "Front Side",
  rectangle: "Rectangle",
  circle: "Circle",
  custom: "Custom Shape",
  paper: "Paper",
  vinyl: "Water-resistant Vinyl",
  flex: "Flex",
  plain: "Plain Finish",
  eyelets: "Eyelets",
  biFold: "Bi-fold",
  triFold: "Tri-fold",
  A4: "A4",
  A5: "A5",
  A3: "A3",
  A2: "A2",
  "4x6": "4 × 6 inches",
  "5x7": "5 × 7 inches",
  "8x10": "8 × 10 inches",
  "90gsm": "90 GSM",
  "100gsm": "100 GSM",
  "120gsm": "120 GSM",
  "130gsm": "130 GSM",
  "150gsm": "150 GSM",
  "170gsm": "170 GSM",
  "250gsm": "250 GSM",
  S: "Small (S)",
  M: "Medium (M)",
  L: "Large (L)",
  XL: "Extra Large (XL)",
  XXL: "Double Extra Large (XXL)",
  navy: "Navy Blue",
  black: "Black",
};
const bulkQuantities = [100, 250, 500, 1000];

export default function CartPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [cartMessage, setCartMessage] = useState("");

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(getCartStorageKey());

      if (savedCart) {
        const items = JSON.parse(savedCart);

        if (Array.isArray(items)) {
          const normalizedItems = items.map((item: CartItem) => {
            const isKnownBulkTier =
              item.slug === "custom-premium-visiting-cards" &&
              bulkQuantities.includes(item.quantity);

            return {
              ...item,
              cartItemId:
                item.cartItemId ||
                `${item.productId}-${JSON.stringify(
                  item.selectedOptions || {}
                )}`,
              selectedOptions: item.selectedOptions || {},
              quantityTier: item.quantityTier || isKnownBulkTier,
            };
          });

          // Browser localStorage hydration: update cart after the component mounts.
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setCart(normalizedItems);
          localStorage.setItem(getCartStorageKey(), JSON.stringify(normalizedItems));
        }
      }
    } catch {
      setCart([]);
    }

    setLoaded(true);
  }, []);

  function updateCart(items: CartItem[]) {
    setCart(items);
    localStorage.setItem(getCartStorageKey(), JSON.stringify(items));
    notifyCartUpdated();
  }

  function changeQuantity(cartItemId: string, amount: number) {
    setCartMessage("");

    let stockLimitReached = false;

    const updatedCart = cart
      .map((item) => {
        if (item.cartItemId !== cartItemId || item.quantityTier) {
          return item;
        }

        const nextQuantity = item.quantity + amount;

        if (
          amount > 0 &&
          typeof item.stockQuantity === "number" &&
          nextQuantity > item.stockQuantity
        ) {
          stockLimitReached = true;
          return item;
        }

        if (nextQuantity <= 0) {
          return { ...item, quantity: 0 };
        }

        const matchingTier = item.quantityPricing?.find(
          (tier) => tier.quantity === nextQuantity
        );
        const baseLineTotal = matchingTier
          ? matchingTier.totalPrice
          : (item.basePrice ?? item.price) * nextQuantity;
        const lineTotal =
          baseLineTotal + (item.extraPricePerUnit || 0) * nextQuantity;

        return {
          ...item,
          quantity: nextQuantity,
          price: lineTotal / nextQuantity,
          quantityTier: Boolean(matchingTier),
        };
      })
      .filter((item) => item.quantity > 0);

    if (stockLimitReached) {
      const item = cart.find((entry) => entry.cartItemId === cartItemId);
      setCartMessage(
        item?.stockQuantity !== undefined
          ? `Only ${item.stockQuantity} units are available for ${cleanDisplayText(item.name)}.`
          : "The available stock limit has been reached."
      );
      return;
    }

    updateCart(updatedCart);
  }

  function removeItem(cartItemId: string) {
    updateCart(cart.filter((item) => item.cartItemId !== cartItemId));
  }

  const subtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  if (!loaded) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-gray-500">Loading your cart...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="text-lg font-bold text-blue-700 sm:text-xl"
          >
            Print Commerce
          </Link>

          <Link
            href="/#products"
            className="text-sm font-medium text-gray-600 transition hover:text-blue-700"
          >
            &#8592; Continue Shopping
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
        {/* Page Heading */}
        <div className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-blue-700">
            Your Shopping Bag
          </p>

          <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            Shopping Cart
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Review your products, customisations and saved designs.
          </p>
          {cartMessage && (
            <p role="alert" className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
              {cartMessage}
            </p>
          )}
        </div>

        {cart.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center shadow-sm">
            <div className="mb-5 text-6xl">&#128722;</div>

            <h2 className="text-2xl font-bold text-gray-900">
              Your cart is empty
            </h2>

            <p className="mt-3 text-gray-500">
              Explore our products and create something special.
            </p>

            <Link
              href="/#products"
              className="mt-7 inline-flex rounded-lg bg-blue-700 px-7 py-3 font-semibold text-white transition hover:bg-blue-800"
            >
              Explore Products
            </Link>
          </div>
        ) : (
          <div className="grid items-start gap-8 lg:grid-cols-3">
            {/* Cart Items */}
            <section className="space-y-5 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-900">
                  Cart Items ({cart.length})
                </h2>

                <span className="text-sm text-gray-500">
                  Prices in INR
                </span>
              </div>

              {cart.map((item) => {
                const lineTotal = item.price * item.quantity;

                return (
                  <article
                    key={item.cartItemId}
                    className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md"
                  >
                    <div className="flex flex-col gap-5 p-4 sm:flex-row sm:p-6">
                      {/* Product Image */}
                      <div className="flex h-36 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-100 bg-gray-50 sm:h-36 sm:w-36">
                        {item.designPreviewUrl ? (
                          <img
                            src={item.designPreviewUrl}
                            alt={`Saved design for ${cleanDisplayText(item.name)}`}
                            className="h-full w-full object-contain"
                          />
                        ) : item.image ? (
                          <img
                            src={item.image}
                            alt={cleanDisplayText(item.name)}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-5xl">&#128424;&#65039;</span>
                        )}
                      </div>

                      {/* Product Details */}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <Link
                              href={`/products/${item.slug}`}
                              className="text-lg font-bold text-gray-900 transition hover:text-blue-700"
                            >
                              {cleanDisplayText(item.name)}
                            </Link>

                            <p className="mt-1 text-sm text-gray-500">
                              Custom printed product
                            </p>
                          </div>

                          <p className="text-lg font-bold text-gray-900">
                            &#8377;{lineTotal.toFixed(2)}
                          </p>
                        </div>

                        {/* Design Status */}
                        <div className="mt-4">
                          {item.designId ? (
                            <span className="inline-flex items-center gap-2 rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700">
                          ✓ Custom artwork attached
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-600">
                              No custom artwork attached
                            </span>
                          )}
                        </div>

                        {/* Customisation Options */}
                        {Object.keys(item.selectedOptions || {}).length > 0 && (
                          <div className="mt-5 rounded-xl bg-gray-50 p-4">
                            <h3 className="mb-3 text-sm font-semibold text-gray-800">
                              Your Customisation
                            </h3>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              {(item.selectedOptionDisplay?.length
                                ? item.selectedOptionDisplay
                                : Object.entries(item.selectedOptions || {}).map(
                                    ([key, value]) => ({
                                      key,
                                      label: optionLabels[key] || key,
                                      value: choiceLabels[value] || value,
                                    })
                                  )
                              ).map((option) => (
                                <div key={option.key}>
                                  <p className="text-xs text-gray-500">
                                    {cleanDisplayText(option.label)}
                                  </p>
                                  <p className="mt-0.5 text-sm font-semibold text-gray-800">
                                    {cleanDisplayText(option.value)}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Price and Quantity */}
                        <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
                          <div>
                            <p className="text-xs text-gray-500">
                              Price per unit
                            </p>

                            <p className="mt-1 font-semibold text-gray-900">
                              &#8377;{item.price.toFixed(2)}
                            </p>

                            <div className="mt-3">
                              {item.quantityTier ? (
                                <p className="max-w-sm text-xs text-gray-500">
                                  Bulk quantity is fixed. To change it, return
                                  to the product page and select another
                                  quantity tier.
                                </p>
                              ) : (
                                <div>
                                  <p className="mb-2 text-xs text-gray-500">
                                    Quantity
                                  </p>

                                  <div className="inline-flex items-center overflow-hidden rounded-lg border border-gray-300">
                                    <button
                                      type="button"
                                      aria-label={`Decrease quantity of ${cleanDisplayText(item.name)}`}
                                      onClick={() =>
                                        changeQuantity(item.cartItemId!, -1)
                                      }
                                      className="px-4 py-2 text-lg text-gray-700 transition hover:bg-gray-100"
                                      >
                                        -
                                    </button>

                                    <span className="min-w-12 border-x border-gray-300 px-3 py-2 text-center text-sm font-semibold">
                                      {item.quantity}
                                    </span>

                                    <button
                                      type="button"
                                      aria-label={`Increase quantity of ${cleanDisplayText(item.name)}`}
                                      onClick={() =>
                                        changeQuantity(item.cartItemId!, 1)
                                      }
                                      className="px-4 py-2 text-lg text-gray-700 transition hover:bg-gray-100"
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(item.cartItemId!)}
                            className="text-sm font-semibold text-red-600 transition hover:text-red-800"
                          >
                            Remove Item
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}

              <Link
                href="/#products"
                className="inline-flex items-center gap-2 py-2 text-sm font-semibold text-blue-700 transition hover:text-blue-900"
              >
                &#8592; Continue Shopping
              </Link>
            </section>

            {/* Order Summary */}
            <aside className="lg:sticky lg:top-6">
              <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                <div className="border-b border-gray-100 px-6 py-5">
                  <h2 className="text-xl font-bold text-gray-900">
                    Order Summary
                  </h2>

                  <p className="mt-1 text-sm text-gray-500">
                    Your order details
                  </p>
                </div>

                <div className="space-y-4 p-6">
                  {cart.map((item) => (
                    <div
                      key={item.cartItemId}
                      className="flex justify-between gap-3 text-sm"
                    >
                      <span className="min-w-0 text-gray-600">
                        {cleanDisplayText(item.name)} {"\u00D7"} {item.quantity}
                      </span>

                      <span className="shrink-0 font-semibold text-gray-900">
                        &#8377;{(item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}

                  <div className="border-t border-gray-200 pt-4">
                    <div className="flex justify-between text-sm text-gray-600">
                      <span>Subtotal</span>
                      <span>&#8377;{subtotal.toFixed(2)}</span>
                    </div>

                    <div className="mt-3 flex justify-between text-sm text-gray-600">
                      <span>Shipping</span>
                      <span>Calculated at checkout</span>
                    </div>
                  </div>

                  <div className="border-t border-gray-200 pt-5">
                    <div className="flex items-center justify-between">
                      <span className="text-base font-bold text-gray-900">
                        Total
                      </span>

                      <span className="text-2xl font-bold text-blue-700">
                        &#8377;{subtotal.toFixed(2)}
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-gray-500">
                      Final product prices are verified at checkout.
                    </p>
                  </div>

                  <Link
                    href="/checkout"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-4 text-center font-bold text-white shadow-sm transition hover:bg-blue-800"
                  >
                    Proceed to Checkout
                    <span>&#8594;</span>
                  </Link>

                  <div className="flex items-center justify-center gap-2 pt-1 text-xs text-gray-500">
                    <span>&#128274;</span>
                    Secure checkout
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="mt-12 border-t border-gray-200 bg-white px-4 py-6 text-center text-sm text-gray-500">
        &#169; 2026 Print Commerce. All rights reserved.
      </footer>
    </main>
  );
}
