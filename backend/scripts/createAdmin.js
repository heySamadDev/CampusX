import mongoose from "mongoose";
import bcrypt from "bcrypt";

import { connectDB } from "../src/config/db.js";
import { User } from "../src/models/User.js";

async function createInitialAdmin() {
  if (process.env.NODE_ENV === "test") {
    throw new Error("Admin bootstrap cannot run in the test environment");
  }

  const name = process.env.ADMIN_NAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error("ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD are required");
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(email)) {
    throw new Error("Invalid admin email address");
  }

  if (password.length < 12 || Buffer.byteLength(password, "utf-8") > 72) {
    throw new Error(
      "Admin password must be at least 12 characters and at most 72 bytes",
    );
  }

  await connectDB();

  try {
    await User.createIndexes();

    const existingAdmin = await User.exists({
      role: "admin",
    });

    if (existingAdmin) {
      throw new Error("An administrator already exists");
    }

    const existingUser = await User.exists({ email });

    if (existingUser) {
      throw new Error("Email is already registered");
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await User.create({
      name,
      email,
      passwordHash,
      role: "admin",
      isActive: true,
    });

    console.log("Initial administrator created successfully");
  } finally {
    await mongoose.disconnect();
  }
}

createInitialAdmin().catch((error) => {
  console.error("Admin bootstrap failed:", error.message);
  process.exitCode = 1;
});
