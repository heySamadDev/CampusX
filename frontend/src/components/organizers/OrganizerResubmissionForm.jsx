import { useState } from "react";
import { resubmitOrganizerApplication } from "../../services/organizerApplicationApi";

function OrganizerResubmissionForm({ initialReason, onResubmitted }) {
  const [reason, setReason] = useState(initialReason || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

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
      const updatedApplication =
        await resubmitOrganizerApplication(normalizedReason);

      onResubmitted(updatedApplication);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to resubmit your application. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-6 space-y-4 rounded-lg border border-gray-200 bg-white p-5"
    >
      <div>
        <h3 className="text-lg font-semibold text-gray-900">
          Resubmit Your Application
        </h3>

        <p className="mt-1 text-sm text-gray-600">
          Update your application reason based on the administrator's feedback.
        </p>
      </div>

      <div>
        <label
          htmlFor="resubmission-reason"
          className="mb-2 block text-sm font-medium text-gray-700"
        >
          Updated Application Reason
        </label>

        <textarea
          id="resubmission-reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={500}
          rows={5}
          required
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
        {isSubmitting ? "Resubmitting..." : "Resubmit Application"}
      </button>
    </form>
  );
}

export default OrganizerResubmissionForm;
