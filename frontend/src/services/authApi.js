import api from "../api/axiosInstance";

export const registerStudent = async (userData) => {
  const response = await api.post("/auth/register", userData);

  return response.data.data;
};

export const loginUser = async (credentials) => {
  const response = await api.post("/auth/login", credentials);

  return response.data.data;
};

export const getCurrentUser = async () => {
  const response = await api.get("/auth/me");

  return response.data.data;
};

export const logoutUser = async () => {
  const response = await api.post("/auth/logout", undefined, {
    headers: {
      "X-CampusX-CSRF": "1",
    },
  });
  return response.data;
};
