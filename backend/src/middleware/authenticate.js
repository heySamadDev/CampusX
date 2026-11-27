import AppError from "../utils/AppError.js";
import jwt from "jsonwebtoken";
import { findUserById } from "../repositories/userRepository.js";

export const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (typeof authHeader !== "string" || !authHeader.startsWith("Bearer ")) {
    return next(new AppError(401, "Authentication required"));
  }

  const token = authHeader.slice(7).trim();

  if (token.length === 0) {
    return next(new AppError(401, "Authentication required"));
  }

  let payload;

  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch (error) {
    return next(new AppError(401, "Invalid or expired token"));
  }

  if (
    typeof payload.sub !== "string" ||
    !/^[a-fA-F0-9]{24}$/.test(payload.sub)
  ) {
    return next(new AppError(401, "Invalid token payload"));
  }

  const user = await findUserById(payload.sub);

  if (!user) {
    return next(new AppError(401, "Authentication required"));
  }

  if (!user.isActive) {
    return next(new AppError(403, "Account is disabled"));
  }

  req.user = {
    id: user._id.toString(),
    role: user.role,
  };

  return next();
};
