import { useEffect, useState } from "react";
import { getMyOrganizerApplication } from "../services/organizerApplicationApi";

function useMyOrganizerApplication() {
  const [application, setApplication] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    async function loadApplication() {
      try {
        const data = await getMyOrganizerApplication();

        if (!ignore) {
          setApplication(data);
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err.response?.data?.message ||
              "Unable to load your organizer application.",
          );
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }

    loadApplication();

    return () => {
      ignore = true;
    };
  }, []);

  return {
    application,
    isLoading,
    error,
    setApplication,
  };
}

export default useMyOrganizerApplication;
