
import mongoose from "mongoose";

const brandSettingsSchema = new mongoose.Schema(
  {
    brandName: {
      type: String,
      required: true,
      default: "Print Commerce",
      trim: true,
    },

    logoUrl: {
      type: String,
      default: "",
    },

    faviconUrl: {
      type: String,
      default: "",
    },

    tagline: {
      type: String,
      default: "Create. Customize. Print.",
    },

    email: {
      type: String,
      default: "",
    },

    phone: {
      type: String,
      default: "",
    },

    primaryColor: {
      type: String,
      default: "#2563eb",
    },

    secondaryColor: {
      type: String,
      default: "#111827",
    },

    currency: {
      type: String,
      default: "INR",
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const BrandSettings =
  mongoose.models.BrandSettings ||
  mongoose.model("BrandSettings", brandSettingsSchema);

export default BrandSettings;
