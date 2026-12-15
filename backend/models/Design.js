
import mongoose from "mongoose";

const designSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },

    designName: {
      type: String,
      required: true,
      trim: true,
      default: "My Design",
    },

    canvas: {
      width: {
        type: Number,
        required: true,
        min: 1,
      },
      height: {
        type: Number,
        required: true,
        min: 1,
      },
      unit: {
        type: String,
        enum: ["mm", "cm", "inch", "px"],
        default: "mm",
      },
    },

    editorData: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    previewImageUrl: {
      type: String,
      default: "",
    },

    printFileUrl: {
      type: String,
      default: "",
    },

    // Customer's selected product customizations
    selectedOptions: {
      type: Map,
      of: String,
      default: {},
    },

    // Customer's selected quantity
    quantity: {
      type: Number,
      default: 1,
      min: 1,
    },

    printSettings: {
      dpi: {
        type: Number,
        default: 300,
        min: 72,
      },
      bleed: {
        type: Number,
        default: 3,
        min: 0,
      },
      safeMargin: {
        type: Number,
        default: 3,
        min: 0,
      },
    },

    status: {
      type: String,
      enum: ["draft", "completed", "approved", "rejected"],
      default: "draft",
    },
  },
  {
    timestamps: true,
  }
);

const Design =
  mongoose.models.Design ||
  mongoose.model("Design", designSchema);

export default Design;
