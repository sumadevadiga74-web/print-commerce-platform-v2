
"use client";

import { useEffect, useState } from "react";

import { API_URL, UPLOAD_IMAGE_URL } from "@/lib/api";
import { cleanDisplayText } from "@/lib/displayText";

type Category = {
  id: string;
  name: string;
};

type Choice = {
  label: string;
  value: string;
  priceAdjustment: string;
};

type CustomizationOption = {
  key: string;
  label: string;
  required: boolean;
  choices: Choice[];
};

type QuantityTier = {
  quantity: string;
  totalPrice: string;
};

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: Category;
  images: { url: string; alt?: string }[];
  basePrice: number;
  isCustomizable: boolean;
  isActive: boolean;
  stockQuantity: number;
lowStockThreshold: number;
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
};

const PRODUCT_FIELDS = `
  id
  name
  slug
  description
  basePrice
  isCustomizable
  isActive
  stockQuantity
lowStockThreshold
  images { url alt }
  category { id name }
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
`;

const emptyChoice = (): Choice => ({
  label: "",
  value: "",
  priceAdjustment: "0",
});

const emptyOption = (): CustomizationOption => ({
  key: "",
  label: "",
  required: true,
  choices: [emptyChoice()],
});

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [editingId, setEditingId] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [basePrice, setBasePrice] = useState("199");
  const [stockQuantity, setStockQuantity] = useState("0");
