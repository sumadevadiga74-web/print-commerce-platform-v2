import BrandSettings from "../models/BrandSettings.js";

const requireAdmin = (context) => {
  if (!context.userId) {
    throw new Error("Please log in to continue");
  }

  if (context.userRole !== "admin") {
    throw new Error("Admin access required");
  }
};

export const brandTypeDefs = /* GraphQL */ `
  type BrandSettings {
    id: ID!
    brandName: String!
    logoUrl: String
    faviconUrl: String
    tagline: String
    email: String
    phone: String
    primaryColor: String
    secondaryColor: String
    currency: String
  }

  input UpdateBrandSettingsInput {
    brandName: String
    logoUrl: String
    faviconUrl: String
    tagline: String
    email: String
    phone: String
    primaryColor: String
    secondaryColor: String
    currency: String
  }

  extend type Query {
    brandSettings: BrandSettings
  }

  extend type Mutation {
    updateBrandSettings(input: UpdateBrandSettingsInput!): BrandSettings!
  }
`;

export const brandResolvers = {
  Query: {brandSettings: async () => {
  return BrandSettings.findOne({ isActive: true }).sort({
    updatedAt: -1,
  });
},
  },

  Mutation: {
    updateBrandSettings: async (_, { input }, context) => {
      requireAdmin(context);

      if (input.brandName !== undefined && !input.brandName.trim()) {
        throw new Error("Brand name cannot be empty");
      }

      let settings = await BrandSettings.findOne({ isActive: true });

      if (!settings) {
        settings = new BrandSettings({
          brandName: "Print Commerce",
          currency: "INR",
          ...input,
        });
      } else {
        Object.assign(settings, input);
      }

      await settings.save();

      return settings;
    },
  },

  BrandSettings: {
    id: (settings) => settings._id.toString(),
  },
};