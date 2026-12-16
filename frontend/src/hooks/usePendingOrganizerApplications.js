import { useEffect, useState } from "react";
import { getPendingOrganizerApplications } from "../services/organizerApplicationApi";

function usePendingOrganizerApplications() {
  const [applications, setApplications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    async function loadApplications() {
      try {
        const data = await getPendingOrganizerApplications();

        if (!ignore) {
          setApplications(data);
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err.response?.data?.message ||
              "Unable to load pending organizer applications.",
          );
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }

    loadApplications();

    return () => {
      ignore = true;
    };
  }, []);

  return {
    applications,
    setApplications,
    isLoading,
    error,
  };
}

export default usePendingOrganizerApplications;
