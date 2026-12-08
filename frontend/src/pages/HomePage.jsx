import { useApprovedEvents } from "../hooks/useApprovedEvents";
import EventCard from "../components/events/EventCard";
import { useSelector } from "react-redux";
import { useEventRegistration } from "../hooks/useEventRegistration";

function HomePage() {
  const { events, loading, error } = useApprovedEvents();
  const { user, accessToken } = useSelector((state) => state.auth);
  const {
    handleRegister,
    registeringEventId,
    registrationMessage,
    registrationError,
  } = useEventRegistration(accessToken, user?.role);

  return (
    <main className="mx-auto max-w-4xl p-6">
      <h1 className="text-4xl font-bold text-blue-600">CampusX</h1>

      <p>Discover and manage campus events.</p>

      <h2 className="mt-8 text-2xl font-semibold">Upcoming Events</h2>

      {loading && <p>Loading events...</p>}

      {error && <p role="alert">{error}</p>}

      {!loading && !error && events.length === 0 && (
        <p>No upcoming events available.</p>
      )}

      {!loading && !error && events.length > 0 && (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {events.map((event) => (
            <EventCard
              key={event._id}
              event={event}
              onRegister={
                accessToken && user?.role === "student"
                  ? handleRegister
                  : undefined
              }
              isRegistering={registeringEventId === event._id}
            />
          ))}
        </div>
      )}

      {registrationMessage && (
        <p role="status" className="mt-4 text-sm text-green-700">
          {registrationMessage}
        </p>
      )}

      {registrationError && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {registrationError}
        </p>
      )}
    </main>
  );
}

export default HomePage;
