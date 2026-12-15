import dotenv from "dotenv";
import mongoose from "mongoose";
import Product from "./models/Product.js";

dotenv.config();

try {
  await mongoose.connect(process.env.MONGODB_URI);

  const products = await Product.find({ isActive: true })
    .select("_id name slug basePrice")
    .limit(10)
    .lean();

  console.log("\nACTIVE PRODUCTS:");
  console.log(JSON.stringify(products, null, 2));
  console.log("\nTotal found:", products.length);
} catch (error) {
  console.error("ERROR:", error.message);
} finally {
  await mongoose.disconnect();
}