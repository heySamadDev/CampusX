import bcrypt from "bcrypt";
import { User } from "../models/User.js";

export const createInitialAdmin = async (adminData) => {
  if (
    typeof adminData !== "object" ||
    adminData === null ||
    Array.isArray(adminData)
  ) {
    throw new Error("Admin data must be an object");
  }

  const { name, email, password } = adminData;

  if (
    typeof name !== "string" ||
    !name.trim() ||
    typeof email !== "string" ||
    !email.trim() ||
    typeof password !== "string" ||
    !password
  ) {
    throw new Error("ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD are required");
  }

  const normalizedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(normalizedEmail)) {
    throw new Error("Invalid admin email address");
  }

  if (password.length < 12 || Buffer.byteLength(password, "utf-8") > 72) {
    throw new Error(
      "Admin password must be at least 12 characters and at most 72 bytes",
    );
  }

  await User.createIndexes();

  const existingAdmin = await User.exists({
    role: "admin",
  });

  if (existingAdmin) {
    throw new Error("An administrator already exists");
  }

  const existingUser = await User.exists({ email: normalizedEmail });

  if (existingUser) {
    throw new Error("Email is already registered");
  }

  const passwordHash = await bcrypt.hash(password, 10);

  try {
    await User.create({
      name: normalizedName,
      email: normalizedEmail,
      passwordHash,
      role: "admin",
      isActive: true,
      isBootstrapAdmin: true,
    });
  } catch (error) {
    if (error.code === 11000) {
      if (error.keyPattern?.isBootstrapAdmin) {
        throw new Error("An administrator already exists");
      }

      if (error.keyPattern?.email) {
        throw new Error("Email is already registered");
      }
    }

    throw error;
  }
};
