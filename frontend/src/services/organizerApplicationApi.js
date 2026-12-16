import api from "../api/axiosInstance";

export const submitOrganizerApplication = async (reason) => {
  const response = await api.post(
    "/organizer-applications",
    { reason },
    {
      headers: {
        "X-CampusX-CSRF": "1",
      },
    },
  );

  return response.data.data;
};

export const getMyOrganizerApplication = async () => {
  const response = await api.get("/organizer-applications/me");

  return response.data.data;
};

export const resubmitOrganizerApplication = async (reason) => {
  const response = await api.patch(
    "/organizer-applications/resubmit",
    { reason },
    {
      headers: {
        "X-CampusX-CSRF": "1",
      },
    },
  );

  return response.data.data;
};

export const getPendingOrganizerApplications = async () => {
  const response = await api.get("/organizer-applications/pending");

  return response.data.data;
};

export const approveOrganizerApplication = async (applicationId) => {
  const response = await api.patch(
    `/organizer-applications/${applicationId}/approve`,
    {},
    {
      headers: {
        "X-CampusX-CSRF": "1",
      },
    },
  );

  return response.data.data;
};

export const rejectOrganizerApplication = async (applicationId, reviewNote) => {
  const response = await api.patch(
    `/organizer-applications/${applicationId}/reject`,
    { reviewNote },
    {
      headers: {
        "X-CampusX-CSRF": "1",
      },
    },
  );

  return response.data.data;
};
