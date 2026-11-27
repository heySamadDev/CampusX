import ApiResponse from "../utils/ApiResponse.js";
import {
  createEventService,
  getApprovedEventsService,
} from "../services/eventService.js";

export const createEventController = async (req, res) => {
  const eventData = req.body;
  const organizerId = req.user.id;

  const data = await createEventService(eventData, organizerId);

  return res
    .status(201)
    .json(new ApiResponse(data, "Event submitted for approval"));
};

export const getApprovedEventsController = async (req, res) => {
  const data = await getApprovedEventsService();

  return res
    .status(200)
    .json(new ApiResponse(data, "Approved events fetched successfully"));
};
