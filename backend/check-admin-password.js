
import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import readline from "node:readline/promises";
import User from "./models/User.js";
import connectDB from "./config/db.js";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

async function main() {
  await connectDB();

  const email = "sumadevadiga74@gmail.com";

  const user = await User.findOne({ email }).select("+passwordHash");

  if (!user) {
    console.log("Admin account not found.");
    return;
  }

  const password = await rl.question("Enter your admin password: ");

  const matches = await bcrypt.compare(password, user.passwordHash);

  console.log(
    matches
      ? "PASSWORD MATCHES"
      : "PASSWORD DOES NOT MATCH"
  );
}

main()
  .catch((error) => console.error(error.message))
  .finally(async () => {
    rl.close();
    await mongoose.disconnect().catch(() => {});
  });
