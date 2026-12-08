function EventCard({ event, onRegister, isRegistering = false }) {
  return (
    <article className="rounded-lg border border-gray-200 p-5 shadow-sm">
      <h3 className="text-xl font-semibold text-gray-900">{event.title}</h3>

      <p className="mt-2 text-gray-600">{event.description}</p>

      <p className="mt-3 text-sm text-gray-500">
        Starts:{" "}
        <time dateTime={event.startDate}>
          {new Date(event.startDate).toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short",
          })}
        </time>
      </p>

      <p className="mt-2 text-sm text-gray-500">
        Maximum capacity: {event.capacity}
      </p>

      {onRegister && (
        <button
          type="button"
          onClick={() => onRegister(event._id)}
          disabled={isRegistering}
          className="mt-4 rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isRegistering ? "Registering..." : "Register"}
        </button>
      )}
    </article>
  );
}

export default EventCard;
