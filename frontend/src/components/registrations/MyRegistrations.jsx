import { useEffect, useState } from "react";

function MyRegistrations({ registrations, onCancel, cancellingEventId }) {
  const [currentTime, setCurrentTime] = useState(() => Date.now());

  useEffect(() => {
    const intervalId = setInterval(() => {
      setCurrentTime(Date.now());
    }, 30_000);

    return () => clearInterval(intervalId);
  }, []);

  return (
    <section className="mt-10">
      <h2 className="text-2xl font-semibold text-gray-900">My Registrations</h2>

      {registrations.length === 0 ? (
        <p className="mt-4 text-gray-600">
          You haven't registered for any events yet.
        </p>
      ) : (
        <ul className="mt-4 space-y-4">
          {registrations.map((registration) => {
            const event = registration.event;

            const isCancelling = cancellingEventId === event?._id;

            const canCancel =
              event?._id &&
              event?.startDate &&
              new Date(event.startDate).getTime() > currentTime;

            return (
              <li
                key={registration._id}
                className="rounded-lg border border-gray-200 p-4"
              >
                <h3 className="text-lg font-semibold">
                  {event?.title ?? "Event unavailable"}
                </h3>

                {event?.startDate && (
                  <p className="mt-2 text-sm text-gray-600">
                    Starts:{" "}
                    <time dateTime={event.startDate}>
                      {new Date(event.startDate).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </time>
                  </p>
                )}

                {canCancel && (
                  <button
                    type="button"
                    onClick={() => onCancel(event._id)}
                    disabled={Boolean(cancellingEventId)}
                    className="mt-4 rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isCancelling ? "Cancelling..." : "Cancel Registration"}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default MyRegistrations;
