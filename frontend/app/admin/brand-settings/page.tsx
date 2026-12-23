"use client";

import { useEffect, useState } from "react";

import { API_URL } from "@/lib/api";
import { cleanDisplayText } from "@/lib/displayText";

type BrandSettings = {
  brandName: string;
  logoUrl: string;
  faviconUrl: string;
  tagline: string;
  email: string;
  phone: string;
  primaryColor: string;
  secondaryColor: string;
  currency: string;
};

const defaultSettings: BrandSettings = {
  brandName: "Print Commerce",
  logoUrl: "",
  faviconUrl: "",
  tagline: "",
  email: "",
  phone: "",
  primaryColor: "#2563EB",
  secondaryColor: "#1E293B",
  currency: "INR",
};

export default function BrandSettingsPage() {
  const [settings, setSettings] =
    useState<BrandSettings>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const getToken = () => localStorage.getItem("authToken");

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const token = getToken();

        if (!token) {
          throw new Error("Please log in as admin.");
        }

        const response = await fetch(API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            query: `
              query {
                brandSettings {
                  brandName
                  logoUrl
                  faviconUrl
                  tagline
                  email
                  phone
                  primaryColor
                  secondaryColor
                  currency
                }
              }
            `,
          }),
        });

        const result = await response.json();

        if (result.errors) {
          throw new Error(result.errors[0].message);
        }

        if (result.data.brandSettings) {
          const loadedSettings = result.data.brandSettings;
          setSettings({
            ...defaultSettings,
            ...loadedSettings,
            brandName: cleanDisplayText(loadedSettings.brandName),
            tagline: cleanDisplayText(loadedSettings.tagline),
          });
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load brand settings."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, []);

  const handleChange = (
    field: keyof BrandSettings,
    value: string
  ) => {
    setSettings((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    try {
      setSaving(true);
      setMessage("");
      setError("");

      const token = getToken();

      if (!token) {
        throw new Error("Please log in as admin.");
      }

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          query: `
            mutation UpdateBrandSettings(
              $input: UpdateBrandSettingsInput!
            ) {
              updateBrandSettings(input: $input) {
                brandName
                logoUrl
                faviconUrl
                tagline
                email
                phone
                primaryColor
                secondaryColor
                currency
              }
            }
          `,
          variables: {
            input: settings,
          },
        }),
      });

      const result = await response.json();

      if (result.errors) {
        throw new Error(result.errors[0].message);
      }

      const savedSettings = result.data.updateBrandSettings;
      setSettings({
        ...defaultSettings,
        ...savedSettings,
        brandName: cleanDisplayText(savedSettings.brandName),
        tagline: cleanDisplayText(savedSettings.tagline),
      });

      setMessage("Brand settings saved successfully!");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save brand settings."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 p-8">
        <p className="text-gray-600">Loading brand settings...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-3xl font-bold text-gray-900">
          Brand Settings
        </h1>

        <p className="mt-2 text-gray-500">
          Manage your website identity and branding.
        </p>

        {message && (
          <div className="mt-6 rounded-lg border border-green-200 bg-green-50 p-4 text-green-700">
            {message}
          </div>
        )}

        {error && (
          <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        <form
          onSubmit={handleSave}
          className="mt-8 space-y-8 rounded-xl border bg-white p-6 shadow-sm md:p-8"
        >
          <section>
            <h2 className="mb-5 text-lg font-semibold text-gray-900">
              Basic Information
            </h2>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Brand Name *
                </label>
                <input
                  required
                  value={settings.brandName}
                  onChange={(e) =>
                    handleChange("brandName", e.target.value)
                  }
                  className="w-full rounded-lg border p-3 text-gray-900"
                  placeholder="Your brand name"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Tagline
                </label>
                <input
                  value={settings.tagline}
                  onChange={(e) =>
                    handleChange("tagline", e.target.value)
                  }
                  className="w-full rounded-lg border p-3 text-gray-900"
                  placeholder="Your brand tagline"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Contact Email
                </label>
                <input
                  type="email"
                  value={settings.email}
                  onChange={(e) =>
                    handleChange("email", e.target.value)
                  }
                  className="w-full rounded-lg border p-3 text-gray-900"
                  placeholder="support@example.com"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Contact Phone
                </label>
                <input
                  value={settings.phone}
                  onChange={(e) =>
                    handleChange("phone", e.target.value)
                  }
                  className="w-full rounded-lg border p-3 text-gray-900"
                  placeholder="Enter contact number"
                />
              </div>
            </div>
          </section>

          <hr />

          <section>
            <h2 className="mb-5 text-lg font-semibold text-gray-900">
              Brand Images
            </h2>

            <div className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Logo Image URL
                </label>
                <input
                  value={settings.logoUrl}
                  onChange={(e) =>
                    handleChange("logoUrl", e.target.value)
                  }
                  className="w-full rounded-lg border p-3 text-gray-900"
                  placeholder="https://example.com/logo.png"
                />

                {settings.logoUrl && (
                  <img
                    src={settings.logoUrl}
                    alt="Brand logo preview"
                    className="mt-3 h-20 max-w-48 rounded border object-contain p-2"
                  />
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Favicon Image URL
                </label>
                <input
                  value={settings.faviconUrl}
                  onChange={(e) =>
                    handleChange("faviconUrl", e.target.value)
                  }
                  className="w-full rounded-lg border p-3 text-gray-900"
                  placeholder="https://example.com/favicon.ico"
                />
              </div>
            </div>
          </section>

          <hr />

          <section>
            <h2 className="mb-5 text-lg font-semibold text-gray-900">
              Brand Colours
            </h2>

            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Primary Colour
                </label>

                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={settings.primaryColor}
                    onChange={(e) =>
                      handleChange("primaryColor", e.target.value)
                    }
                    className="h-12 w-16 cursor-pointer"
                  />
                  <span className="text-sm text-gray-600">
                    {settings.primaryColor}
                  </span>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Secondary Colour
                </label>

                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={settings.secondaryColor}
                    onChange={(e) =>
                      handleChange("secondaryColor", e.target.value)
                    }
                    className="h-12 w-16 cursor-pointer"
                  />
                  <span className="text-sm text-gray-600">
                    {settings.secondaryColor}
                  </span>
                </div>
              </div>
            </div>
          </section>

          <hr />

          <section>
            <h2 className="mb-3 text-lg font-semibold text-gray-900">
              Currency
            </h2>

            <select
              value={settings.currency}
              onChange={(e) =>
                handleChange("currency", e.target.value)
              }
              className="w-full rounded-lg border bg-white p-3 text-gray-900 md:max-w-xs"
            >
              <option value="INR">INR - Indian Rupee</option>
              <option value="USD">USD - US Dollar</option>
              <option value="EUR">EUR - Euro</option>
              <option value="GBP">GBP - British Pound</option>
            </select>
          </section>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 md:w-auto"
          >
            {saving ? "Saving..." : "Save Brand Settings"}
          </button>
        </form>
      </div>
    </main>
  );
}
