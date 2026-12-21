import { useState } from "react";
import { resubmitOrganizerEvent } from "../../services/organizerEventApi";

const toLocalDateTime = (value) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const pad = (number) => String(number).padStart(2, "0");

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

function EventResubmissionForm({ event, onResubmitted }) {
  const [form, setForm] = useState(() => ({
    title: event.title ?? "",
    description: event.description ?? "",
    startDate: toLocalDateTime(event.startDate),
    endDate: toLocalDateTime(event.endDate),
    capacity: String(event.capacity ?? ""),
  }));

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const resubmissionBlocked = event.rejectionCount >= 3;

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting || resubmissionBlocked) {
      return;
    }

    setError("");

    const startDate = new Date(form.startDate);
    const endDate = new Date(form.endDate);
    const capacity = Number(form.capacity);

    if (!form.title.trim() || !form.description.trim()) {
      setError("Title and description are required");
      return;
    }

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      setError("Please provide valid event dates");
      return;
    }

    if (startDate <= new Date()) {
      setError("Event start date must be in the future");
      return;
    }

    if (endDate <= startDate) {
      setError("Event end date must be after start date");
      return;
    }

    if (!Number.isInteger(capacity) || capacity < 1) {
      setError("Capacity must be a positive integer");
      return;
    }

    setIsSubmitting(true);

    try {
      const updatedEvent = await resubmitOrganizerEvent(event._id, {
        title: form.title.trim(),
        description: form.description.trim(),
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        capacity,
      });

      onResubmitted?.(updatedEvent);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to resubmit event. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="mt-5 rounded-lg border p-5">
      <h4 className="mb-4 text-lg font-semibold">Edit and Resubmit Event</h4>

      {event.rejectionReason && (
        <div className="mb-5 rounded border border-red-200 bg-red-50 p-4">
          <p className="font-semibold text-red-800">Administrator Feedback</p>

          <p className="mt-2 text-red-700">{event.rejectionReason}</p>
        </div>
      )}

      {resubmissionBlocked ? (
        <p role="alert" className="text-red-700">
          This event cannot be resubmitted after three rejections.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor={`title-${event._id}`}
              className="mb-1 block font-medium"
            >
              Event Title
            </label>

            <input
              id={`title-${event._id}`}
              name="title"
              type="text"
              value={form.title}
              onChange={handleChange}
              required
              className="w-full rounded border p-2"
            />
          </div>

          <div>
            <label
              htmlFor={`description-${event._id}`}
              className="mb-1 block font-medium"
            >
              Description
            </label>

            <textarea
              id={`description-${event._id}`}
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={4}
              required
              className="w-full rounded border p-2"
            />
          </div>

          <div>
            <label
              htmlFor={`startDate-${event._id}`}
              className="mb-1 block font-medium"
            >
              Start Date & Time
            </label>

            <input
              id={`startDate-${event._id}`}
              name="startDate"
              type="datetime-local"
              value={form.startDate}
              onChange={handleChange}
              required
              className="w-full rounded border p-2"
            />
          </div>

          <div>
            <label
              htmlFor={`endDate-${event._id}`}
              className="mb-1 block font-medium"
            >
              End Date & Time
            </label>

            <input
              id={`endDate-${event._id}`}
              name="endDate"
              type="datetime-local"
              value={form.endDate}
              onChange={handleChange}
              required
              className="w-full rounded border p-2"
            />
          </div>

          <div>
            <label
              htmlFor={`capacity-${event._id}`}
              className="mb-1 block font-medium"
            >
              Capacity
            </label>

            <input
              id={`capacity-${event._id}`}
              name="capacity"
              type="number"
              min="1"
              step="1"
              value={form.capacity}
              onChange={handleChange}
              required
              className="w-full rounded border p-2"
            />
          </div>

          {error && (
            <p role="alert" className="text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded bg-blue-600 px-4 py-2 font-medium text-white disabled:opacity-50"
          >
            {isSubmitting ? "Resubmitting..." : "Resubmit Event"}
          </button>
        </form>
      )}
    </section>
  );
}

export default EventResubmissionForm;
