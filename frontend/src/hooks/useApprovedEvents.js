import { useEffect, useState } from "react";
import { getApprovedEvents } from "../services/eventApi";

export function useApprovedEvents() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    const fetchEvents = async () => {
      try {
        const data = await getApprovedEvents();

        if (!ignore) {
          setEvents(data);
        }
      } catch {
        if (!ignore) {
          setError("Failed to load events.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchEvents();

    return () => {
      ignore = true;
    };
  }, []);

  return { events, loading, error };
}
