import {
  submitOrganizerApplication,
  resubmitOrganizerApplication,
  getPendingOrganizerApplications,
  approveOrganizerApplication,
  rejectOrganizerApplication,
  getMyOrganizerApplication,
} from "../services/organizerApplicationService.js";
import ApiResponse from "../utils/ApiResponse.js";

export const submitApplication = async (req, res) => {
  const application = await submitOrganizerApplication({
    userId: req.user.id,
    role: req.user.role,
    reason: req.body?.reason,
  });

  return res
    .status(201)
    .json(
      new ApiResponse(
        application,
        "Organizer application submitted successfully",
      ),
    );
};

export const resubmitApplication = async (req, res) => {
  const application = await resubmitOrganizerApplication({
    userId: req.user.id,
    role: req.user.role,
    reason: req.body?.reason,
  });

  return res
    .status(200)
    .json(
      new ApiResponse(
        application,
        "Organizer application resubmitted successfully",
      ),
    );
};

export const getPendingApplications = async (req, res) => {
  const applications = await getPendingOrganizerApplications();

  return res
    .status(200)
    .json(
      new ApiResponse(
        applications,
        "Pending organizer applications fetched successfully",
      ),
    );
};

export const approveApplication = async (req, res) => {
  const application = await approveOrganizerApplication({
    applicationId: req.params.applicationId,
    adminId: req.user.id,
  });

  return res
    .status(200)
    .json(
      new ApiResponse(
        application,
        "Organizer application approved successfully",
      ),
    );
};

export const rejectApplication = async (req, res) => {
  const application = await rejectOrganizerApplication({
    applicationId: req.params.applicationId,
    adminId: req.user.id,
    reviewNote: req.body?.reviewNote,
  });

  return res
    .status(200)
    .json(
      new ApiResponse(
        application,
        "Organizer application rejected successfully",
      ),
    );
};

export const getMyApplication = async (req, res) => {
  const application = await getMyOrganizerApplication(req.user.id);

  return res
    .status(200)
    .json(
      new ApiResponse(
        application,
        "Organizer application fetched successfully",
      ),
    );
};
