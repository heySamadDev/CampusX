import api from "../api/axiosInstance";

export const getMyEvents = async () => {
  const response = await api.get("/events/mine");

  return response.data.data;
};

export const createOrganizerEvent = async (eventData) => {
  const response = await api.post("/events", eventData, {
    headers: {
      "X-CampusX-CSRF": "1",
    },
  });

  return response.data.data;
};

export const getPendingEventsForReview = async () => {
  const response = await api.get("/events/pending");

  return response.data.data;
};

export const approveOrganizerEvent = async (eventId) => {
  const response = await api.patch(
    `/events/${eventId}/approve`,
    {},
    {
      headers: {
        "X-CampusX-CSRF": "1",
      },
    },
  );

  return response.data.data;
};

export const rejectOrganizerEvent = async (eventId, reason) => {
  const response = await api.patch(
    `/events/${eventId}/reject`,
    { reason },
    {
      headers: {
        "X-CampusX-CSRF": "1",
      },
    },
  );

  return response.data.data;
};

export const resubmitOrganizerEvent = async (eventId, eventData) => {
  const response = await api.patch(`/events/${eventId}/resubmit`, eventData, {
    headers: {
      "X-CampusX-CSRF": "1",
    },
  });

  return response.data.data;
};
