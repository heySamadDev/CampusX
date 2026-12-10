import AppError from "../utils/AppError.js";

const unsafeMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function requireCsrfHeader(req, res, next) {
  const isLoginRequest =
    req.method === "POST" && req.path === "/api/v1/auth/login";

  if (isLoginRequest) {
    const requestOrigin = req.get("Origin");
    const trustedOrigin = process.env.CAMPUSX_FRONTEND_ORIGIN;

    if (!trustedOrigin || requestOrigin !== trustedOrigin) {
      return next(new AppError(403, "Untrusted request origin"));
    }
    return next();
  }

  const hasSessionCookie = Boolean(req.cookies?.campusx_session);

  if (unsafeMethods.has(req.method) && hasSessionCookie) {
    if (req.get("X-CampusX-CSRF") !== "1") {
      return next(new AppError(403, "CSRF protection required"));
    }

    const trustedOrigin = process.env.CAMPUSX_FRONTEND_ORIGIN;
    const requestOrigin = req.get("Origin");

    if (!trustedOrigin || requestOrigin !== trustedOrigin) {
      return next(new AppError(403, "Untrusted request origin"));
    }
  }

  return next();
}
