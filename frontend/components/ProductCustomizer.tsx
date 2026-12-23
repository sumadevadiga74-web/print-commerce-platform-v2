
"use client";

import { getCartStorageKey, notifyCartUpdated } from "../lib/cartStorage";
import { cleanDisplayText } from "../lib/displayText";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Choice = {
  label: string;
  value: string;
  priceAdjustment: number;
};

type CustomizationOption = {
  key: string;
  label: string;
  required: boolean;
  choices: Choice[];
};

type QuantityPricing = {
  quantity: number;
  totalPrice: number;
};

type Product = {
  id: string;
  name: string;
  slug: string;
  basePrice: number;
  stockQuantity: number;
  lowStockThreshold: number;
  images: { url: string; alt?: string }[];
};


export default function ProductCustomizer({
  product,
  customizationOptions,
  quantityPricing = [],
}: {
  product: Product;
  customizationOptions: CustomizationOption[];
  quantityPricing?: QuantityPricing[];
}) {
  const router = useRouter();

  const [selectedOptions, setSelectedOptions] = useState<
    Record<string, string>
  >({});
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");
  const [savedDesignPreview, setSavedDesignPreview] = useState("");
  const [savedDesignId, setSavedDesignId] = useState("");
  const [previewMessage, setPreviewMessage] = useState(
    "Log in and save a design to see your artwork here."
  );

  
useEffect(() => {
  let cancelled = false;

  async function loadSavedDesignPreview() {
    setSavedDesignPreview("");
    setSavedDesignId("");

    const params = new URLSearchParams(window.location.search);
    const requestedDesignId = params.get("design");

    // Restore selected options and quantity from the URL
    const rawOptions = params.get("options");
    const requestedQuantity = Number(params.get("quantity") || 1);

    if (rawOptions) {
      try {
        const parsedOptions = JSON.parse(rawOptions);
        if (
          parsedOptions &&
          typeof parsedOptions === "object" &&
          !Array.isArray(parsedOptions)
        ) {
          setSelectedOptions(parsedOptions);
        }
      } catch {
        console.error("Unable to restore product options.");
      }
    }

    if (
      Number.isInteger(requestedQuantity) &&
      requestedQuantity > 0
    ) {
      setQuantity(requestedQuantity);
    }

    if (!requestedDesignId) {
      setPreviewMessage(
        "Start a new design or choose one of your saved designs to attach artwork."
      );
      return;
    }

    const token = localStorage.getItem("authToken");

    if (!token) {
      setPreviewMessage("Log in to attach one of your saved designs.");
      return;
    }

    try {
      const response = await fetch(
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:4200/graphql",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            query: `
              query MyDesignsForProductPreview {
                myDesigns {
                  id
                  productId
                  previewImageUrl
                }
              }
            `,
          }),
          cache: "no-store",
        }
      );

      const result = await response.json();

      if (!response.ok || result.errors?.length) {
        throw new Error(
          result.errors?.[0]?.message || "Could not load saved designs."
        );
      }

      const designs = result.data?.myDesigns || [];

      const matchingDesign = designs.find(
        (design: {
          id: string;
          productId?: string;
          previewImageUrl?: string;
        }) =>
          String(design.id) === String(requestedDesignId) &&
          String(design.productId) === String(product.id) &&
          Boolean(design.previewImageUrl)
      );

      if (cancelled) return;

      if (matchingDesign) {
        setSavedDesignId(matchingDesign.id);
        setSavedDesignPreview(matchingDesign.previewImageUrl);
        setPreviewMessage("Showing your saved artwork for this product.");
      } else {
        setPreviewMessage(
          "Save a design for this product in the design editor to see it here."
        );
      }
    } catch (error) {
      console.error("Unable to load saved design preview:", error);
      if (!cancelled) {
        setPreviewMessage(
          "Your saved artwork preview is currently unavailable."
        );
      }
    }
  }

  loadSavedDesignPreview();

  return () => {
    cancelled = true;
  };
}, [product.id]);


  const extraPrice = customizationOptions.reduce((total, option) => {
    const choice = option.choices.find(
      (item) => item.value === selectedOptions[option.key]
    );

    return total + (choice?.priceAdjustment || 0);
  }, 0);

  const selectedTier = quantityPricing.find(
    (tier) => tier.quantity === quantity
  );

  const baseTotal = selectedTier
    ? selectedTier.totalPrice
    : product.basePrice * quantity;

  const totalPrice = baseTotal + extraPrice * quantity;
  const currentPrice = totalPrice / quantity;

  const paper = selectedOptions.paperQuality;
  const finish = selectedOptions.finish;
  const corners = selectedOptions.cornerStyle;
  const sides = selectedOptions.printingSides;

  const cardBackground =
    paper === "textured"
      ? "linear-gradient(135deg, #e9dfc9, #fffaf0, #e9dfc9)"
      : paper === "premium"
        ? "linear-gradient(135deg, #ffffff, #f1f3f6)"
        : "#ffffff";

  const cardRadius = corners === "rounded" ? "28px" : "4px";

  const cardShadow =
    finish === "gloss"
      ? "0 12px 30px rgba(30, 64, 175, 0.22)"
      : finish === "softTouch"
        ? "0 12px 30px rgba(0, 0, 0, 0.18)"
        : "0 8px 20px rgba(0, 0, 0, 0.12)";

  function validateSelections() {
    const missingOption = customizationOptions.find(
      (option) => option.required && !selectedOptions[option.key]
    );

    if (missingOption) {
      setMessage(`Please select ${cleanDisplayText(missingOption.label)}.`);
      return false;
    }

    return true;
  }

  function handleStartDesigning() {
    setMessage("");

    if (!validateSelections()) {
      return;
    }

    const params = new URLSearchParams();

    params.set("product", product.slug);
    params.set("options", JSON.stringify(selectedOptions));
    params.set("quantity", String(quantity));

    router.push(`/design-editor?${params.toString()}`);
  }
function handleAddToCart() {
  setMessage("");

  if (product.stockQuantity <= 0) {
    setMessage("This product is currently out of stock.");
    return;
  }

  if (quantity > product.stockQuantity) {
    setMessage(
      `Only ${product.stockQuantity} units are available. Please select a smaller quantity.`
    );
    return;
  }

  if (!validateSelections()) {
    return;
  }

  try {
    const savedCart = localStorage.getItem(getCartStorageKey());
    const cart = savedCart ? JSON.parse(savedCart) : [];

    if (!Array.isArray(cart)) {
      throw new Error("Invalid cart data");
    }

    // Count all quantities of this product already in the cart.
    const alreadyInCart = cart.reduce(
      (
        total: number,
        item: { productId?: string; quantity?: number }
      ) => {
        return item.productId === product.id
          ? total + Number(item.quantity || 0)
          : total;
      },
      0
    );

    // Prevent the cart quantity from exceeding available stock.
    if (alreadyInCart + quantity > product.stockQuantity) {
      const remaining = Math.max(
        0,
        product.stockQuantity - alreadyInCart
      );

      setMessage(
        remaining > 0
          ? `Only ${remaining} more units can be added. Available stock: ${product.stockQuantity}.`
          : "You have already added all available stock to your cart."
      );
      return;
    }

    const sortedOptions = Object.fromEntries(
      Object.entries(selectedOptions).sort(([a], [b]) =>
        a.localeCompare(b)
      )
    );

    const selectedOptionDisplay = customizationOptions.flatMap((option) => {
      const selectedValue = sortedOptions[option.key];
      if (!selectedValue) return [];

      const selectedChoice = option.choices.find(
        (choice) => choice.value === selectedValue
      );

      return [{
        key: option.key,
        label: cleanDisplayText(option.label),
        value: cleanDisplayText(selectedChoice?.label || selectedValue),
      }];
    });

    const cartItemId = `${product.id}-${JSON.stringify(
      sortedOptions
    )}-${quantity}-${savedDesignId || "no-design"}`;

    const existingItem = cart.find(
      (item: { cartItemId?: string }) =>
        item.cartItemId === cartItemId
    );

    if (existingItem && selectedTier) {
      setMessage(
        "This bulk quantity is already in your cart. Remove it before adding another."
      );
      return;
    }

    if (existingItem) {
      existingItem.quantity = quantity;
      existingItem.price = currentPrice;
      existingItem.selectedOptions = sortedOptions;
      existingItem.selectedOptionDisplay = selectedOptionDisplay;
      existingItem.quantityPricing = quantityPricing;
      existingItem.basePrice = product.basePrice;
      existingItem.extraPricePerUnit = extraPrice;
      existingItem.stockQuantity = product.stockQuantity;
      existingItem.quantityTier = Boolean(selectedTier);
      existingItem.designId = savedDesignId || "";
      existingItem.designPreviewUrl = savedDesignPreview || "";
    } else {
      cart.push({
        cartItemId,
        productId: product.id,
        name: cleanDisplayText(product.name),
        slug: product.slug,
        price: currentPrice,
        image: product.images?.[0]?.url || "",
        quantity,
        selectedOptions: sortedOptions,
        selectedOptionDisplay,
        quantityPricing,
        basePrice: product.basePrice,
        extraPricePerUnit: extraPrice,
        stockQuantity: product.stockQuantity,
        quantityTier: Boolean(selectedTier),
        designId: savedDesignId || "",
        designPreviewUrl: savedDesignPreview || "",
      });
    }

    localStorage.setItem(getCartStorageKey(), JSON.stringify(cart));
    notifyCartUpdated();
    setMessage("Product added to your cart!");
  } catch (error) {
    console.error("Unable to add product to cart:", error);
    setMessage("Unable to add this product. Please try again.");
  }
}

  return (
    <div className="mt-7 space-y-6">
      {/* Live product preview */}
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 shadow-sm md:p-6">
        <h3 className="mb-5 text-xl font-bold text-gray-900">
          Live Product Preview
        </h3>

        <div className="flex min-h-72 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-slate-100 via-gray-50 to-blue-50 p-8">
          {savedDesignPreview ? (
            <img
              src={savedDesignPreview}
              alt={`Your saved ${cleanDisplayText(product.name)} design`}
              className="max-h-80 w-full max-w-sm rounded-lg object-contain shadow-md"
            />
          ) : (
            <div className="relative flex aspect-[1.4/1] w-full max-w-sm flex-col items-center justify-center overflow-hidden rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-lg">
              <p className="text-3xl font-bold tracking-wide text-gray-800">
                {cleanDisplayText(product.name)}
              </p>
              <div className="mx-auto my-4 h-1 w-16 rounded bg-blue-700" />
              <p className="text-sm font-medium text-gray-600">
                Your design goes here
              </p>
              <p className="mt-3 text-xs text-gray-500">
                Custom printed for you
              </p>
            </div>
          )}
        </div>

        <p className="mt-3 text-center text-xs text-gray-500">
          {previewMessage}
        </p>

        <div className="mt-4 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
          {customizationOptions.map((option) => {
            const selectedChoice = option.choices.find(
              (choice) => choice.value === selectedOptions[option.key]
            );

            return (
              <p key={option.key} className="rounded-lg bg-gray-50 p-3">
                <span className="font-medium text-gray-500">
                  {cleanDisplayText(option.label)}:
                </span>{" "}
                <span className="text-gray-800">
                  {selectedChoice?.label || "Not selected"}
                </span>
              </p>
            );
          })}
        </div>
      </section>
      {/* Customisation options */}
      {customizationOptions.map((option) => (
  <div
    key={option.key}
    className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
  >
          <label className="mb-2 block font-semibold text-gray-800">
            {cleanDisplayText(option.label)}
            {option.required && (
              <span className="ml-1 text-red-600">*</span>
            )}
          </label>

          <select
            value={selectedOptions[option.key] || ""}
            onChange={(event) => {
              setSelectedOptions((previous) => ({
                ...previous,
                [option.key]: event.target.value,
              }));
              setMessage("");
            }}
            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3"
          >
            <option value="">Choose {cleanDisplayText(option.label)}</option>

            {option.choices.map((choice) => (
              <option key={choice.value} value={choice.value}>
                {cleanDisplayText(choice.label)}
                {choice.priceAdjustment > 0
                  ? ` (+₹${choice.priceAdjustment})`
                  : ""}
              </option>
            ))}
          </select>
        </div>
      ))}

     {/* Quantity */}
<div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <label
          htmlFor="product-quantity"
          className="mb-2 block font-semibold text-gray-800"
        >
          Select Quantity
        </label>

        <select
          id="product-quantity"
          value={quantity}
          onChange={(event) => {
            setQuantity(Number(event.target.value));
            setMessage("");
          }}
          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3"
        >
          {[1, 10, 25, 50, 100, ...quantityPricing.map((tier) => tier.quantity)]
  .filter((value, index, values) =>
    value <= product.stockQuantity && values.indexOf(value) === index
  )
  .sort((a, b) => a - b)
  .map((value) => (
    <option key={value} value={value}>
      {value} units
    </option>
  ))}
        </select>
      </div>

      {/* Price */}
      <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5 shadow-sm">
        <p className="text-sm text-gray-600">Price per unit</p>
        <p className="text-2xl font-bold text-gray-900">
          ₹{currentPrice.toFixed(2)}
        </p>

        <p className="mt-2 text-sm text-gray-600">
          Quantity: {quantity} units
        </p>

        <div className="mt-3 border-t border-blue-200 pt-3">
          <p className="text-sm font-medium text-gray-700">Total price</p>
          <p className="text-2xl font-bold text-blue-700">
            ₹{totalPrice.toFixed(2)}
          </p>
        </div>

        {selectedTier && (
          <p className="mt-2 text-sm text-green-700">
            Bulk pricing applied!
          </p>
        )}
      </div>

      {/* Start Designing */}
      <button
        type="button"
        disabled={product.stockQuantity <= 0 || quantity > product.stockQuantity}
        onClick={handleStartDesigning}
      className="w-full rounded-xl bg-blue-700 px-8 py-4 font-bold text-white shadow-md transition duration-200 hover:-translate-y-0.5 hover:bg-blue-800 hover:shadow-lg"
      >
        Start Designing
      </button>

      <button
  type="button"
  onClick={() => {
    const missingOption = customizationOptions.find(
      (option) => option.required && !selectedOptions[option.key]
    );

    if (missingOption) {
      setMessage(`Please select ${cleanDisplayText(missingOption.label)}.`);
      return;
    }

    const params = new URLSearchParams({
      product: product.slug,
      options: JSON.stringify(selectedOptions),
      quantity: String(quantity),
    });

    router.push(`/products/${product.slug}/templates?${params.toString()}`);
  }}
  className="w-full rounded-xl border-2 border-blue-700 bg-white px-8 py-4 font-bold text-blue-700 transition duration-200 hover:bg-blue-50"
>
  Browse Designs
</button>

      {/* Add to Cart */}
     <button
  type="button"
  disabled={product.stockQuantity <= 0 || quantity > product.stockQuantity}
  onClick={handleAddToCart}
className="w-full rounded-xl bg-green-600 px-8 py-4 font-bold text-white shadow-md transition duration-200 hover:-translate-y-0.5 hover:bg-green-700 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50"
>
 Add to Cart
</button>

{message && (
  message.includes("added") ? (
    <div className="rounded-xl border border-green-200 bg-green-50 p-4">
      <p className="mb-3 font-semibold text-green-700">
        &#10003; Product added to your cart!
      </p>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/cart"
          className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700"
        >
          View Cart
        </Link>

        <Link
          href="/"
          className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 font-semibold text-gray-700 hover:bg-gray-100"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  ) : (
    <p className="text-sm font-medium text-red-600">
      {message}
    </p>
  )
)}
    </div>
  );
}

