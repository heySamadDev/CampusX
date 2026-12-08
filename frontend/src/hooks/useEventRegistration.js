import { useState } from "react";
import { registerForEvent } from "../services/RegistrationApi";

export function useEventRegistration(accessToken, role) {
  const [registeringEventId, setRegisteringEventId] = useState(null);
  const [registrationMessage, setRegistrationMessage] = useState("");
  const [registrationError, setRegistrationError] = useState("");

  async function handleRegister(eventId) {
    if (!accessToken || role !== "student" || registeringEventId) {
      return;
    }

    setRegisteringEventId(eventId);
    setRegistrationMessage("");
    setRegistrationError("");

    try {
      await registerForEvent(eventId, accessToken);

      setRegistrationMessage(
        "Event registration confirmed. Your seat has been reserved.",
      );
    } catch (err) {
      setRegistrationError(
        err.response?.data?.message || "Registration failed. Please try again.",
      );
    } finally {
      setRegisteringEventId(null);
    }
  }

  return {
    handleRegister,
    registeringEventId,
    registrationMessage,
    registrationError,
  };
}
