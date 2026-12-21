import { useState } from "react";
import { usePendingEvents } from "../hooks/usePendingEvents";
import {
  approveOrganizerEvent,
  rejectOrganizerEvent,
} from "../services/organizerEventApi";

function AdminEventReviewPage() {
  const { events, setEvents, isLoading, error } = usePendingEvents();

  const [rejectionReasons, setRejectionReasons] = useState({});
  const [processingEventId, setProcessingEventId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");

  const handleApprove = async (eventId) => {
    if (processingEventId) return;

    setActionError("");
    setSuccess("");
    setProcessingEventId(eventId);

    try {
      await approveOrganizerEvent(eventId);

      setEvents((previousEvents) =>
        previousEvents.filter((event) => event._id !== eventId),
      );

      setSuccess("Event approved successfully");
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to approve event");
    } finally {
      setProcessingEventId(null);
    }
  };

  const handleReject = async (eventId) => {
    if (processingEventId) return;

    setActionError("");
    setSuccess("");

    const reason = rejectionReasons[eventId]?.trim() || "";

    if (!reason) {
      setActionError("Please provide a rejection reason");
      return;
    }

    setProcessingEventId(eventId);

    try {
      await rejectOrganizerEvent(eventId, reason);

      setEvents((previousEvents) =>
        previousEvents.filter((event) => event._id !== eventId),
      );

      setSuccess("Event rejected successfully");
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to reject event");
    } finally {
      setProcessingEventId(null);
    }
  };

  if (isLoading) {
    return (
      <main className="mx-auto max-w-5xl p-6">
        <p>Loading pending events...</p>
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
        <h1 className="text-3xl font-bold">Admin Event Review</h1>

        <p className="mt-2 text-gray-600">
          Review events submitted by organizers before publication.
        </p>
      </div>

      {actionError && (
        <p role="alert" className="mb-4 text-red-600">
          {actionError}
        </p>
      )}

      {success && (
        <p role="status" className="mb-4 text-green-700">
          {success}
        </p>
      )}

      {events.length === 0 ? (
        <div className="rounded-lg border p-6 text-center">
          <h2 className="text-xl font-semibold">No pending events</h2>

          <p className="mt-2 text-gray-600">
            All submitted events have been reviewed.
          </p>
        </div>
      ) : (
        <section className="space-y-5">
          <h2 className="text-xl font-semibold">
            Pending Events ({events.length})
          </h2>

          {events.map((event) => (
            <article
              key={event._id}
              className="rounded-lg border bg-white p-6 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-xl font-semibold">{event.title}</h3>

                <span className="rounded-full bg-yellow-100 px-3 py-1 text-sm font-medium text-yellow-800">
                  Pending
                </span>
              </div>

              <p className="mt-3 text-gray-600">{event.description}</p>

              <div className="mt-4 space-y-1 text-sm text-gray-600">
                <p>
                  <strong>Start:</strong>{" "}
                  {new Date(event.startDate).toLocaleString()}
                </p>

                <p>
                  <strong>End:</strong>{" "}
                  {new Date(event.endDate).toLocaleString()}
                </p>

                <p>
                  <strong>Capacity:</strong> {event.capacity}
                </p>
              </div>

              <div className="mt-6 space-y-4 border-t pt-4">
                <button
                  type="button"
                  onClick={() => handleApprove(event._id)}
                  disabled={processingEventId !== null}
                  className="rounded bg-green-600 px-4 py-2 font-medium text-white disabled:opacity-50"
                >
                  {processingEventId === event._id
                    ? "Processing..."
                    : "Approve Event"}
                </button>

                <div>
                  <label
                    htmlFor={`rejection-reason-${event._id}`}
                    className="mb-2 block font-medium"
                  >
                    Rejection Reason
                  </label>

                  <textarea
                    id={`rejection-reason-${event._id}`}
                    value={rejectionReasons[event._id] || ""}
                    onChange={(e) =>
                      setRejectionReasons((previous) => ({
                        ...previous,
                        [event._id]: e.target.value,
                      }))
                    }
                    rows={3}
                    placeholder="Explain why this event cannot be approved"
                    className="w-full rounded border p-3"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => handleReject(event._id)}
                  disabled={processingEventId !== null}
                  className="rounded bg-red-600 px-4 py-2 font-medium text-white disabled:opacity-50"
                >
                  {processingEventId === event._id
                    ? "Processing..."
                    : "Reject Event"}
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}

export default AdminEventReviewPage;
