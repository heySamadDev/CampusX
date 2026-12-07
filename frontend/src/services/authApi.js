import api from "../api/axiosInstance";

export const registerStudent = async (userData) => {
  const response = await api.post("/auth/register", userData);

  return response.data.data;
};
