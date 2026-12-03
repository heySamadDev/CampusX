import { registerForEventService } from "../services/registrationService.js";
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
