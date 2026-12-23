import { fileURLToPath } from "node:url";
import express from "express";
import authRoutes from "./routes/authRoutes.js";
import errorHandler from "./middleware/errorHandler.js";
import eventRoutes from "./routes/eventRoutes.js";
import registrationRoutes from "./routes/registrationRoutes.js";
import cookieParser from "cookie-parser";
import { requireCsrfHeader } from "./middleware/requireCsrfHeader.js";
import organizerApplicationRoutes from "./routes/organizerApplicationRoutes.js";

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(requireCsrfHeader);

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/events", eventRoutes);
app.use("/api/v1/registrations", registrationRoutes);
app.use("/api/v1/organizer-applications", organizerApplicationRoutes);

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    message: "CampusX API is running",
  });
});


if (process.env.SERVE_FRONTEND === "true") {
  const frontendDist = fileURLToPath(
    new URL("../../frontend/dist/", import.meta.url),
  );

  const frontendIndex = fileURLToPath(
    new URL("../../frontend/dist/index.html", import.meta.url),
  );

  app.use(express.static(frontendDist));

  app.get("/{*splat}", (req, res, next) => {
    if (req.path === "/api" || req.path.startsWith("/api/")) {
      return next();
    }

    res.sendFile(frontendIndex);
  });
}


app.use(errorHandler);

export default app;
