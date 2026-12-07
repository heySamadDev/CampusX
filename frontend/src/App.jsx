import { useEffect, useState } from "react";
import { getApprovedEvents } from "./services/eventApi";
import EventCard from "./components/events/EventCard";
import RegisterForm from "./components/auth/RegisterForm";
import LoginForm from "./components/auth/LoginForm";
import { getCurrentUser } from "./services/authApi";
import { useDispatch, useSelector } from "react-redux";
import { setUser, clearUser } from "./features/auth/authSlice";

function App() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [session, setSession] = useState(null);

  const [verification, setVerification] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);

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

  const handleLogout = () => {
    setVerification("");
    dispatch(clearUser());
    setSession(null);
  };

  const handleVerifySession = async () => {
    if (!session || !user || isVerifying) return;

    setIsVerifying(true);
    setVerification("");

    try {
      const verifiedUser = await getCurrentUser(session.accessToken);

      if (verifiedUser.id !== user.id || verifiedUser.role !== user.role) {
        throw new Error("User information mismatch");
      }

      setVerification(`Backend verified your ${verifiedUser.role} account.`);
    } catch {
      setVerification("Session verification failed.");
    } finally {
      setIsVerifying(false);
    }
  };

  const handleLogin = ({ safeUser, accessToken }) => {
    dispatch(setUser(safeUser));

    setSession({ accessToken });
  };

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

      {session ? (
        <div className="space-y-4">
          <p role="status" className="text-green-700">
            Signed in as {user.name} ({user.role})
          </p>

          <button
            type="button"
            onClick={handleLogout}
            className="rounded-md bg-red-600 px-4 py-2 font-medium text-white hover:bg-red-700"
          >
            Logout
          </button>

          <button
            type="button"
            onClick={handleVerifySession}
            disabled={isVerifying}
            className="ml-3 rounded-md bg-blue-600 px-4 py-2 font-medium text-white disabled:opacity-50"
          >
            {isVerifying ? "Verifying..." : "Verify Session"}
          </button>

          {verification && (
            <p role="status" className="mt-3 text-sm">
              {verification}
            </p>
          )}
        </div>
      ) : (
        <LoginForm onLogin={handleLogin} />
      )}
    </main>
  );
}

export default App;
