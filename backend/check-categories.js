import mongoose from "mongoose";
import Category from "./models/Category.js";
import dotenv from "dotenv";

dotenv.config();

try {
  await mongoose.connect(process.env.MONGODB_URI);

  const category = await Category.findOneAndUpdate(
    { name: "Posters" },
    {
      isActive: true,
      displayOrder: 4,
    },
    { new: true }
  );

  console.log("RESTORED CATEGORY:");
  console.log(JSON.stringify(category, null, 2));
} catch (error) {
  console.error(error);
} finally {
  await mongoose.disconnect();
}