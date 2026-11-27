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
