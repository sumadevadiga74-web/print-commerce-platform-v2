
import mongoose from "mongoose";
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

export const categoryTypeDefs = /* GraphQL */ `
  type Category {
    id: ID!
    name: String!
    slug: String!
    description: String
    image: String
    isActive: Boolean!
    displayOrder: Int!
    createdAt: String
    updatedAt: String
  }

  input CreateCategoryInput {
    name: String!
    slug: String
    description: String
    image: String
    displayOrder: Int
  }

  input UpdateCategoryInput {
    name: String
    slug: String
    description: String
    image: String
    isActive: Boolean
    displayOrder: Int
  }

  extend type Query {
    categories: [Category!]!
    category(id: ID!): Category
  }

  extend type Mutation {
    createCategory(input: CreateCategoryInput!): Category!
    updateCategory(id: ID!, input: UpdateCategoryInput!): Category!
    deleteCategory(id: ID!): Category!
  }
`;

export const categoryResolvers = {
  Query: {
    categories: async () => {
      return Category.find({ isActive: true }).sort({
        displayOrder: 1,
        name: 1,
      });
    },

    category: async (_, { id }) => {
      if (!mongoose.isValidObjectId(id)) {
        throw new Error("Invalid category ID");
      }

      return Category.findById(id);
    },
  },

  Mutation: {
    createCategory: async (_, { input }, context) => {
      requireAdmin(context);

      const name = input.name.trim();

      const category = await Category.create({
        ...input,
        name,
        slug: makeSlug(input.slug || name),
      });

      return category;
    },

    updateCategory: async (_, { id, input }, context) => {
      requireAdmin(context);

      if (!mongoose.isValidObjectId(id)) {
        throw new Error("Invalid category ID");
      }

      const updates = { ...input };

      if (updates.name !== undefined) {
        updates.name = updates.name.trim();
      }

      if (updates.slug !== undefined) {
        updates.slug = makeSlug(updates.slug);
      } else if (updates.name) {
        updates.slug = makeSlug(updates.name);
      }

      const category = await Category.findByIdAndUpdate(id, updates, {
        new: true,
        runValidators: true,
      });

      if (!category) {
        throw new Error("Category not found");
      }

      return category;
    },

    deleteCategory: async (_, { id }, context) => {
      requireAdmin(context);

      if (!mongoose.isValidObjectId(id)) {
        throw new Error("Invalid category ID");
      }

      const category = await Category.findByIdAndUpdate(
        id,
        { isActive: false },
        { new: true }
      );

      if (!category) {
        throw new Error("Category not found");
      }

      return category;
    },
  },

  Category: {
    id: (category) => category._id.toString(),
    createdAt: (category) => category.createdAt?.toISOString() ?? null,
    updatedAt: (category) => category.updatedAt?.toISOString() ?? null,
  },
};
