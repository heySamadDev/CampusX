import { useMyEvents } from "../hooks/useMyEvents";
import CreateEventForm from "../components/events/CreateEventForm";
import EventResubmissionForm from "../components/events/EventResubmissionForm";

const statusStyles = {
  pending: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
};

function OrganizerDashboardPage() {
  const { events, setEvents, isLoading, error } = useMyEvents();

  const handleEventCreated = (createdEvent) => {
    setEvents((previousEvents) => [createdEvent, ...previousEvents]);
  };

  const handleEventResubmitted = (updatedEvent) => {
    setEvents((previousEvents) =>
      previousEvents.map((event) =>
        event._id === updatedEvent._id ? updatedEvent : event,
      ),
    );
  };

  if (isLoading) {
    return (
      <main className="mx-auto max-w-5xl p-6">
        <p>Loading your events...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-5xl p-6">
        <p role="alert" className="text-red-600">
          {error}
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Organizer Dashboard</h1>

        <p className="mt-2 text-gray-600">
          Manage your submitted events and track their approval status.
        </p>
      </div>

      <div className="mb-8">
        <CreateEventForm onCreated={handleEventCreated} />
      </div>

      {events.length === 0 ? (
        <div className="rounded-lg border p-6 text-center">
          <h2 className="text-xl font-semibold">No events yet</h2>

          <p className="mt-2 text-gray-600">
            You haven't created any events yet.
          </p>
        </div>
      ) : (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold">My Events ({events.length})</h2>

          {events.map((event) => (
            <article
              key={event._id}
              className="rounded-lg border bg-white p-5 shadow-sm"
            >
              {event.status === "rejected" && (
                <EventResubmissionForm
                  event={event}
                  onResubmitted={handleEventResubmitted}
                />
              )}
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h3 className="text-lg font-semibold">{event.title}</h3>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                    statusStyles[event.status] ?? "bg-gray-100 text-gray-800"
                  }`}
                >
                  {event.status}
                </span>
              </div>

              <p className="mt-3 text-gray-600">{event.description}</p>

              <div className="mt-4 space-y-1 text-sm text-gray-500">
                <p>
                  <strong>Starts:</strong>{" "}
                  {new Date(event.startDate).toLocaleString()}
                </p>

                <p>
                  <strong>Ends:</strong>{" "}
                  {new Date(event.endDate).toLocaleString()}
                </p>

                <p>
                  <strong>Capacity:</strong> {event.capacity}
                </p>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}

export default OrganizerDashboardPage;
