import { Router } from "express";
import {
  register,
  login,
  getCurrentUser,
} from "../controllers/authController.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRoles } from "../middleware/authorize.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", authenticate, getCurrentUser);
router.get(
  "/admin-check",
  authenticate,
  authorizeRoles("admin"),
  getCurrentUser,
);

export default router;
