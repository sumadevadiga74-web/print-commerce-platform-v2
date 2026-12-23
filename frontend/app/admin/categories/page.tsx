
"use client";

import { cleanDisplayText } from "@/lib/displayText";

import { useEffect, useState } from "react";

import { API_URL, UPLOAD_IMAGE_URL } from "@/lib/api";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  displayOrder: number;
  isActive: boolean;
};

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [editingId, setEditingId] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [displayOrder, setDisplayOrder] = useState("0");

  const graphqlRequest = async (query: string, variables = {}) => {
    const token = localStorage.getItem("authToken");

    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ query, variables }),
    });

    const result = await response.json();

    if (!response.ok || result.errors) {
      throw new Error(result.errors?.[0]?.message || "Request failed");
    }

    return result.data;
  };

  const loadCategories = async () => {
    setLoading(true);
    setMessage("");

    try {
      const data = await graphqlRequest(`
        query {
          categories {
            id
            name
            slug
            description
            image
            displayOrder
            isActive
          }
        }
      `);

      setCategories(data.categories);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to load categories"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadCategories();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetForm = () => {
    setEditingId("");
    setName("");
    setDescription("");
    setImage("");
    setImageFile(null);
    setImagePreview("");
    setDisplayOrder("0");
  };

  const handleEdit = (category: Category) => {
    setEditingId(category.id);
    setName(cleanDisplayText(category.name));
    setDescription(cleanDisplayText(category.description || ""));
    setImage(category.image || "");
    setImageFile(null);
    setImagePreview(category.image || "");
    setDisplayOrder(String(category.displayOrder ?? 0));

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      let finalImage = image.trim();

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
          throw new Error(uploadResult.message || "Image upload failed.");
        }

        finalImage = uploadResult.imageUrl;
      }

      const input = {
        name: name.trim(),
        description,
        image: finalImage,
        displayOrder: Number(displayOrder),
      };

      if (!input.name || !Number.isInteger(input.displayOrder)) {
        throw new Error("Enter a valid category name and display order.");
      }

      if (editingId) {
        await graphqlRequest(
          `mutation UpdateCategory($id: ID!, $input: UpdateCategoryInput!) {
            updateCategory(id: $id, input: $input) {
              id
              name
            }
          }`,
          { id: editingId, input }
        );

        setMessage("Category updated successfully!");
      } else {
        await graphqlRequest(
          `mutation CreateCategory($input: CreateCategoryInput!) {
            createCategory(input: $input) {
              id
              name
            }
          }`,
          { input }
        );

        setMessage("Category added successfully!");
      }

      resetForm();
      await loadCategories();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to save category"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (
      !window.confirm(
        "Are you sure you want to deactivate this category?"
      )
    ) {
      return;
    }

    setMessage("");

    try {
      await graphqlRequest(
        `mutation DeleteCategory($id: ID!) {
          deleteCategory(id: $id) {
            id
          }
        }`,
        { id }
      );

      setMessage("Category deactivated successfully!");
      await loadCategories();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to deactivate category"
      );
    }
  };

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Categories Management
            </h1>
            <p className="mt-2 text-slate-600">
              Add and manage your product categories.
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
            {editingId ? "Edit Category" : "Add New Category"}
          </h2>

          <form onSubmit={handleSave} className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block font-medium">Category Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border p-3"
                placeholder="Example: Posters"
              />
            </div>

            <div>
              <label className="mb-2 block font-medium">Display Order</label>
              <input
                type="number"
                step="1"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
                className="w-full rounded-lg border p-3"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block font-medium">Image URL (optional)</label>
              <input
                type="url"
                value={image}
                onChange={(e) => {
                  setImage(e.target.value);
                  if (!imageFile) setImagePreview(e.target.value);
                }}
                className="w-full rounded-lg border p-3"
                placeholder="https://example.com/image.jpg"
              />
              <label className="mb-2 mt-4 block font-medium">Upload Category Image</label>
              <p className="mb-2 text-sm text-gray-500">JPG, PNG or WEBP. Maximum size: 5 MB.</p>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  if (file && file.size > 5 * 1024 * 1024) {
                    setMessage("Image must be 5 MB or smaller.");
                    e.target.value = "";
                    setImageFile(null);
                    return;
                  }
                  setImageFile(file);
                  setImagePreview(file ? URL.createObjectURL(file) : image);
                  setMessage("");
                }}
                className="w-full rounded-lg border p-3"
              />
              {imagePreview && (
                <img src={imagePreview} alt="Category preview" className="mt-3 h-40 w-full rounded-lg object-cover" />
              )}
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block font-medium">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border p-3"
                rows={3}
                placeholder="Describe this category..."
              />
            </div>

            <div className="flex flex-wrap gap-3 md:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Category"
                    : "Add Category"}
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
          <h2 className="mb-5 text-xl font-bold">All Active Categories</h2>

          {loading ? (
            <p>Loading categories...</p>
          ) : categories.length === 0 ? (
            <p className="text-slate-500">No active categories found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b text-sm text-slate-500">
                    <th className="p-3">Category</th>
                    <th className="p-3">Slug</th>
                    <th className="p-3">Display Order</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {categories.map((category) => (
                    <tr key={category.id} className="border-b">
                      <td className="p-3 font-medium">{cleanDisplayText(category.name)}</td>
                      <td className="p-3">{category.slug}</td>
                      <td className="p-3">{category.displayOrder}</td>
                      <td className="p-3">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEdit(category)}
                            className="rounded bg-blue-100 px-3 py-2 text-sm text-blue-700"
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => handleDelete(category.id)}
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





