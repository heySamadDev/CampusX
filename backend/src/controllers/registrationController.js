import {
  registerForEventService,
  cancelRegistrationService,
  getMyRegistrationsService,
} from "../services/registrationService.js";
import ApiResponse from "../utils/ApiResponse.js";

export const registerForEventController = async (req, res) => {
  const studentId = req.user.id;
  const eventId = req.params.eventId;

  const result = await registerForEventService(studentId, eventId);

  return res
    .status(201)
    .json(
      new ApiResponse(
        result,
        "Event registration confirmed. Your seat has been reserved.",
      ),
    );
};

export const cancelRegistrationController = async (req, res) => {
  const studentId = req.user.id;
  const eventId = req.params.eventId;

  const cancelledRegistration = await cancelRegistrationService(
    studentId,
    eventId,
  );

  return res
    .status(200)
    .json(
      new ApiResponse(
        cancelledRegistration,
        "Event registration cancelled successfully. Your seat has been released.",
      ),
    );
};

export const getMyRegistrationsController = async (req, res) => {
  const studentId = req.user.id;

  const registrations = await getMyRegistrationsService(studentId);

  return res
    .status(200)
    .json(
      new ApiResponse(
        registrations,
        "Student registrations fetched successfully.",
      ),
    );
};
