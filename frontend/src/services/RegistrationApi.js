import api from "../api/axiosInstance";

export const registerForEvent = async (eventId, accessToken) => {
  const response = await api.post(`/events/${eventId}/register`, undefined, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  return response.data.data;
};

export const getMyRegistrations = async (accessToken) => {
  const response = await api.get("/registrations/me", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  return response.data.data;
};
