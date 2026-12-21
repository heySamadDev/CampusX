import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRoles } from "../middleware/authorize.js";
import {
  createEventController,
  getApprovedEventsController,
  getPendingEventsController,
  approveEventController,
  rejectEventController,
  resubmitEventController,
  getMyEventsController,
} from "../controllers/eventController.js";
import {
  registerForEventController,
  cancelRegistrationController,
} from "../controllers/registrationController.js";

const router = Router();

router.post(
  "/",
  authenticate,
  authorizeRoles("organizer"),
  createEventController,
);
router.get("/", getApprovedEventsController);
router.get(
  "/mine",
  authenticate,
  authorizeRoles("organizer"),
  getMyEventsController,
);
router.get(
  "/pending",
  authenticate,
  authorizeRoles("admin"),
  getPendingEventsController,
);
router.patch(
  "/:eventId/approve",
  authenticate,
  authorizeRoles("admin"),
  approveEventController,
);
router.patch(
  "/:eventId/reject",
  authenticate,
  authorizeRoles("admin"),
  rejectEventController,
);
router.patch(
  "/:eventId/resubmit",
  authenticate,
  authorizeRoles("organizer"),
  resubmitEventController,
);
router.post(
  "/:eventId/register",
  authenticate,
  authorizeRoles("student"),
  registerForEventController,
);
router.delete(
  "/:eventId/register",
  authenticate,
  authorizeRoles("student"),
  cancelRegistrationController,
);

export default router;
