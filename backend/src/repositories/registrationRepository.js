import { Registration } from "../models/Registration.js";

export const createRegistration = (studentId, eventId, session) => {
  const registration = new Registration({
    student: studentId,
    event: eventId,
  });

  return registration.save({ session });
};

export const findRegistration = (studentId, eventId) => {
  return Registration.findOne({
    student: studentId,
    event: eventId,
  });
};

export const countEventRegistrations = (eventId) => {
  return Registration.countDocuments({ event: eventId });
};

export const deleteRegistration = (studentId, eventId, session) => {
  return Registration.findOneAndDelete(
    {
      student: studentId,
      event: eventId,
    },
    {
      session,
    },
  );
};

export const findRegistrationsByStudent = (studentId) => {
  return Registration.find({
    student: studentId,
  }).populate("event", "title startDate endDate");
};
