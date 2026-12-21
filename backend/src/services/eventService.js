import AppError from "../utils/AppError.js";
import {
  createEvent,
  findApprovedEvents,
  findPendingEvents,
  findEventById,
  approvePendingEvent,
  rejectPendingEvent,
  resubmitRejectedEvent,
  findEventsByOrganizer,
} from "../repositories/eventRepository.js";

const validateEventFields = (eventData) => {
  if (
    typeof eventData !== "object" ||
    eventData === null ||
    Array.isArray(eventData)
  ) {
    throw new AppError(400, "Request body must be a JSON object");
  }

  const { title, description, startDate, endDate, capacity } = eventData;

  if (typeof title !== "string" || !title.trim()) {
    throw new AppError(400, "Valid event title is required");
  }

  const normalizedTitle = title.trim();

  if (typeof description !== "string" || !description.trim()) {
    throw new AppError(400, "Valid event description is required");
  }

  const normalizedDescription = description.trim();

  if (typeof startDate !== "string" || !startDate.trim()) {
    throw new AppError(400, "Valid event start date is required");
  }

  const parsedStartDate = new Date(startDate);

  if (Number.isNaN(parsedStartDate.getTime())) {
    throw new AppError(400, "Valid event start date is required");
  }

  if (typeof endDate !== "string" || !endDate.trim()) {
    throw new AppError(400, "Valid event end date is required");
  }

  const parsedEndDate = new Date(endDate);

  if (Number.isNaN(parsedEndDate.getTime())) {
    throw new AppError(400, "Valid event end date is required");
  }

  if (parsedEndDate <= parsedStartDate) {
    throw new AppError(400, "Event end date must be after start date");
  }

  if (parsedStartDate <= new Date()) {
    throw new AppError(400, "Event start date must be in future");
  }

  if (
    typeof capacity !== "number" ||
    !Number.isInteger(capacity) ||
    capacity < 1
  ) {
    throw new AppError(400, "Capacity must be a positive integer");
  }

  return {
    title: normalizedTitle,
    description: normalizedDescription,
    startDate: parsedStartDate,
    endDate: parsedEndDate,
    capacity,
  };
};

export const createEventService = async (eventData, organizerId) => {
  const validatedFields = validateEventFields(eventData);

  const newEventData = {
    ...validatedFields,
    organizer: organizerId,
    status: "pending",
  };

  return await createEvent(newEventData);
};

export const getApprovedEventsService = async () => {
  return await findApprovedEvents();
};

export const getPendingEventsService = async () => {
  return await findPendingEvents();
};

export const getEventForReviewService = async (
  eventId,
  findById = findEventById,
) => {
  if (typeof eventId !== "string" || !/^[a-fA-F0-9]{24}$/.test(eventId)) {
    throw new AppError(400, "Invalid event ID");
  }

  const result = await findById(eventId);

  if (!result) {
    throw new AppError(404, "Event not found");
  }

  return result;
};

export const approveEventService = async (eventId) => {
  const event = await getEventForReviewService(eventId);

  if (event.status !== "pending") {
    throw new AppError(409, "Only pending events can be approved");
  }

  const updatedEvent = await approvePendingEvent(eventId);
  if (!updatedEvent) {
    throw new AppError(409, "Event is no longer pending");
  }

  return updatedEvent;
};

export const rejectEventService = async (
  eventId,
  reason,
  getEventForReview = getEventForReviewService,
  rejectPending = rejectPendingEvent,
) => {
  if (typeof reason !== "string" || !reason.trim()) {
    throw new AppError(400, "Rejection reason is required");
  }

  const normalizedReason = reason.trim();

  const event = await getEventForReview(eventId);

  if (event.status !== "pending") {
    throw new AppError(409, "Only pending events can be rejected");
  }

  const updatedEvent = await rejectPending(eventId, normalizedReason);

  if (!updatedEvent) {
    throw new AppError(409, "Event is no longer pending");
  }

  return updatedEvent;
};

export const resubmitEventService = async (eventId, organizerId, eventData) => {
  const event = await getEventForReviewService(eventId);

  if (organizerId !== event.organizer.toString()) {
    throw new AppError(403, "You can only resubmit your own events");
  }

  if (event.rejectionCount >= 3) {
    throw new AppError(
      409,
      "Event cannot be resubmitted after three rejections",
    );
  }

  if (event.status !== "rejected") {
    throw new AppError(409, "Only rejected events can be resubmitted");
  }

  const validatedFields = validateEventFields(eventData);

  const updatedEvent = await resubmitRejectedEvent(
    eventId,
    organizerId,
    validatedFields,
  );

  if (!updatedEvent) {
    throw new AppError(409, "Event is no longer eligible for resubmission");
  }

  return updatedEvent;
};

export const getMyEventsService = async (organizerId) => {
  const events = await findEventsByOrganizer(organizerId);

  return events;
};