const [lowStockThreshold, setLowStockThreshold] = useState("10");
  const [imageUrl, setImageUrl] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [isCustomizable, setIsCustomizable] = useState(true);

  const [customizationOptions, setCustomizationOptions] =
    useState<CustomizationOption[]>([]);

  const [quantityPricing, setQuantityPricing] =
    useState<QuantityTier[]>([]);

  const getHeaders = () => {
    const token = localStorage.getItem("authToken");

    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const graphqlRequest = async (query: string, variables = {}) => {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ query, variables }),
    });

    const result = await response.json();

    if (!response.ok || result.errors) {
      throw new Error(
        result.errors?.[0]?.message || "Request failed"
      );
    }

    return result.data;
  };

  const loadData = async () => {
    setLoading(true);
    setMessage("");

    try {
      const data = await graphqlRequest(`
        query {
          products { ${PRODUCT_FIELDS} }
          categories { id name }
        }
      `);

      setProducts(data.products);
      setCategories(data.categories);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to load data"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetForm = () => {
    setEditingId("");
    setName("");
    setDescription("");
    setCategoryId("");
    setBasePrice("199");
    setStockQuantity("0");
    setLowStockThreshold("10");
    setImageUrl("");
    setImageFile(null);
    setImagePreview("");
    setIsCustomizable(true);
    setCustomizationOptions([]);
    setQuantityPricing([]);
  };

const handleEdit = (product: Product) => {
  setEditingId(product.id);
  setName(cleanDisplayText(product.name || ""));
  setDescription(cleanDisplayText(product.description || ""));
  setCategoryId(product.category?.id || "");
  setBasePrice(String(product.basePrice ?? 0));
  setStockQuantity(String(product.stockQuantity ?? 0));
  setLowStockThreshold(String(product.lowStockThreshold ?? 10));

  const productImage = product.images?.[0]?.url || "";
  setImageUrl(productImage);
  setImageFile(null);
  setImagePreview(productImage);

  setIsCustomizable(Boolean(product.isCustomizable));

  setCustomizationOptions(
    (product.customizationOptions || []).map((option) => ({
      key: option.key || "",
      label: cleanDisplayText(option.label || ""),
      required: Boolean(option.required),
      choices: (option.choices || []).map((choice) => ({
        label: cleanDisplayText(choice.label || ""),
        value: choice.value || "",
        priceAdjustment: String(choice.priceAdjustment ?? 0),
      })),
    }))
  );

  setQuantityPricing(
    (product.quantityPricing || []).map((tier) => ({
      quantity: String(tier.quantity ?? ""),
      totalPrice: String(tier.totalPrice ?? ""),
    }))
  );

  setMessage("");
  window.scrollTo({ top: 0, behavior: "smooth" });
};

  const addOption = () => {
    setCustomizationOptions((previous) => [
      ...previous,
      emptyOption(),
    ]);
  };

  const updateOption = (
    index: number,
    field: keyof CustomizationOption,
    value: string | boolean
  ) => {
    setCustomizationOptions((previous) =>
      previous.map((option, i) =>
        i === index ? { ...option, [field]: value } : option
      )
    );
  };

  const removeOption = (index: number) => {
    setCustomizationOptions((previous) =>
      previous.filter((_, i) => i !== index)
    );
  };

  const addChoice = (optionIndex: number) => {
    setCustomizationOptions((previous) =>
      previous.map((option, i) =>
        i === optionIndex
          ? { ...option, choices: [...option.choices, emptyChoice()] }
          : option
      )
    );
  };

  const updateChoice = (
    optionIndex: number,
    choiceIndex: number,
    field: keyof Choice,
    value: string
  ) => {
    setCustomizationOptions((previous) =>
      previous.map((option, i) =>
        i === optionIndex
          ? {
              ...option,
              choices: option.choices.map((choice, j) =>
                j === choiceIndex
                  ? { ...choice, [field]: value }
                  : choice
              ),
            }
          : option
      )
    );
  };

  const removeChoice = (
    optionIndex: number,
    choiceIndex: number
  ) => {
    setCustomizationOptions((previous) =>
      previous.map((option, i) =>
        i === optionIndex
          ? {
              ...option,
              choices: option.choices.filter(
                (_, j) => j !== choiceIndex
              ),
            }
          : option
      )
    );
  };

  const addQuantityTier = () => {
    setQuantityPricing((previous) => [
      ...previous,
      { quantity: "", totalPrice: "" },
    ]);
  };

  const updateQuantityTier = (
    index: number,
    field: keyof QuantityTier,
    value: string
  ) => {
    setQuantityPricing((previous) =>
      previous.map((tier, i) =>
        i === index ? { ...tier, [field]: value } : tier
      )
    );
  };

  const removeQuantityTier = (index: number) => {
    setQuantityPricing((previous) =>
      previous.filter((_, i) => i !== index)
    );
  };

  const handleSave = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      const parsedStock = Number(stockQuantity);
      const parsedThreshold = Number(lowStockThreshold);

      if (!Number.isInteger(parsedStock) || parsedStock < 0) {
        throw new Error("Stock must be a whole number of 0 or more.");
      }

      if (!Number.isInteger(parsedThreshold) || parsedThreshold < 0) {
        throw new Error("Low-stock alert must be a whole number of 0 or more.");
      }

      if (
        !name.trim() ||
        !categoryId ||
        !Number.isFinite(Number(basePrice)) ||
        Number(basePrice) < 0
      ) {
        throw new Error("Enter a valid name, category and price.");
      }

      if (isCustomizable && customizationOptions.length === 0) {
        throw new Error("Add at least one customization option or disable customization.");
      }

      const optionKeys = new Set<string>();

      const formattedOptions = isCustomizable
        ? customizationOptions.map((option) => {
            const key = option.key.trim();
            const label = option.label.trim();

            if (!/^[a-zA-Z][a-zA-Z0-9]*$/.test(key)) {
              throw new Error("Option keys must start with a letter and contain only letters and numbers.");
            }

            if (!label || option.choices.length === 0) {
              throw new Error(
                "Every option needs a name, key and at least one choice."
              );
            }

            if (optionKeys.has(key)) {
              throw new Error("Option keys must be unique.");
            }

            optionKeys.add(key);

            const values = new Set<string>();

            const choices = option.choices.map((choice) => {
              const choiceLabel = choice.label.trim();
              const value = choice.value.trim();
              const price = Number(choice.priceAdjustment);

              if (
                !choiceLabel ||
                !value ||
                !Number.isFinite(price) ||
                price < 0
              ) {
                throw new Error(
                  `Enter valid details for every choice in ${label}.`
                );
              }

              if (values.has(value)) {
                throw new Error(
                  `Duplicate choice values in ${label}.`
                );
              }

              values.add(value);

              return {
                label: choiceLabel,
                value,
                priceAdjustment: price,
              };
            });

            return {
              key,
              label,
              required: option.required,
              choices,
            };
          })
        : [];

      const seenQuantities = new Set<number>();

      const formattedQuantityPricing = quantityPricing.map((tier) => {
        const quantity = Number(tier.quantity);
        const totalPrice = Number(tier.totalPrice);

        if (
          !Number.isInteger(quantity) ||
          quantity < 1 ||
          !Number.isFinite(totalPrice) ||
          totalPrice < 0
        ) {
          throw new Error(
            "Enter a valid quantity and total price for every tier."
          );
        }

        if (seenQuantities.has(quantity)) {
          throw new Error("Quantity tiers must be unique.");
        }

        seenQuantities.add(quantity);

        return { quantity, totalPrice };
      });

      let finalImageUrl = imageUrl.trim();

      if (imageFile) {
        const formData = new FormData();
        formData.append("image", imageFile);

        const token = localStorage.getItem("authToken");

        const uploadResponse = await fetch(
          UPLOAD_IMAGE_URL,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
            },
            body: formData,
          }
        );

        const uploadResult = await uploadResponse.json();

        if (!uploadResponse.ok) {
          throw new Error(
            uploadResult.message || "Image upload failed."
          );
        }

        finalImageUrl = uploadResult.imageUrl;
      }

      const input = {
        name,
        description,
        categoryId,
        basePrice: Number(basePrice),
        stockQuantity: Number(stockQuantity),
        lowStockThreshold: Number(lowStockThreshold),
        isCustomizable,
        
        images: finalImageUrl
          ? [{ url: finalImageUrl, alt: name }]
          : [],
        customizationOptions: formattedOptions,
        quantityPricing: formattedQuantityPricing,
      };

      if (editingId) {
        await graphqlRequest(
          `mutation UpdateProduct(
            $id: ID!,
            $input: UpdateProductInput!
          ) {
            updateProduct(id: $id, input: $input) {
              ${PRODUCT_FIELDS}
            }
          }`,
          { id: editingId, input }
        );

        setMessage("Product updated successfully!");
      } else {
        await graphqlRequest(
          `mutation CreateProduct($input: CreateProductInput!) {
            createProduct(input: $input) {
              ${PRODUCT_FIELDS}
            }
          }`,
          { input }
        );

        setMessage("Product added successfully!");
      }

      resetForm();
      setStockQuantity("0");
