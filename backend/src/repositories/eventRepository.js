import { Event } from "../models/Event.js";

export const createEvent = (eventData) => {
  return Event.create(eventData);
};

export const findApprovedEvents = () => {
  return Event.find({
    status: "approved",
    startDate: { $gt: new Date() },
  })
    .sort({ startDate: 1 })
    .select("title description startDate endDate capacity");
};

export const findPendingEvents = () => {
  return Event.find({ status: "pending" }).sort({ createdAt: 1 });
};

export const findEventById = (eventId) => {
  return Event.findById(eventId);
};

export const approvePendingEvent = (eventId) => {
  return Event.findOneAndUpdate(
    {
      _id: eventId,
      status: "pending",
    },
    {
      $set: {
        status: "approved",
      },
      $push: {
        reviewHistory: {
          decision: "approved",
        },
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );
};

export const rejectPendingEvent = (eventId, reason) => {
  return Event.findOneAndUpdate(
    { _id: eventId, status: "pending" },
    {
      $set: { status: "rejected", rejectionReason: reason },
      $inc: { rejectionCount: 1 },
      $push: { reviewHistory: { decision: "rejected", reason } },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );
};

export const resubmitRejectedEvent = (eventId, organizerId, updatedFields) => {
  return Event.findOneAndUpdate(
    {
      _id: eventId,
      organizer: organizerId,
      status: "rejected",
      rejectionCount: { $lt: 3 },
    },
    {
      $set: {
        ...updatedFields,
        status: "pending",
        rejectionReason: null,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );
};

export const reserveEventSeat = (eventId, session) => {
  return Event.findOneAndUpdate(
    {
      _id: eventId,
      status: "approved",
      endDate: { $gt: new Date() },
      $expr: { $lt: ["$registeredCount", "$capacity"] },
    },
    {
      $inc: { registeredCount: 1 },
    },
    {
      returnDocument: "after",
      session,
    },
  );
};

export const releaseEventSeat = (eventId, session) => {
  return Event.findOneAndUpdate(
    {
      _id: eventId,
      startDate: { $gt: new Date() },
      registeredCount: { $gt: 0 },
    },
    {
      $inc: { registeredCount: -1 },
    },
    {
      returnDocument: "after",
      session,
    },
  );
};

export const findEventsByOrganizer = (organizerId) => {
  return Event.find({
    organizer: organizerId,
  }).sort({
    createdAt: -1,
  });
};
