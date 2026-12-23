
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import express from "express";
import multer from "multer";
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

const uploadDirectory =
  process.env.NODE_ENV === "production"
    ? path.join("/tmp", "uploads", "products")
    : path.join(__dirname, "uploads", "products");
fs.mkdirSync(uploadDirectory, { recursive: true });
app.use(express.json({ limit: "10mb" }));
app.use("/uploads", express.static(path.dirname(uploadDirectory)));

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, uploadDirectory);
  },
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    callback(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (_req, file, callback) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.mimetype)) {
      return callback(new Error("Only JPG, PNG and WEBP images are allowed."));
    }
    callback(null, true);
  },
});

app.post("/api/upload/product-image", (req, res, next) => {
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
}, upload.single("image"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "Please select an image." });
  }

  const imageUrl = `${req.protocol}://${req.get("host")}/uploads/products/${req.file.filename}`;

  res.json({
    message: "Image uploaded successfully.",
    imageUrl,
  });
});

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

