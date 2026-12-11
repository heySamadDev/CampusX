import api from "../api/axiosInstance";

export const registerForEvent = async (eventId) => {
  const response = await api.post(`/events/${eventId}/register`, undefined, {
    headers: {
      "X-CampusX-CSRF": "1",
    },
  });

  return response.data.data;
};

export const getMyRegistrations = async () => {
  const response = await api.get("/registrations/me");

  return response.data.data;
};

export const cancelEventRegistration = async (eventId) => {
  const response = await api.delete(`/events/${eventId}/register`, {
    headers: {
      "X-CampusX-CSRF": "1",
    },
  });

  return response.data.data;
};
