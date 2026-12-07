import api from "../api/axiosInstance";

export const getApprovedEvents = async () => {
  const response = await api.get("/events");

  if (!Array.isArray(response.data.data)) {
    throw new Error("Invalid events response");
  }

  return response.data.data;
};
