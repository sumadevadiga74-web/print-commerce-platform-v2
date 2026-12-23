export function getCartStorageKey(): string {
  if (typeof window === "undefined") {
    return "cart:guest";
  }

  try {
    const user = JSON.parse(localStorage.getItem("user") || "null");
    const userId = user?.id;

    if (typeof userId === "string" && userId.trim()) {
      return `cart:${userId}`;
    }
  } catch {
    // Invalid user data: use the guest cart.
  }

  return "cart:guest";
}

export function notifyCartUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("cart:updated"));
  }
}

export function notifyAuthUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("auth:updated"));
  }
}
