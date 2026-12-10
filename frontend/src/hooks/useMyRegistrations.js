import { useEffect, useState } from "react";
import { getMyRegistrations } from "../services/RegistrationApi";

export function useMyRegistrations() {
  const [registrations, setRegistrations] = useState([]);
  const [registrationsLoading, setRegistrationsLoading] = useState(false);
  const [registrationsError, setRegistrationsError] = useState("");

  useEffect(() => {
    let ignore = false;

    const fetchRegistrations = async () => {
      setRegistrationsLoading(true);
      setRegistrationsError("");

      try {
        const data = await getMyRegistrations();

        if (!Array.isArray(data)) {
          throw new Error("Invalid registrations response");
        }

        if (!ignore) {
          setRegistrations(data);
        }
      } catch {
        if (!ignore) {
          setRegistrationsError("Failed to load registrations.");
        }
      } finally {
        if (!ignore) {
          setRegistrationsLoading(false);
        }
      }
    };

    fetchRegistrations();

    return () => {
      ignore = true;
    };
  }, []);

  return {
    registrations,
    registrationsLoading,
    registrationsError,
  };
}
