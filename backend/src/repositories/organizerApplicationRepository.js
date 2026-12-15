import { OrganizerApplication } from "../models/OrganizerApplication.js";

export const findApplicationByUserId = async (userId) => {
  return OrganizerApplication.findOne({ user: userId });
};

export const createOrganizerApplication = async (applicationData) => {
  return OrganizerApplication.create(applicationData);
};

export const resubmitRejectedApplication = async (userId, reason) => {
  return OrganizerApplication.findOneAndUpdate(
    {
      user: userId,
      status: "rejected",
    },
    {
      $set: {
        reason,
        status: "pending",
        reviewedBy: null,
        reviewedAt: null,
        reviewNote: "",
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );
};

export const findPendingOrganizerApplications = async () => {
  return OrganizerApplication.find({
    status: "pending",
  })
    .populate("user", "name email role")
    .sort({ createdAt: 1 });
};

export const approvePendingOrganizerApplication = async (
  applicationId,
  adminId,
  session,
) => {
  return OrganizerApplication.findOneAndUpdate(
    {
      _id: applicationId,
      status: "pending",
    },
    {
      $set: {
        status: "approved",
        reviewedBy: adminId,
        reviewedAt: new Date(),
        reviewNote: "",
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
      session,
    },
  );
};

export const rejectPendingOrganizerApplication = async (
  applicationId,
  adminId,
  reviewNote,
) => {
  return OrganizerApplication.findOneAndUpdate(
    {
      _id: applicationId,
      status: "pending",
    },
    {
      $set: {
        status: "rejected",
        reviewedBy: adminId,
        reviewedAt: new Date(),
        reviewNote,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );
};
