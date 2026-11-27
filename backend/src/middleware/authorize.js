import AppError from "../utils/AppError.js";

export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(
        new Error("Authorization middleware executed without authentication"),
      );
    }
    const userRole = req.user.role;

    if (!allowedRoles.includes(userRole)) {
      return next(new AppError(403, "Access denied"));
    }

    next();
  };
};
