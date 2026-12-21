import { useEffect, useState } from "react";
import { getMyEvents } from "../services/organizerEventApi";

export const useMyEvents = () => {
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    const loadEvents = async () => {
      try {
        const data = await getMyEvents();

        if (!ignore) {
          setEvents(data);
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err.response?.data?.message || "Failed to load organizer events",
          );
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    };

    loadEvents();

    return () => {
      ignore = true;
    };
  }, []);

  return {
    events,
    setEvents,
    isLoading,
    error,
  };
};
