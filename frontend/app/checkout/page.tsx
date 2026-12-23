
"use client";

import { getCartStorageKey, notifyCartUpdated } from "../../lib/cartStorage";
import { cleanDisplayText } from "../../lib/displayText";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type CartItem = {
  cartItemId?: string;
  productId: string;
  name: string;
  slug: string;
  price: number;
  image?: string;
  quantity: number;
  selectedOptions?: Record<string, string>;
  selectedOptionDisplay?: Array<{ key: string; label: string; value: string }>;
  designId?: string;
  designPreviewUrl?: string;
};

type CreatedOrder = {
  id: string;
  orderNumber: string;
  totalAmount: number;
  orderStatus: string;
};

export default function CheckoutPage() {
  const router = useRouter();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const [createdOrder, setCreatedOrder] =
    useState<CreatedOrder | null>(null);

  const [orderAddress, setOrderAddress] = useState("");

  const [paymentMethod, setPaymentMethod] =
    useState<"cod" | "online">("cod");

  const [onlinePaymentType, setOnlinePaymentType] = useState<
    "upi" | "card" | "netbanking"
  >("upi");

  const [upiApp, setUpiApp] = useState("Google Pay");
  const [cardType, setCardType] = useState("Credit Card");
  const [selectedBank, setSelectedBank] =
    useState("State Bank of India");

  const [upiId, setUpiId] = useState("");

  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
  });

  useEffect(() => {
    const token = localStorage.getItem("authToken");

    if (!token) {
      router.replace("/login?redirect=/checkout");
      return;
    }

    try {
      const savedCart = localStorage.getItem(getCartStorageKey());

      if (savedCart) {
        const items = JSON.parse(savedCart);

        if (Array.isArray(items)) {
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setCart(
            items.map((item: CartItem) => ({
              ...item,
              selectedOptions: item.selectedOptions || {},
              cartItemId:
                item.cartItemId ||
                `${item.productId}-${JSON.stringify(
                  item.selectedOptions || {}
                )}`,
            }))
          );
        }
      }
    } catch {
      setCart([]);
    }

    setLoaded(true);
  }, [router]);

  const subtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  function handleChange(
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setMessage("");

    if (paymentMethod === "online") {
      setMessage(
        "Online payment is not activated yet. Please select Cash on Delivery to place your order."
      );
      return;
    }

    if (cart.length === 0) {
      setMessage("Your cart is empty.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(form.phone)) {
      setMessage(
        "Please enter a valid 10-digit Indian mobile number."
      );
      return;
    }

    if (!/^\d{6}$/.test(form.pincode)) {
      setMessage("Please enter a valid 6-digit PIN code.");
      return;
    }

    const token = localStorage.getItem("authToken");

    if (!token) {
      router.replace("/login?redirect=/checkout");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        process.env.NEXT_PUBLIC_API_URL ||
          "http://localhost:4200/graphql",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            query: `
              mutation CreateOrder(
                $items: [CreateOrderItemInput!]!
                $shippingAddress: ShippingAddressInput!
                $paymentMethod: PaymentMethod!
              ) {
                createOrder(
                  items: $items
                  shippingAddress: $shippingAddress
                  paymentMethod: $paymentMethod
                ) {
                  id
                  orderNumber
                  totalAmount
                  orderStatus
                }
              }
            `,
            variables: {
              items: cart.map((item) => ({
                productId: item.productId,
                designId: item.designId || null,
                quantity: item.quantity,
                selectedOptions: Object.entries(
                  item.selectedOptions || {}
                ).map(([key, value]) => ({
                  key,
                  value,
                })),
              })),

              shippingAddress: {
                name: form.fullName.trim(),
                phone: form.phone.trim(),
                addressLine: form.address.trim(),
                city: form.city.trim(),
                state: form.state.trim(),
                postalCode: form.pincode.trim(),
                country: "India",
              },

              paymentMethod: "cod",
            },
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || result.errors?.length) {
        throw new Error(
          result.errors?.[0]?.message ||
            "Unable to place your order."
        );
      }

      const order = result.data?.createOrder;

      if (!order) {
        throw new Error(
          "Order confirmation was not received."
        );
      }

      localStorage.removeItem(getCartStorageKey());
      setCart([]);
      notifyCartUpdated();

      setOrderAddress(
        `${form.fullName}, ${form.address}, ${form.city}, ${form.state} - ${form.pincode}`
      );

      setCreatedOrder(order);
      setMessage("Your order has been placed successfully!");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  if (!loaded) {
    return (
      <p className="p-10 text-center">
        Loading checkout...
      </p>
    );
  }

  if (createdOrder) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="w-full max-w-lg rounded-2xl bg-white p-8 text-center shadow-sm">
          <div className="text-5xl">✓</div>

          <h1 className="mt-4 text-2xl font-bold text-green-700">
            Order Placed Successfully!
          </h1>

          <p className="mt-3 text-gray-600">
            Thank you for shopping with us.
          </p>

          <div className="mt-6 rounded-lg bg-gray-50 p-5 text-left">
            <p className="text-sm text-gray-500">
              Order Number
            </p>

            <p className="mt-1 font-bold">
              {createdOrder.orderNumber}
            </p>

            <p className="mt-4 text-sm text-gray-500">
              Delivery Address
            </p>

            <p className="mt-1 text-sm font-medium text-gray-800">
              {orderAddress}
            </p>

            <p className="mt-4 text-sm text-gray-500">
              Total Amount
            </p>

            <p className="mt-1 text-xl font-bold">
              ₹{createdOrder.totalAmount.toFixed(2)}
            </p>

            <p className="mt-3 text-sm text-gray-500">
              Payment: Cash on Delivery
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Status: {createdOrder.orderStatus}
            </p>
          </div>

          <Link
            href="/"
            className="mt-6 inline-block rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white hover:bg-blue-800"
          >
            Continue Shopping
          </Link>
        </div>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="min-h-screen bg-gray-50 p-10 text-center">
        <h1 className="text-2xl font-bold">
          Your cart is empty
        </h1>

        <Link
          href="/#products"
          className="mt-5 inline-block text-blue-700 underline"
        >
          Continue Shopping
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="border-b bg-white px-6 py-5">
        <Link href="/cart" className="font-bold text-blue-700">
          ← Back to Cart
        </Link>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-12">
        <h1 className="mb-8 text-3xl font-bold text-gray-900">
          Checkout
        </h1>

        <div className="grid gap-8 md:grid-cols-3">
          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-xl bg-white p-6 shadow-sm md:col-span-2"
          >
            <h2 className="text-xl font-bold">
              Delivery Information
            </h2>

            {[
              {
                name: "fullName",
                label: "Full Name",
                type: "text",
              },
              {
                name: "phone",
                label: "Mobile Number",
                type: "tel",
              },
              {
                name: "city",
                label: "City",
                type: "text",
              },
              {
                name: "state",
                label: "State",
                type: "text",
              },
              {
                name: "pincode",
                label: "PIN Code",
                type: "text",
              },
            ].map((field) => (
              <div key={field.name}>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {field.label}
                </label>

                <input
                  name={field.name}
                  type={field.type}
                  value={form[field.name as keyof typeof form]}
                  onChange={handleChange}
                  maxLength={
                    field.name === "phone"
                      ? 10
                      : field.name === "pincode"
                      ? 6
                      : undefined
                  }
                  inputMode={
                    field.name === "phone" ||
                    field.name === "pincode"
                      ? "numeric"
                      : undefined
                  }
                  required
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-600"
                />
              </div>
            ))}

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Full Delivery Address
              </label>

              <textarea
                name="address"
                value={form.address}
                onChange={handleChange}
                required
                rows={4}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-600"
              />
            </div>

            {/* PAYMENT METHOD */}

            <div className="rounded-xl border border-gray-200 p-5">
              <h3 className="text-lg font-bold text-gray-900">
                Payment Method
              </h3>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border p-4 ${
                    paymentMethod === "cod"
                      ? "border-blue-600 bg-blue-50"
                      : "border-gray-200"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === "cod"}
                    onChange={() => setPaymentMethod("cod")}
                  />

                  <div>
                    <p className="font-semibold">
                      Cash on Delivery
                    </p>

                    <p className="text-xs text-gray-500">
                      Pay when delivered
                    </p>
                  </div>
                </label>

                <label
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border p-4 ${
                    paymentMethod === "online"
                      ? "border-blue-600 bg-blue-50"
                      : "border-gray-200"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === "online"}
                    onChange={() => setPaymentMethod("online")}
                  />

                  <div>
                    <p className="font-semibold">
                      Online Payment
                    </p>

                    <p className="text-xs text-gray-500">
                      UPI, Cards, Net Banking
                    </p>
                  </div>
                </label>
              </div>

              {paymentMethod === "online" && (
                <div className="mt-5 rounded-lg border border-gray-200 p-4">
                  <h4 className="font-semibold">
                    Choose Payment Type
                  </h4>

                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {[
                      { id: "upi", label: "UPI" },
                      { id: "card", label: "Cards" },
                      {
                        id: "netbanking",
                        label: "Net Banking",
                      },
                    ].map((method) => (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() =>
                          setOnlinePaymentType(
                            method.id as
                              | "upi"
                              | "card"
                              | "netbanking"
                          )
                        }
                        className={`rounded-lg border px-2 py-3 text-sm font-semibold ${
                          onlinePaymentType === method.id
                            ? "border-blue-600 bg-blue-50 text-blue-700"
                            : "border-gray-200"
                        }`}
                      >
                        {method.label}
                      </button>
                    ))}
                  </div>

                  {/* UPI OPTIONS */}

                  {onlinePaymentType === "upi" && (
                    <div className="mt-5">
                      <h4 className="mb-3 font-semibold">
                        Select UPI App
                      </h4>

                      <div className="grid grid-cols-2 gap-3">
                        {[
                          "Google Pay",
                          "PhonePe",
                          "Paytm",
                          "Other UPI ID",
                        ].map((app) => (
                          <button
                            key={app}
                            type="button"
                            onClick={() => setUpiApp(app)}
                            className={`rounded-lg border p-4 text-sm font-semibold ${
                              upiApp === app
                                ? "border-blue-600 bg-blue-50 text-blue-700"
                                : "border-gray-200 hover:border-blue-400"
                            }`}
                          >
                            {app} {upiApp === app && "✓"}
                          </button>
                        ))}
                      </div>

                      {upiApp === "Other UPI ID" && (
                        <input
                          type="text"
                          value={upiId}
                          onChange={(e) =>
                            setUpiId(e.target.value)
                          }
                          placeholder="Enter your UPI ID"
                          className="mt-4 w-full rounded-lg border border-gray-300 px-4 py-3"
                        />
                      )}
                    </div>
                  )}

                  {/* CARD OPTIONS */}

                  {onlinePaymentType === "card" && (
                    <div className="mt-5">
                      <h4 className="mb-3 font-semibold">
                        Select Card Type
                      </h4>

                      <div className="grid grid-cols-2 gap-3">
                        {["Credit Card", "Debit Card"].map(
                          (card) => (
                            <button
                              key={card}
                              type="button"
                              onClick={() =>
                                setCardType(card)
                              }
                              className={`rounded-lg border p-4 text-sm font-semibold ${
                                cardType === card
                                  ? "border-blue-600 bg-blue-50 text-blue-700"
                                  : "border-gray-200"
                              }`}
                            >
                              {card}{" "}
                              {cardType === card && "✓"}
                            </button>
                          )
                        )}
                      </div>

                      <p className="mt-3 text-sm text-gray-500">
                        Card details will be entered through a
                        secure payment gateway.
                      </p>
                    </div>
                  )}

                  {/* NET BANKING OPTIONS */}

                  {onlinePaymentType === "netbanking" && (
                    <div className="mt-5">
                      <label className="mb-2 block font-semibold">
                        Select Your Bank
                      </label>

                      <select
                        value={selectedBank}
                        onChange={(e) =>
                          setSelectedBank(e.target.value)
                        }
                        className="w-full rounded-lg border border-gray-300 px-4 py-3"
                      >
                        <option>State Bank of India</option>
                        <option>HDFC Bank</option>
                        <option>ICICI Bank</option>
                        <option>Axis Bank</option>
                        <option>Kotak Mahindra Bank</option>
                        <option>Punjab National Bank</option>
                        <option>Bank of Baroda</option>
                        <option>Canara Bank</option>
                        <option>Union Bank of India</option>
                      </select>
                    </div>
                  )}

                  <p className="mt-5 rounded-lg bg-orange-50 p-3 text-sm text-orange-800">
                    Online payment is not activated yet. These
                    payment options are currently for display
                    and selection only.
                  </p>
                </div>
              )}
            </div>

            {message && (
              <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || cart.length === 0}
              className="w-full rounded-lg bg-blue-700 px-6 py-4 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Placing Order..." : "Place Order"}
            </button>
          </form>

          {/* ORDER SUMMARY */}

          <aside className="h-fit rounded-xl bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold">
              Order Summary
            </h2>

            <div className="mt-5 space-y-5">
              {cart.map((item, index) => (
                <div
                  key={
                    item.cartItemId ||
                    `${item.productId}-${index}`
                  }
                  className="border-b border-gray-100 pb-4 text-sm"
                >
                  <div className="flex justify-between gap-3">
                    <span className="font-medium text-gray-700">
                      {cleanDisplayText(item.name)} × {item.quantity}
                    </span>

                    <span className="font-semibold">
                      ₹
                      {(
                        item.price * item.quantity
                      ).toFixed(2)}
                    </span>
                  </div>

                  {item.designPreviewUrl && (
                    <div className="mt-3">
                      <p className="mb-2 text-xs font-semibold text-gray-600">
                        Your Design Preview
                      </p>

                      <img
                        src={item.designPreviewUrl}
                        alt={`${cleanDisplayText(item.name)} design preview`}
                        className="h-24 w-40 rounded-lg border object-contain"
                      />
                    </div>
                  )}

                  {(item.selectedOptionDisplay?.length
                    ? item.selectedOptionDisplay
                    : Object.entries(item.selectedOptions || {}).map(
                        ([key, value]) => ({
                          key,
                          label: key,
                          value,
                        })
                      )
                  ).map((option) => (
                    <p
                      key={option.key}
                      className="mt-2 text-xs text-gray-500"
                    >
                      {cleanDisplayText(option.label)}: {cleanDisplayText(option.value)}
                    </p>
                  ))}
                </div>
              ))}
            </div>

            <div className="mt-6 border-t pt-5">
              <div className="flex justify-between text-lg font-bold">
                <span>Subtotal</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>

              <p className="mt-3 text-sm text-gray-500">
                Shipping is currently free.
              </p>

              <p className="mt-1 text-xs text-gray-500">
                Final product prices are verified by the server
                when you place your order.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
