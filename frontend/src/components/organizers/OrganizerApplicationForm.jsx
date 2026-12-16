import { useState } from "react";
import { submitOrganizerApplication } from "../../services/organizerApplicationApi";

function OrganizerApplicationForm() {
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  const normalizedReason = reason.trim();

  const isValid =
    normalizedReason.length >= 1 && normalizedReason.length <= 500;

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!isValid || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      await submitOrganizerApplication(normalizedReason);

      setIsSubmitted(true);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to submit your application. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitted) {
    return (
      <div
        role="status"
        className="rounded-lg border border-green-200 bg-green-50 p-6"
      >
        <h2 className="text-xl font-semibold text-green-800">
          Application Submitted!
        </h2>

        <p className="mt-2 text-green-700">
          Your organizer application has been submitted for admin review.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto max-w-xl space-y-5 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
    >
      <div>
        <h2 className="text-2xl font-bold text-gray-900">
          Become an Organizer
        </h2>

        <p className="mt-2 text-sm text-gray-600">
          Tell us why you want to organize events on CampusX.
        </p>
      </div>

      <div>
        <label
          htmlFor="organizer-reason"
          className="mb-2 block text-sm font-medium text-gray-700"
        >
          Why do you want to become an organizer?
        </label>

        <textarea
          id="organizer-reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={500}
          rows={5}
          required
          placeholder="Describe your motivation and the events you would like to organize..."
          className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />

        <p className="mt-1 text-right text-xs text-gray-500">
          {reason.length}/500 characters
        </p>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={!isValid || isSubmitting}
        className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isSubmitting ? "Submitting..." : "Submit Application"}
      </button>
    </form>
  );
}

export default OrganizerApplicationForm;
