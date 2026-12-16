import mongoose from "mongoose";
import AppError from "../utils/AppError.js";
import {
  findApplicationByUserId,
  createOrganizerApplication,
  resubmitRejectedApplication,
  findPendingOrganizerApplications,
  approvePendingOrganizerApplication,
  rejectPendingOrganizerApplication,
} from "../repositories/organizerApplicationRepository.js";
import { promoteStudentToOrganizer } from "../repositories/userRepository.js";

export const submitOrganizerApplication = async ({ userId, role, reason }) => {
  if (role !== "student") {
    throw new AppError(403, "Only students can apply to become organizers");
  }

  if (
    typeof reason !== "string" ||
    !reason.trim() ||
    reason.trim().length > 500
  ) {
    throw new AppError(
      400,
      "Application reason must contain between 1 and 500 characters",
    );
  }

  const existingApplication = await findApplicationByUserId(userId);

  if (existingApplication) {
    if (existingApplication.status === "pending") {
      throw new AppError(409, "Organizer application is already pending");
    }

    if (existingApplication.status === "approved") {
      throw new AppError(409, "Organizer application is already approved");
    }

    if (existingApplication.status === "rejected") {
      throw new AppError(409, "Please resubmit your rejected application");
    }
  }

  try {
    const application = await createOrganizerApplication({
      user: userId,
      reason: reason.trim(),
      status: "pending",
    });

    return application;
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.user) {
      throw new AppError(409, "Organizer application already exists");
    }

    throw error;
  }
};

export const resubmitOrganizerApplication = async ({
  userId,
  role,
  reason,
}) => {
  if (role !== "student") {
    throw new AppError(403, "Only students can apply to become organizers");
  }

  if (
    typeof reason !== "string" ||
    !reason.trim() ||
    reason.trim().length > 500
  ) {
    throw new AppError(
      400,
      "Application reason must contain between 1 and 500 characters",
    );
  }

  const existingApplication = await findApplicationByUserId(userId);

  if (!existingApplication) {
    throw new AppError(404, "Organizer application not found");
  }

  if (existingApplication.status !== "rejected") {
    throw new AppError(409, "Only rejected applications can be resubmitted");
  }

  const updatedApplication = await resubmitRejectedApplication(
    userId,
    reason.trim(),
  );

  if (!updatedApplication) {
    throw new AppError(409, "Application status has changed. Please try again");
  }

  return updatedApplication;
};

export const getPendingOrganizerApplications = async () => {
  const applications = await findPendingOrganizerApplications();

  return applications;
};

export const approveOrganizerApplication = async ({
  applicationId,
  adminId,
}) => {
  if (
    typeof applicationId !== "string" ||
    !/^[a-fA-F0-9]{24}$/.test(applicationId)
  ) {
    throw new AppError(400, "Invalid application ID");
  }

  const session = await mongoose.startSession();

  let approvedApplication;

  try {
    await session.withTransaction(async () => {
      const application = await approvePendingOrganizerApplication(
        applicationId,
        adminId,
        session,
      );

      if (!application) {
        throw new AppError(
          409,
          "Application does not exist or is no longer pending",
        );
      }

      const updatedUser = await promoteStudentToOrganizer(
        application.user,
        session,
      );

      if (!updatedUser) {
        throw new AppError(409, "Applicant is no longer an active student");
      }

      approvedApplication = application;
    });

    return approvedApplication;
  } finally {
    await session.endSession();
  }
};

export const rejectOrganizerApplication = async ({
  applicationId,
  adminId,
  reviewNote,
}) => {
  if (
    typeof applicationId !== "string" ||
    !/^[a-fA-F0-9]{24}$/.test(applicationId)
  ) {
    throw new AppError(400, "Invalid application ID");
  }

  if (
    typeof reviewNote !== "string" ||
    !reviewNote.trim() ||
    reviewNote.trim().length > 500
  ) {
    throw new AppError(
      400,
      "Review note must contain between 1 and 500 characters",
    );
  }

  const rejectedApplication = await rejectPendingOrganizerApplication(
    applicationId,
    adminId,
    reviewNote.trim(),
  );

  if (!rejectedApplication) {
    throw new AppError(
      409,
      "Application does not exist or is no longer pending",
    );
  }

  return rejectedApplication;
};

export const getMyOrganizerApplication = async (userId) => {
  const application = await findApplicationByUserId(userId);

  return application;
};
