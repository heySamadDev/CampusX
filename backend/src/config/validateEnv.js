export const validateEnv = (env = process.env) => {
  if (typeof env.JWT_SECRET !== "string" || !env.JWT_SECRET.trim()) {
    throw new Error("JWT_SECRET is required");
  }

  if (Buffer.byteLength(env.JWT_SECRET, "utf-8") < 32) {
    throw new Error("JWT_SECRET must be at least 32 bytes");
  }

  if (typeof env.MONGO_URI !== "string" || !env.MONGO_URI.trim()) {
    throw new Error("MONGO_URI is required");
  }

  const origin = env.CAMPUSX_FRONTEND_ORIGIN;

  if (typeof origin !== "string" || !origin.trim()) {
    throw new Error("CAMPUSX_FRONTEND_ORIGIN is required");
  }

  let parsedOrigin;

  try {
    parsedOrigin = new URL(origin);
  } catch {
    throw new Error("CAMPUSX_FRONTEND_ORIGIN must be a valid URL");
  }

  if (
    !["http:", "https:"].includes(parsedOrigin.protocol) ||
    parsedOrigin.origin !== origin
  ) {
    throw new Error(
      "CAMPUSX_FRONTEND_ORIGIN must be a valid HTTP or HTTPS origin",
    );
  }

  if (env.NODE_ENV === "production" && parsedOrigin.protocol !== "https:") {
    throw new Error("CAMPUSX_FRONTEND_ORIGIN must use HTTPS in production");
  }

  if (env.PORT !== undefined) {
    const port = Number(env.PORT);

    if (
      typeof env.PORT !== "string" ||
      !/^\d+$/.test(env.PORT) ||
      !Number.isInteger(port) ||
      port < 1 ||
      port > 65535
    ) {
      throw new Error("PORT must be an integer between 1 and 65535");
    }
  }
};
