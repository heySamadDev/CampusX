import bcrypt from "bcrypt";
import {
  findUserByEmail,
  createUser,
  findUserByEmailWithPassword,
} from "../repositories/userRepository.js";
import AppError from "../utils/AppError.js";
import { generateAccessToken } from "../utils/token.js";

export const registerUser = async (userData) => {
  if (
    typeof userData !== "object" ||
    userData === null ||
    Array.isArray(userData)
  ) {
    throw new AppError(400, "Request body must be a JSON object");
  }

  const { name, email, password } = userData;

  if (typeof name !== "string" || !name.trim()) {
    throw new AppError(400, "Valid name is required");
  }

  const normalizedName = name.trim();

  if (typeof email !== "string" || !email.trim()) {
    throw new AppError(400, "Valid email is required");
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const normalizedEmail = email.toLowerCase().trim();

  if (!emailRegex.test(normalizedEmail)) {
    throw new AppError(400, "Please provide a valid email address");
  }

  if (typeof password !== "string" || password.length < 8) {
    throw new AppError(400, "Password must contain at least 8 characters");
  }

  const passwordBytes = Buffer.byteLength(password, "utf-8");

  if (passwordBytes > 72) {
    throw new AppError(400, "Password must not exceed 72 bytes");
  }

  const existingUser = await findUserByEmail(normalizedEmail);

  if (existingUser) {
    throw new AppError(409, "Email address already registered");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const newUserData = {
    name: normalizedName,
    email: normalizedEmail,
    passwordHash: hashedPassword,
  };

  let newUser;

  try {
    newUser = await createUser(newUserData);
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.email) {
      throw new AppError(409, "Email address already registered");
    }
    throw error;
  }

  const safeUser = {
    id: newUser._id.toString(),
    name: newUser.name,
    email: newUser.email,
    role: newUser.role,
  };

  return safeUser;
};

export const loginUser = async (userData) => {
  if (
    typeof userData !== "object" ||
    userData === null ||
    Array.isArray(userData)
  ) {
    throw new AppError(400, "Request body must be a JSON object");
  }

  const { email, password } = userData;

  if (typeof email !== "string" || !email.trim()) {
    throw new AppError(400, "Valid email is required");
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const normalizedEmail = email.toLowerCase().trim();

  if (!emailRegex.test(normalizedEmail)) {
    throw new AppError(400, "Please provide a valid email address");
  }

  if (typeof password !== "string" || password.length === 0) {
    throw new AppError(400, "Please provide a valid password");
  }

  const passwordBytes = Buffer.byteLength(password, "utf-8");

  if (passwordBytes > 72) {
    throw new AppError(400, "Password must not exceed 72 bytes");
  }

  const user = await findUserByEmailWithPassword(normalizedEmail);

  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);

  if (!isMatch) {
    throw new AppError(401, "Invalid email or password");
  }

  if (!user.isActive) {
    throw new AppError(403, "Account is disabled");
  }

  const safeUser = {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };

  const accessToken = generateAccessToken(safeUser.id);

  return { safeUser, accessToken };
};
