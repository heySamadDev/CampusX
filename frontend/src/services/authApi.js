import api from "../api/axiosInstance";

export const registerStudent = async (userData) => {
  const response = await api.post("/auth/register", userData);

  return response.data.data;
};

export const loginUser = async (credentials) => {
  const response = await api.post("/auth/login", credentials);

  return response.data.data;
};

export const getCurrentUser = async (accessToken) => {
  const response = await api.get("/auth/me", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  return response.data.data;
};