setLowStockThreshold("10");
      await loadData();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to save product"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (
      !window.confirm(
        "Are you sure you want to deactivate this product?"
      )
    ) {
      return;
    }

    setMessage("");

    try {
      await graphqlRequest(
        `mutation DeleteProduct($id: ID!) {
          deleteProduct(id: $id) { id }
        }`,
        { id }
      );

      setMessage("Product deactivated successfully!");
      await loadData();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to deactivate product"
      );
    }
  };

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Products Management
            </h1>
            <p className="mt-2 text-slate-600">
              Manage products, customisation options and pricing.
            </p>
          </div>

          <a
            href="/admin"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-medium"
          >
            Back to Dashboard
          </a>
        </div>

        {message && (
          <div className="mb-6 rounded-lg bg-white p-4 text-sm text-slate-800 shadow">
            {message}
          </div>
        )}

        <section className="mb-8 rounded-xl bg-white p-6 shadow">
          <h2 className="mb-5 text-xl font-bold">
            {editingId ? "Edit Product" : "Add New Product"}
          </h2>

          <form onSubmit={handleSave} className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block font-medium">
                Product Name
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border p-3"
                placeholder="Premium Business Cards"
              />
            </div>

            <div>
              <label className="mb-2 block font-medium">
                Category
              </label>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-lg border bg-white p-3"
              >
                <option value="">Select category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {cleanDisplayText(category.name)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block font-medium">
                Base Price (₹)
              </label>
              <input
                required
                type="number"
                min="0"
                step="0.01"
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                className="w-full rounded-lg border p-3"
              />
              <p className="mt-1 text-xs text-slate-500">
                Used when no quantity tier is selected.
              </p>
            </div>

            <div>
              <label className="mb-2 block font-medium">
                Upload Product Image
              </label>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;

                  if (file) {
                    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

                    if (!allowedTypes.includes(file.type)) {
                      setMessage("Only JPG, PNG and WEBP images are allowed.");
                      e.target.value = "";
                      return;
                    }
                    if (file.size > 5 * 1024 * 1024) {
                      setMessage("Image must be smaller than 5 MB.");
                      e.target.value = "";
                      return;
                    }

                    setImageFile(file);
                    setImageUrl("");
                    setImagePreview(URL.createObjectURL(file));
                    setMessage("");
                  }
                }}
                className="w-full rounded-lg border bg-white p-3"
              />

              <p className="mt-2 text-sm text-gray-500">
                JPG, PNG or WEBP. Maximum size: 5 MB.
              </p>

              {imagePreview && (
                <div className="mt-4">
                  <p className="mb-2 text-sm font-medium">
                    Image Preview
                  </p>
                  <img
                    src={imagePreview}
                    alt="Product preview"
                    className="h-40 w-40 rounded-lg border object-cover"
                  />
                </div>
              )}
            </div>

            <div>
  <label className="mb-2 block font-medium">
    Available Stock
  </label>
  <input
    type="number"
    min="0"
    step="1"
    required
    value={stockQuantity}
    onChange={(e) => setStockQuantity(e.target.value)}
    className="w-full rounded-lg border p-3"
    placeholder="Enter available stock"
  />
  <p className="mt-1 text-xs text-slate-500">
    Total units currently available.
  </p>
