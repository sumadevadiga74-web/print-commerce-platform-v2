
import mongoose from "mongoose";
import Product from "../models/Product.js";
import Category from "../models/Category.js";

const makeSlug = (value) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const requireAdmin = (context) => {
  if (!context.userId) {
    throw new Error("Please log in to continue");
  }

  if (context.userRole !== "admin") {
    throw new Error("Admin access required");
  }
};

export const productTypeDefs = /* GraphQL */ `
  type ProductImage {
    url: String!
    alt: String
  }

  input ProductImageInput {
    url: String!
    alt: String
  }

  type CustomizationChoice {
    label: String!
    value: String!
    priceAdjustment: Float!
  }

  input CustomizationChoiceInput {
    label: String!
    value: String!
    priceAdjustment: Float
  }

  type CustomizationOption {
    key: String!
    label: String!
    required: Boolean!
    choices: [CustomizationChoice!]!
  }

  input CustomizationOptionInput {
    key: String!
    label: String!
    required: Boolean
    choices: [CustomizationChoiceInput!]!
  }

  type QuantityPricing {
    quantity: Int!
    totalPrice: Float!
  }

  input QuantityPricingInput {
    quantity: Int!
    totalPrice: Float!
  }

  type Product {
    id: ID!
    name: String!
    slug: String!
    description: String
    category: Category!
    images: [ProductImage!]!
    basePrice: Float!
    isCustomizable: Boolean!
    customizationOptions: [CustomizationOption!]!
    quantityPricing: [QuantityPricing!]!
    isActive: Boolean!
    stockQuantity: Int!
lowStockThreshold: Int!
    createdAt: String
    updatedAt: String
  }

  input CreateProductInput {
    name: String!
    slug: String
    description: String
    categoryId: ID!
    images: [ProductImageInput!]
    basePrice: Float!
    isCustomizable: Boolean
    customizationOptions: [CustomizationOptionInput!]
    quantityPricing: [QuantityPricingInput!]
    stockQuantity: Int
lowStockThreshold: Int
  }

  input UpdateProductInput {
    name: String
    slug: String
    description: String
    categoryId: ID
    images: [ProductImageInput!]
    basePrice: Float
    isCustomizable: Boolean
    customizationOptions: [CustomizationOptionInput!]
    quantityPricing: [QuantityPricingInput!]
    isActive: Boolean
    stockQuantity: Int
lowStockThreshold: Int
  }

  extend type Query {
    products: [Product!]!
    product(id: ID!): Product
    productBySlug(slug: String!): Product
  }

  extend type Mutation {
    createProduct(input: CreateProductInput!): Product!
    updateProduct(id: ID!, input: UpdateProductInput!): Product!
    deleteProduct(id: ID!): Product!
  }
`;

export const productResolvers = {
  Query: {
    products: async () => {
      return Product.find({ isActive: true })
        .populate("category")
        .sort({ createdAt: -1 });
    },

    product: async (_, { id }) => {
      if (!mongoose.isValidObjectId(id)) {
        throw new Error("Invalid product ID");
      }

      return Product.findOne({
        _id: id,
        isActive: true,
      }).populate("category");
    },

    productBySlug: async (_, { slug }) => {
      return Product.findOne({
        slug,
        isActive: true,
      }).populate("category");
    },
  },

  Mutation: {
    createProduct: async (_, { input }, context) => {
      requireAdmin(context);

      const category = await Category.findOne({
        _id: input.categoryId,
        isActive: true,
      });

      if (!category) {
        throw new Error("Active category not found");
      }

      const name = input.name.trim();

      const product = await Product.create({
        name,
        slug: makeSlug(input.slug || name),
        description: input.description || "",
        category: category._id,
        images: input.images || [],
        basePrice: input.basePrice,
        isCustomizable: input.isCustomizable ?? true,
        customizationOptions: input.customizationOptions || [],
        quantityPricing: input.quantityPricing || [],
        stockQuantity: input.stockQuantity ?? 0,
lowStockThreshold: input.lowStockThreshold ?? 10,
      });

      return product.populate("category");
    },

    updateProduct: async (_, { id, input }, context) => {
      requireAdmin(context);

      if (!mongoose.isValidObjectId(id)) {
        throw new Error("Invalid product ID");
      }

      const updates = { ...input };

      if (updates.categoryId !== undefined) {
        if (!mongoose.isValidObjectId(updates.categoryId)) {
          throw new Error("Invalid category ID");
        }

        const category = await Category.findOne({
          _id: updates.categoryId,
          isActive: true,
        });

        if (!category) {
          throw new Error("Active category not found");
        }

        updates.category = category._id;
        delete updates.categoryId;
      }

      if (updates.name !== undefined) {
        updates.name = updates.name.trim();

        if (updates.slug === undefined) {
          updates.slug = makeSlug(updates.name);
        }
      }

      if (updates.slug !== undefined) {
        updates.slug = makeSlug(updates.slug);
      }

      const product = await Product.findByIdAndUpdate(
        id,
        updates,
        {
          new: true,
          runValidators: true,
        }
      ).populate("category");

      if (!product) {
        throw new Error("Product not found");
      }

      return product;
    },

    deleteProduct: async (_, { id }, context) => {
      requireAdmin(context);

      if (!mongoose.isValidObjectId(id)) {
        throw new Error("Invalid product ID");
      }

      const product = await Product.findByIdAndUpdate(
        id,
        { isActive: false },
        { new: true }
      ).populate("category");

      if (!product) {
        throw new Error("Product not found");
      }

      return product;
    },
  },

  Product: {
    id: (product) => product._id.toString(),

    stockQuantity: (product) => product.stockQuantity ?? 0,

lowStockThreshold: (product) =>
  product.lowStockThreshold ?? 10,

    category: async (product) => {
      if (product.category && product.category.name) {
        return product.category;
      }

      return Category.findById(product.category);
    },

    createdAt: (product) => product.createdAt?.toISOString() ?? null,
    updatedAt: (product) => product.updatedAt?.toISOString() ?? null,
  },
};
