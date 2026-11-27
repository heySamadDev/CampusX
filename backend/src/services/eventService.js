import AppError from "../utils/AppError.js";
import {
  createEvent,
  findApprovedEvents,
} from "../repositories/eventRepository.js";

export const createEventService = async (eventData, organizerId) => {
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

  const newEventData = {
    title: normalizedTitle,
    description: normalizedDescription,
    startDate: parsedStartDate,
    endDate: parsedEndDate,
    capacity,
    organizer: organizerId,
    status: "pending",
  };

  const newEvent = await createEvent(newEventData);

  return newEvent;
};

export const getApprovedEventsService = async () => {
  return await findApprovedEvents();
};