</div>

<div>
  <label className="mb-2 block font-medium">
    Low Stock Alert
  </label>
  <input
    type="number"
    min="0"
    step="1"
    required
    value={lowStockThreshold}
    onChange={(e) => setLowStockThreshold(e.target.value)}
    className="w-full rounded-lg border p-3"
    placeholder="10"
  />
  <p className="mt-1 text-xs text-slate-500">
    Show a warning when stock reaches this quantity.
  </p>
</div>

            <div className="md:col-span-2">
              <label className="mb-2 block font-medium">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border p-3"
                rows={3}
                placeholder="Describe your product..."
              />
            </div>

            <label className="flex items-center gap-3 md:col-span-2">
              <input
                type="checkbox"
                checked={isCustomizable}
                onChange={(e) => setIsCustomizable(e.target.checked)}
                className="h-4 w-4"
              />
              Allow customers to customize this product
            </label>

            {isCustomizable && (
              <div className="space-y-5 md:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold">
                      Customisation Options
                    </h3>
                    <p className="text-sm text-slate-500">
                      Add choices customers can select.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={addOption}
                    className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white"
                  >
                    + Add Option Group
                  </button>
                </div>

                {customizationOptions.length === 0 && (
                  <p className="rounded-lg border border-dashed p-5 text-sm text-slate-500">
                    No option groups added yet.
                  </p>
                )}

                {customizationOptions.map((option, optionIndex) => (
                  <div
                    key={optionIndex}
                    className="rounded-xl border border-slate-200 p-5"
                  >
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <h4 className="font-semibold">
                        Option Group {optionIndex + 1}
                      </h4>

                      <button
                        type="button"
                        onClick={() => removeOption(optionIndex)}
                        className="text-sm font-medium text-red-600"
                      >
                        Remove Group
                      </button>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-sm font-medium">
                          Option Name
                        </label>
                        <input
                          value={option.label}
                          onChange={(e) =>
                            updateOption(
                              optionIndex,
                              "label",
                              e.target.value
                            )
                          }
                          placeholder="Paper Type"
                          className="w-full rounded-lg border p-3"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-sm font-medium">
                          Option Key
                        </label>
                        <input
                          value={option.key}
                          onChange={(e) =>
                            updateOption(
                              optionIndex,
                              "key",
                              e.target.value
                            )
                          }
                          placeholder="paperType"
                          className="w-full rounded-lg border p-3"
                        />
                        <p className="mt-1 text-xs text-slate-500">
                          Use a unique key without spaces, e.g. paperType.
                        </p>
                      </div>
                    </div>

                    <label className="mt-4 flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={option.required}
                        onChange={(e) =>
                          updateOption(
                            optionIndex,
                            "required",
                            e.target.checked
                          )
                        }
                      />
                      Customer must select an option
                    </label>

                    <div className="mt-5 space-y-3">
                      <h5 className="font-medium">Choices</h5>

                      {option.choices.map((choice, choiceIndex) => (
                        <div
                          key={choiceIndex}
                          className="grid gap-3 rounded-lg bg-slate-50 p-3 md:grid-cols-3"
                        >
                          <input
                            value={choice.label}
                            onChange={(e) =>
                              updateChoice(
                                optionIndex,
                                choiceIndex,
                                "label",
                                e.target.value
                              )
                            }
                            placeholder="Display name"
                            className="w-full rounded-lg border p-2"
                          />

                          <input
                            value={choice.value}
                            onChange={(e) =>
                              updateChoice(
                                optionIndex,
                                choiceIndex,
                                "value",
                                e.target.value
                              )
                            }
                            placeholder="Value (e.g. premium)"
                            className="w-full rounded-lg border p-2"
                          />

                          <div className="flex gap-2">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={choice.priceAdjustment}
                              onChange={(e) =>
                                updateChoice(
                                  optionIndex,
                                  choiceIndex,
                                  "priceAdjustment",
                                  e.target.value
                                )
                              }
                              placeholder="Extra price ₹"
                              className="min-w-0 flex-1 rounded-lg border p-2"
                            />

                            <button
                              type="button"
                              onClick={() =>
                                removeChoice(optionIndex, choiceIndex)
                              }
                              className="rounded-lg border px-3 text-red-600"
                              title="Remove choice"
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() => addChoice(optionIndex)}
                        className="text-sm font-semibold text-blue-600"
                      >
                        + Add Choice
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-4 md:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold">
                    Quantity-based Pricing
                  </h3>
                  <p className="text-sm text-slate-500">
                    Set the total price for specific order quantities.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={addQuantityTier}
                  className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white"
                >
                  + Add Quantity Tier
                </button>
              </div>

              {quantityPricing.length === 0 ? (
                <p className="rounded-lg border border-dashed p-5 text-sm text-slate-500">
                  No quantity tiers added. The base price will be used.
                </p>
              ) : (
                quantityPricing.map((tier, index) => (
                  <div
                    key={index}
                    className="grid gap-3 rounded-lg bg-slate-50 p-3 md:grid-cols-3"
                  >
                    <div>
                      <label className="mb-1 block text-sm font-medium">
                        Quantity
                      </label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={tier.quantity}
                        onChange={(e) =>
                          updateQuantityTier(
                            index,
                            "quantity",
                            e.target.value
                          )
                        }
                        placeholder="100"
                        className="w-full rounded-lg border p-3"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium">
                        Total Price (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={tier.totalPrice}
                        onChange={(e) =>
                          updateQuantityTier(
                            index,
                            "totalPrice",
                            e.target.value
                          )
                        }
                        placeholder="Enter total price"
                        className="w-full rounded-lg border p-3"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => removeQuantityTier(index)}
                      className="self-end rounded-lg border border-red-200 px-4 py-3 text-red-600"
                    >
                      Remove Tier
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="flex flex-wrap gap-3 md:col-span-2">
              <button
                disabled={saving}
                type="submit"
                className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Product"
                    : "Add Product"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border px-6 py-3"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="rounded-xl bg-white p-6 shadow">
          <h2 className="mb-5 text-xl font-bold">
            All Active Products
          </h2>

          {loading ? (
            <p>Loading products...</p>
          ) : products.length === 0 ? (
            <p className="text-slate-500">
              No active products found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b text-sm text-slate-500">
                    <th className="p-3">Product</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Price</th>
                    <th className="p-3">Available Stock</th>
<th className="p-3">Stock Status</th>
                    <th className="p-3">Customizable</th>
                    <th className="p-3">Options</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {products.map((product) => (
                    <tr key={product.id} className="border-b">
                      <td className="p-3 font-medium">
                        {cleanDisplayText(product.name)}
                      </td>
                      <td className="p-3">
                        {product.category?.name || "-"}
                      </td>
                      <td className="p-3">
                        ₹{product.basePrice.toFixed(2)}
                      </td>
                      <td className="p-3 font-medium">
  {product.stockQuantity ?? 0}
</td>

<td className="p-3">
  {(product.stockQuantity ?? 0) === 0 ? (
    <span className="font-semibold text-red-600">
      Out of Stock
    </span>
  ) : (product.stockQuantity ?? 0) <=
    (product.lowStockThreshold ?? 10) ? (
    <span className="font-semibold text-orange-600">
      Low Stock
    </span>
  ) : (
    <span className="font-semibold text-green-600">
      In Stock
    </span>
  )}
</td>
                      <td className="p-3">
                        {product.isCustomizable ? "Yes" : "No"}
                      </td>
                      <td className="p-3">
                        <div><span>{product.customizationOptions?.length || 0} groups</span>{product.isCustomizable && (product.customizationOptions?.length || 0) === 0 && (<p className="mt-1 text-xs font-semibold text-red-600">Missing options</p>)}</div>
                      </td>
                      <td className="p-3">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEdit(product)}
                            className="rounded bg-blue-100 px-3 py-2 text-sm text-blue-700"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(product.id)}
                            className="rounded bg-red-100 px-3 py-2 text-sm text-red-700"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}









