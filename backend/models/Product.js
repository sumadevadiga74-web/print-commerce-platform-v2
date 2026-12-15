
import mongoose from "mongoose";

const customizationChoiceSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      required: true,
      trim: true,
    },

    value: {
      type: String,
      required: true,
      trim: true,
    },

    priceAdjustment: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { _id: false }
);

const customizationOptionSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      trim: true,
    },

    label: {
      type: String,
      required: true,
      trim: true,
    },

    required: {
      type: Boolean,
      default: true,
    },

    choices: {
      type: [customizationChoiceSchema],
      default: [],
    },
  },
  { _id: false }
);

const quantityPricingSchema = new mongoose.Schema(
  {
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },

    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    description: {
      type: String,
      default: "",
    },

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },

    images: [
      {
        url: {
          type: String,
          required: true,
        },
        alt: {
          type: String,
          default: "",
        },
      },
    ],

    basePrice: {
      type: Number,
      required: true,
      min: 0,
    },

    isCustomizable: {
      type: Boolean,
      default: true,
    },

    customizationOptions: {
      type: [customizationOptionSchema],
      default: [],
    },

    quantityPricing: {
      type: [quantityPricingSchema],
      default: [],
    },
stockQuantity: {
  type: Number,
  default: 0,
  min: 0,
},

lowStockThreshold: {
  type: Number,
  default: 10,
  min: 0,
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

const Product =
  mongoose.models.Product ||
  mongoose.model("Product", productSchema);

export default Product;
