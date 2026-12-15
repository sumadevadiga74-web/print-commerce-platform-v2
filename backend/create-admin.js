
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

function hiddenPassword(prompt) {
  return new Promise((resolve, reject) => {
    const stdin = process.stdin;
    let password = "";

    process.stdout.write(prompt);
    stdin.setEncoding("utf8");
    stdin.setRawMode(true);
    stdin.resume();

    const cleanup = () => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener("data", onData);
      process.stdout.write("\n");
    };

    const onData = (key) => {
      if (key === "\u0003") {
        cleanup();
        reject(new Error("Cancelled"));
        return;
      }

      if (key === "\r" || key === "\n") {
        cleanup();
        resolve(password);
        return;
      }

      if (key === "\u007f" || key === "\b") {
        password = password.slice(0, -1);
        return;
      }

      if (key >= " ") {
        password += key;
      }
    };

    stdin.on("data", onData);
  });
}

async function main() {
  await connectDB();

  const existingAdmin = await User.findOne({ role: "admin" });

  if (existingAdmin) {
    console.log("An admin account already exists.");
    return;
  }

  const name = (await rl.question("Admin name: ")).trim();
  const email = (await rl.question("Admin email: "))
    .trim()
    .toLowerCase();

  if (!name || !email) {
    throw new Error("Name and email are required.");
  }

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new Error(
      "This email already belongs to an account. Choose another email."
    );
  }

  const password = await hiddenPassword("Admin password: ");
  const confirmPassword = await hiddenPassword(
    "Confirm password: "
  );

  if (password.length < 8) {
    throw new Error("Password must contain at least 8 characters.");
  }

  if (password !== confirmPassword) {
    throw new Error("Passwords do not match.");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const admin = await User.create({
    name,
    email,
    passwordHash,
    role: "admin",
  });

  console.log("\nADMIN ACCOUNT CREATED SUCCESSFULLY!");
  console.log("Name:", admin.name);
  console.log("Email:", admin.email);
  console.log("Role:", admin.role);
}

main()
  .catch((error) => {
    console.error("\nAdmin setup failed:", error.message);
  })
  .finally(async () => {
    rl.close();
    await mongoose.disconnect().catch(() => {});
  });
