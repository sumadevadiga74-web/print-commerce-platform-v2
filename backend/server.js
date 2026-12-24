
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import express from "express";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

import { createSchema, createYoga } from "graphql-yoga";

import connectDB from "./config/db.js";
import { designTypeDefs, designResolvers } from "./graphql/design.js";
import { categoryTypeDefs, categoryResolvers } from "./graphql/category.js";
import { productTypeDefs, productResolvers } from "./graphql/product.js";
import {
  authTypeDefs,
  authResolvers,
  customerResolvers,
} from "./graphql/auth.js";
import { orderTypeDefs, orderResolvers } from "./graphql/order.js";
import { brandTypeDefs, brandResolvers } from "./graphql/brand.js";
import cors from "cors";

dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const allowedOrigins = [
  "http://localhost:3000",
  ...(process.env.FRONTEND_URL || "")
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean),
];

const corsOptions = {
  origin: (origin, callback) => {
    console.log("CORS CHECK:", JSON.stringify(origin), "ALLOWED:", JSON.stringify(allowedOrigins));
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error("Not allowed by CORS"));
  },
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));
app.use(express.json({ limit: "10mb" }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (_req, file, callback) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.mimetype)) {
      return callback(
        new Error("Only JPG, PNG and WEBP images are allowed.")
      );
    }

    callback(null, true);
  },
});app.post(
  "/api/upload/product-image",
  (req, res, next) => {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Authentication required." });
    }

    try {
      const decoded = jwt.verify(
        authorization.slice(7),
        process.env.JWT_SECRET
      );

      if (decoded.role !== "admin") {
        return res.status(403).json({ message: "Admin access required." });
      }

      next();
    } catch {
      return res.status(401).json({ message: "Invalid or expired token." });
    }
  },
  upload.single("image"),
  async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ message: "Please select an image." });
    }

    try {
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: "print-commerce/products",
            resource_type: "image",
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );

        stream.end(req.file.buffer);
      });

      res.json({
        message: "Image uploaded successfully.",
        imageUrl: result.secure_url,
      });
    } catch (error) {
      console.error("Cloudinary upload failed:", error);
      res.status(500).json({ message: "Image upload failed." });
    }
  }
);

const typeDefs = /* GraphQL */ `
  type Query {
    health: String!
  }

  type Mutation {
    _empty: String
  }

  ${categoryTypeDefs}
  ${productTypeDefs}
  ${authTypeDefs}
  ${designTypeDefs}
  ${orderTypeDefs}
  ${brandTypeDefs}
`;

const resolvers = {
  Query: {
    health: () => "Print Commerce API is running successfully!",
    ...categoryResolvers.Query,
    ...productResolvers.Query,
    ...authResolvers.Query,
    ...designResolvers.Query,
    ...orderResolvers.Query,
    ...brandResolvers.Query,
  },

  Mutation: {
    ...categoryResolvers.Mutation,
    ...productResolvers.Mutation,
    ...authResolvers.Mutation,
    ...designResolvers.Mutation,
    ...orderResolvers.Mutation,
    ...brandResolvers.Mutation,
  },

  Category: categoryResolvers.Category,
  Product: productResolvers.Product,
  AuthUser: authResolvers.AuthUser,
  Customer: customerResolvers.Customer,
  Design: designResolvers.Design,
  Order: orderResolvers.Order,
  OrderCustomer: orderResolvers.OrderCustomer,
  BrandSettings: brandResolvers.BrandSettings,
};

const yoga = createYoga({
  schema: createSchema({
    typeDefs,
    resolvers,
  }),
  graphqlEndpoint: "/graphql",
  context: ({ request }) => {
    const authorization = request.headers.get("authorization");

    if (!authorization || !authorization.startsWith("Bearer ")) {
      return { userId: null, userRole: null };
    }

    try {
      const decoded = jwt.verify(
        authorization.slice(7),
        process.env.JWT_SECRET
      );

      return {
        userId: decoded.userId,
        userRole: decoded.role,
      };
    } catch {
      return { userId: null, userRole: null };
    }
  },
});

app.use(yoga.graphqlEndpoint, yoga);


const PORT = process.env.PORT || 4200;

if (process.env.VERCEL) {
  await connectDB();
}

export default app;

if (!process.env.VERCEL) {
  const startServer = async () => {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Backend running at http://localhost:${PORT}`);
      console.log(`GraphQL endpoint: http://localhost:${PORT}/graphql`);
      console.log(
        `Product image uploads: http://localhost:${PORT}/api/upload/product-image`
      );
    });
  };

  startServer();
}

