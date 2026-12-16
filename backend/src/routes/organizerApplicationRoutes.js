import { Router } from "express";

import { authenticate } from "../middleware/authenticate.js";
import { authorizeRoles } from "../middleware/authorize.js";

import {
  submitApplication,
  resubmitApplication,
  getPendingApplications,
  approveApplication,
  rejectApplication,
  getMyApplication,
} from "../controllers/organizerApplicationController.js";

const router = Router();

router.post("/", authenticate, authorizeRoles("student"), submitApplication);
router.patch(
  "/resubmit",
  authenticate,
  authorizeRoles("student"),
  resubmitApplication,
);
router.get(
  "/pending",
  authenticate,
  authorizeRoles("admin"),
  getPendingApplications,
);
router.patch(
  "/:applicationId/approve",
  authenticate,
  authorizeRoles("admin"),
  approveApplication,
);
router.patch(
  "/:applicationId/reject",
  authenticate,
  authorizeRoles("admin"),
  rejectApplication,
);
router.get("/me", authenticate, getMyApplication);

export default router;
