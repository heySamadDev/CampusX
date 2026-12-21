import ApiResponse from "../utils/ApiResponse.js";
import {
  createEventService,
  getApprovedEventsService,
  getPendingEventsService,
  approveEventService,
  rejectEventService,
  resubmitEventService,
  getMyEventsService,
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

export const getPendingEventsController = async (req, res) => {
  const data = await getPendingEventsService();

  return res
    .status(200)
    .json(new ApiResponse(data, "Pending events fetched successfully"));
};

export const approveEventController = async (req, res) => {
  const eventId = req.params.eventId;

  const data = await approveEventService(eventId);

  return res
    .status(200)
    .json(new ApiResponse(data, "Event approved successfully"));
};

export const rejectEventController = async (req, res) => {
  const eventId = req.params.eventId;
  const reason = req.body?.reason;

  const data = await rejectEventService(eventId, reason);

  return res
    .status(200)
    .json(new ApiResponse(data, "Event rejected successfully"));
};

export const resubmitEventController = async (req, res) => {
  const eventId = req.params.eventId;
  const organizerId = req.user.id;
  const eventData = req.body;

  const data = await resubmitEventService(eventId, organizerId, eventData);

  return res
    .status(200)
    .json(new ApiResponse(data, "Event resubmitted for approval"));
};

export const getMyEventsController = async (req, res) => {
  const events = await getMyEventsService(req.user.id);

  return res
    .status(200)
    .json(new ApiResponse(events, "Organizer events fetched successfully"));
};
