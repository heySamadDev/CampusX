import { useEffect, useState } from "react";
import { getApprovedEvents } from "./services/eventApi";
import EventCard from "./components/events/EventCard";
import RegisterForm from "./components/auth/RegisterForm";

function App() {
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
            <EventCard key={event._id} event={event} />
          ))}
        </div>
      )}
      <RegisterForm />
    </main>
  );
}

export default App;
