
"use client";

import { getCartStorageKey, notifyCartUpdated } from "../lib/cartStorage";
import { cleanDisplayText } from "../lib/displayText";

type AddToCartButtonProps = {
  product: {
    id: string;
    name: string;
    slug: string;
    basePrice: number;
    images: { url: string; alt?: string }[];
  };
};

export default function AddToCartButton({
  product,
}: AddToCartButtonProps) {
  function handleAddToCart() {
    try {
      const savedCart = localStorage.getItem(getCartStorageKey());
      const cart = savedCart ? JSON.parse(savedCart) : [];

      if (!Array.isArray(cart)) {
        throw new Error("Invalid cart data");
      }

      const existingItem = cart.find(
        (item: { productId: string }) =>
          item.productId === product.id
      );

      if (existingItem) {
        existingItem.quantity += 1;
      } else {
        cart.push({
          productId: product.id,
          name: product.name,
          slug: product.slug,
          price: product.basePrice,
          image: product.images?.[0]?.url || "",
          quantity: 1,
        });
      }

      localStorage.setItem(getCartStorageKey(), JSON.stringify(cart));
      notifyCartUpdated();

      alert(`${cleanDisplayText(product.name)} added to cart!`);
    } catch (error) {
      console.error("Unable to add product to cart:", error);
      alert("Unable to add this product. Please try again.");
    }
  }

  return (
    <button
      type="button"
      onClick={handleAddToCart}
      className="mt-4 w-full rounded-xl border-2 border-blue-600 px-8 py-4 font-semibold text-blue-600 transition hover:bg-blue-50"
    >
      🛒 Add to Cart
    </button>
  );
}
