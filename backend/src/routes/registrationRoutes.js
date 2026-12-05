import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRoles } from "../middleware/authorize.js";
import { getMyRegistrationsController } from "../controllers/registrationController.js";

const router = Router();

router.get(
  "/me",
  authenticate,
  authorizeRoles("student"),
  getMyRegistrationsController,
);

export default router;
