import { useEffect, useState } from "react";
import {
  getMyRegistrations,
  cancelEventRegistration,
} from "../services/RegistrationApi";

export function useMyRegistrations() {
  const [registrations, setRegistrations] = useState([]);
  const [registrationsLoading, setRegistrationsLoading] = useState(false);
  const [registrationsError, setRegistrationsError] = useState("");

  const [cancellingEventId, setCancellingEventId] = useState(null);
  const [cancellationError, setCancellationError] = useState("");
  const [cancellationMessage, setCancellationMessage] = useState("");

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

  const handleCancelRegistration = async (eventId) => {
    if (!eventId || cancellingEventId) {
      return;
    }

    setCancellingEventId(eventId);
    setCancellationError("");
    setCancellationMessage("");

    try {
      await cancelEventRegistration(eventId);

      setRegistrations((current) =>
        current.filter((registration) => registration.event?._id !== eventId),
      );

      setCancellationMessage("Registration cancelled successfully.");
    } catch {
      setCancellationError("Failed to cancel registration. Please try again.");
    } finally {
      setCancellingEventId(null);
    }
  };

  return {
    registrations,
    registrationsLoading,
    registrationsError,
    handleCancelRegistration,
    cancellingEventId,
    cancellationError,
    cancellationMessage,
  };
}
