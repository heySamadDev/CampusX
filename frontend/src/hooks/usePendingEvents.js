import { useEffect, useState } from "react";
import { getPendingEventsForReview } from "../services/organizerEventApi";

export const usePendingEvents = () => {
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    const loadPendingEvents = async () => {
      try {
        const data = await getPendingEventsForReview();

        if (!ignore) {
          setEvents(data);
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err.response?.data?.message || "Failed to load pending events",
          );
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    };

    loadPendingEvents();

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
