function MyRegistrations({ registrations }) {
  return (
    <section className="mt-10">
      <h2 className="text-2xl font-semibold text-gray-900">My Registrations</h2>

      {registrations.length === 0 ? (
        <p className="mt-4 text-gray-600">
          You haven't registered for any events yet.
        </p>
      ) : (
        <ul className="mt-4 space-y-4">
          {registrations.map((registration) => (
            <li
              key={registration._id}
              className="rounded-lg border border-gray-200 p-4"
            >
              <h3 className="text-lg font-semibold">
                {registration.event?.title ?? "Event unavailable"}
              </h3>

              {registration.event?.startDate && (
                <p className="mt-2 text-sm text-gray-600">
                  Starts:{" "}
                  <time dateTime={registration.event.startDate}>
                    {new Date(registration.event.startDate).toLocaleString(
                      "en-IN",
                      {
                        dateStyle: "medium",
                        timeStyle: "short",
                      },
                    )}
                  </time>
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default MyRegistrations;
