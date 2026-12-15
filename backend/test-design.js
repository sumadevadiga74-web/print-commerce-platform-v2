
import dotenv from "dotenv";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

dotenv.config();

const API_URL = "http://localhost:4200/graphql";

const PRODUCT_ID = "6ae44507dcd0cea2554f254b";

async function graphqlRequest(query, variables, token) {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
  });

  return response.json();
}

try {
  await mongoose.connect(process.env.MONGODB_URI);

  const User = mongoose.model(
    "User",
    new mongoose.Schema({}, { strict: false, collection: "users" })
  );

  const admin = await User.findOne({
    role: "admin",
    isActive: true,
  });

  if (!admin) {
    throw new Error("No active admin account found");
  }

  // Use an admin account only for this API integration test.
  const token = jwt.sign(
    {
      userId: admin._id.toString(),
      role: admin.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: "5m" }
  );

  await mongoose.disconnect();

  const saveMutation = `
    mutation SaveDesign($input: SaveDesignInput!) {
      saveDesign(input: $input) {
        id
        designName
        productId
        canvas {
          width
          height
          unit
        }
        editorData
        status
      }
    }
  `;

  const variables = {
    input: {
      productId: PRODUCT_ID,
      designName: "Business Card Test Design",
      canvas: {
        width: 3.5,
        height: 2,
        unit: "inch",
      },
      editorData: JSON.stringify({
        version: "7.4.0",
        objects: [],
        background: "#ffffff",
      }),
      printSettings: {
        dpi: 300,
        bleed: 0.125,
        safeMargin: 0.125,
      },
      status: "draft",
    },
  };

  const result = await graphqlRequest(
    saveMutation,
    variables,
    token
  );

  if (result.errors) {
    console.log("DESIGN SAVE FAILED:");
    console.log(JSON.stringify(result.errors, null, 2));
    process.exitCode = 1;
  } else {
    console.log("\nDESIGN SAVED SUCCESSFULLY!");
    console.log(JSON.stringify(result.data, null, 2));
  }
} catch (error) {
  console.error("TEST ERROR:", error.message);
  process.exitCode = 1;
}
