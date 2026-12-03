import AppError from "../utils/AppError.js";
import {
  findEventById,
  reserveEventSeat,
} from "../repositories/eventRepository.js";
import {
  findRegistration,
  createRegistration,
} from "../repositories/registrationRepository.js";
import mongoose from "mongoose";

export const registerForEventService = async (studentId, eventId) => {
  if (typeof eventId !== "string" || !/^[a-fA-F0-9]{24}$/.test(eventId)) {
    throw new AppError(400, "Invalid event ID");
  }

  const event = await findEventById(eventId);

  if (!event) {
    throw new AppError(404, "Event not found");
  }

  if (event.status !== "approved") {
    throw new AppError(409, "Only approved events can accept registrations");
  }

  if (event.endDate <= new Date()) {
    throw new AppError(409, "Event registration is closed");
  }

  const existingRegistration = await findRegistration(studentId, eventId);

  if (existingRegistration) {
    throw new AppError(409, "Already registered for this event");
  }

  try {
    return await mongoose.connection.transaction(async (session) => {
      const reservedEvent = await reserveEventSeat(eventId, session);

      if (!reservedEvent) {
        throw new AppError(409, "Event is no longer available");
      }

      const registration = await createRegistration(
        studentId,
        eventId,
        session,
      );

      return registration;
    });
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError(409, "Already registered for this event");
    }
    throw err;
  }
};
