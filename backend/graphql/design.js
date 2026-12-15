
import mongoose from "mongoose";
import Design from "../models/Design.js";
import Product from "../models/Product.js";

const requireAuth = (context) => {
  if (!context.userId) {
    throw new Error("Please log in to continue");
  }
};

const designTypeDefs = `#graphql
  enum DesignStatus {
    draft
    completed
    approved
    rejected
  }

  enum DesignUnit {
    mm
    cm
    inch
    px
  }

  type DesignCanvas {
    width: Float!
    height: Float!
    unit: DesignUnit!
  }

  type DesignPrintSettings {
    dpi: Int!
    bleed: Float!
    safeMargin: Float!
  }

  type Design {
    id: ID!
    userId: ID!
    productId: ID!
    customerName: String
    customerEmail: String
    productName: String
    designName: String!
    canvas: DesignCanvas!
    editorData: String!
    previewImageUrl: String
    printFileUrl: String
    selectedOptions: [SelectedOption!]!
    quantity: Int!
    printSettings: DesignPrintSettings!
    status: DesignStatus!
    createdAt: String!
    updatedAt: String!
  }

  type SelectedOption {
    key: String!
    value: String!
  }

  input SelectedOptionInput {
    key: String!
    value: String!
  }

  input DesignPrintSettingsInput {
    dpi: Int
    bleed: Float
    safeMargin: Float
  }

  input DesignCanvasInput {
    width: Float!
    height: Float!
    unit: DesignUnit!
  }

  input SaveDesignInput {
    id: ID
    productId: ID!
    designName: String
    canvas: DesignCanvasInput!
    editorData: String!
    previewImageUrl: String
    printFileUrl: String
    selectedOptions: [SelectedOptionInput!]
    quantity: Int
    printSettings: DesignPrintSettingsInput
    status: DesignStatus
  }

  type Query {
    myDesigns: [Design!]!
    allDesigns: [Design!]!
    design(id: ID!): Design
    adminDesign(id: ID!): Design
  }

  extend type Mutation {
    saveDesign(input: SaveDesignInput!): Design!
    deleteDesign(id: ID!): Boolean!
    updateDesignStatus(id: ID!, status: DesignStatus!): Design!
  }
`;

const designResolvers = {
  Query: {
    myDesigns: async (_, __, context) => {
      requireAuth(context);

      return Design.find({ user: context.userId })
        .populate("product", "name")
        .sort({ updatedAt: -1 });
    },

    allDesigns: async (_, __, context) => {
      requireAuth(context);

      if (context.userRole !== "admin") {
        throw new Error("Admin access required");
      }

      return Design.find({})
        .populate("user", "name email")
        .populate("product", "name")
        .sort({ updatedAt: -1 });
    },

    adminDesign: async (_, { id }, context) => {
      requireAuth(context);

      if (context.userRole !== "admin") {
        throw new Error("Admin access required");
      }

      if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new Error("Invalid design ID");
      }

      return Design.findById(id)
        .populate("user", "name email")
        .populate("product", "name");
    },

    design: async (_, { id }, context) => {
      requireAuth(context);

      if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new Error("Invalid design ID");
      }

      return Design.findOne({
        _id: id,
        user: context.userId,
      });
    },
  },

  Mutation: {
    updateDesignStatus: async (_, { id, status }, context) => {
      requireAuth(context);

      if (context.userRole !== "admin") {
        throw new Error("Admin access required");
      }

      if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new Error("Invalid design ID");
      }

      if (!["approved", "rejected"].includes(status)) {
        throw new Error("Status must be approved or rejected");
      }

      const design = await Design.findByIdAndUpdate(
        id,
        { status },
        { new: true, runValidators: true }
      );

      if (!design) {
        throw new Error("Design not found");
      }

      return design;
    },

    saveDesign: async (_, { input }, context) => {
      requireAuth(context);

      if (!mongoose.Types.ObjectId.isValid(input.productId)) {
        throw new Error("Invalid product ID");
      }

      const product = await Product.findOne({
        _id: input.productId,
        isActive: true,
      });

      if (!product) {
        throw new Error("Product not found or inactive");
      }

      let parsedEditorData;

      try {
        parsedEditorData = JSON.parse(input.editorData);
      } catch {
        throw new Error("Invalid editor data. Please save valid JSON.");
      }

      if (
        !parsedEditorData ||
        typeof parsedEditorData !== "object" ||
        Array.isArray(parsedEditorData)
      ) {
        throw new Error("Editor data must be a valid design object");
      }

      if (input.editorData.length > 5000000) {
        throw new Error("Design data is too large");
      }

      const selectedOptions = {};

      for (const option of input.selectedOptions || []) {
        if (
          !option.key ||
          typeof option.key !== "string" ||
          typeof option.value !== "string"
        ) {
          throw new Error("Invalid customization option");
        }

        if (Object.prototype.hasOwnProperty.call(selectedOptions, option.key)) {
          throw new Error("Duplicate customization option");
        }

        selectedOptions[option.key] = option.value;
      }

      const quantity = input.quantity ?? 1;

      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100000) {
        throw new Error("Invalid design quantity");
      }

      const designData = {
        product: product._id,
        designName: input.designName || "My Design",
        canvas: {
          width: input.canvas.width,
          height: input.canvas.height,
          unit: input.canvas.unit,
        },
        editorData: parsedEditorData,
        previewImageUrl: input.previewImageUrl || "",
        printFileUrl: input.printFileUrl || "",
        selectedOptions,
        quantity,
        printSettings: {
          dpi: input.printSettings?.dpi ?? 300,
          bleed: input.printSettings?.bleed ?? 3,
          safeMargin: input.printSettings?.safeMargin ?? 3,
        },
        status: "draft",
      };

      if (input.id) {
        if (!mongoose.Types.ObjectId.isValid(input.id)) {
          throw new Error("Invalid design ID");
        }

        const existingDesign = await Design.findOne({
          _id: input.id,
          user: context.userId,
        });

        if (!existingDesign) {
          throw new Error("Design not found or access denied");
        }

        Object.assign(existingDesign, designData);

        return existingDesign.save();
      }

      return Design.create({
        user: context.userId,
        ...designData,
      });
    },

    deleteDesign: async (_, { id }, context) => {
      requireAuth(context);

      if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new Error("Invalid design ID");
      }

      const deletedDesign = await Design.findOneAndDelete({
        _id: id,
        user: context.userId,
      });

      if (!deletedDesign) {
        throw new Error("Design not found or access denied");
      }

      return true;
    },
  },

  Design: {
    customerName: (design) => design.user?.name || "",
    customerEmail: (design) => design.user?.email || "",
    productName: (design) => design.product?.name || "",
    id: (design) => design._id.toString(),
    userId: (design) => design.user.toString(),
    productId: (design) =>
      (design.product?._id || design.product)?.toString(),
    editorData: (design) => JSON.stringify(design.editorData || {}),
    selectedOptions: (design) =>
      Array.from(design.selectedOptions?.entries?.() || []).map(
        ([key, value]) => ({ key, value })
      ),
    createdAt: (design) => design.createdAt.toISOString(),
    updatedAt: (design) => design.updatedAt.toISOString(),
  },
};

export { designTypeDefs, designResolvers };
