import { useState } from "react";
import { createOrganizerEvent } from "../../services/organizerEventApi";

const initialForm = {
  title: "",
  description: "",
  startDate: "",
  endDate: "",
  capacity: "",
};

function CreateEventForm({ onCreated }) {
  const [form, setForm] = useState(initialForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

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
      const createdEvent = await createOrganizerEvent({
        title: form.title.trim(),
        description: form.description.trim(),
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        capacity,
      });

      setSuccess("Event submitted for admin approval");
      setForm(initialForm);

      onCreated?.(createdEvent);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to create event. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="rounded-lg border bg-white p-6 shadow-sm">
      <h2 className="mb-4 text-xl font-semibold">Create New Event</h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="title" className="mb-1 block font-medium">
            Event Title
          </label>

          <input
            id="title"
            name="title"
            type="text"
            value={form.title}
            onChange={handleChange}
            required
            className="w-full rounded border p-2"
          />
        </div>

        <div>
          <label htmlFor="description" className="mb-1 block font-medium">
            Description
          </label>

          <textarea
            id="description"
            name="description"
            value={form.description}
            onChange={handleChange}
            required
            rows={4}
            className="w-full rounded border p-2"
          />
        </div>

        <div>
          <label htmlFor="startDate" className="mb-1 block font-medium">
            Start Date & Time
          </label>

          <input
            id="startDate"
            name="startDate"
            type="datetime-local"
            value={form.startDate}
            onChange={handleChange}
            required
            className="w-full rounded border p-2"
          />
        </div>

        <div>
          <label htmlFor="endDate" className="mb-1 block font-medium">
            End Date & Time
          </label>

          <input
            id="endDate"
            name="endDate"
            type="datetime-local"
            value={form.endDate}
            onChange={handleChange}
            required
            className="w-full rounded border p-2"
          />
        </div>

        <div>
          <label htmlFor="capacity" className="mb-1 block font-medium">
            Capacity
          </label>

          <input
            id="capacity"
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
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}

        {success && (
          <p role="status" className="text-sm text-green-700">
            {success}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded bg-blue-600 px-4 py-2 font-medium text-white disabled:opacity-50"
        >
          {isSubmitting ? "Submitting..." : "Submit Event"}
        </button>
      </form>
    </section>
  );
}

export default CreateEventForm;
