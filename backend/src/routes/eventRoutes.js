import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRoles } from "../middleware/authorize.js";
import {
  createEventController,
  getApprovedEventsController,
} from "../controllers/eventController.js";

const router = Router();

router.post(
  "/",
  authenticate,
  authorizeRoles("organizer"),
  createEventController,
);
router.get("/", getApprovedEventsController);

export default router;
