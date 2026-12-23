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
