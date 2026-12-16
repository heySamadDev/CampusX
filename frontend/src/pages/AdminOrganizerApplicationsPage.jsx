import usePendingOrganizerApplications from "../hooks/usePendingOrganizerApplications";
import PageLoader from "../components/common/PageLoader";
import { useState } from "react";
import {
  approveOrganizerApplication,
  rejectOrganizerApplication,
} from "../services/organizerApplicationApi";

function AdminOrganizerApplicationsPage() {
  const { applications, setApplications, isLoading, error } =
    usePendingOrganizerApplications();

  const [approvingId, setApprovingId] = useState(null);
  const [actionError, setActionError] = useState("");

  const [rejectingId, setRejectingId] = useState(null);
  const [reviewNotes, setReviewNotes] = useState({});

  if (isLoading) {
    return <PageLoader />;
  }

  const handleApprove = async (applicationId) => {
    if (approvingId !== null || rejectingId !== null) {
      return;
    }

    setApprovingId(applicationId);
    setActionError("");

    try {
      await approveOrganizerApplication(applicationId);

      setApplications((previous) =>
        previous.filter((application) => application._id !== applicationId),
      );
    } catch (err) {
      setActionError(
        err.response?.data?.message ||
          "Unable to approve application. Please try again.",
      );
    } finally {
      setApprovingId(null);
    }
  };

  const handleReject = async (applicationId) => {
    if (approvingId !== null || rejectingId !== null) {
      return;
    }

    const reviewNote = (reviewNotes[applicationId] ?? "").trim();

    if (!reviewNote || reviewNote.length > 500) {
      setActionError(
        "Rejection reason must contain between 1 and 500 characters",
      );
      return;
    }

    setRejectingId(applicationId);
    setActionError("");

    try {
      await rejectOrganizerApplication(applicationId, reviewNote);

      setApplications((previous) =>
        previous.filter((application) => application._id !== applicationId),
      );
    } catch (err) {
      setActionError(
        err.response?.data?.message ||
          "Unable to reject application. Please try again.",
      );
    } finally {
      setRejectingId(null);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          Organizer Applications
        </h1>

        <p className="mt-2 text-gray-600">
          Review students who want to become CampusX organizers.
        </p>
      </div>

      {actionError && (
        <p
          role="alert"
          className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700"
        >
          {actionError}
        </p>
      )}

      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700"
        >
          {error}
        </p>
      ) : applications.length === 0 ? (
        <div className="rounded-lg border border-gray-200 bg-white p-6 text-center">
          <p className="text-gray-600">No pending organizer applications.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {applications.map((application) => (
            <article
              key={application._id}
              className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold text-gray-900">
                  {application.user?.name ?? "Unknown Student"}
                </h2>

                <span className="rounded-full bg-yellow-100 px-3 py-1 text-sm font-medium text-yellow-800">
                  Pending
                </span>
              </div>

              <p className="mt-2 text-sm text-gray-600">
                {application.user?.email ?? "Email unavailable"}
              </p>

              <div className="mt-5">
                <h3 className="font-medium text-gray-900">
                  Application Reason
                </h3>

                <p className="mt-2 whitespace-pre-wrap text-gray-700">
                  {application.reason}
                </p>
              </div>

              <p className="mt-5 text-sm text-gray-500">
                Submitted:{" "}
                {new Date(application.createdAt).toLocaleDateString()}
              </p>

              <button
                type="button"
                onClick={() => handleApprove(application._id)}
                disabled={approvingId !== null || rejectingId !== null}
                className="mt-5 rounded-lg bg-green-600 px-5 py-2 font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {approvingId === application._id ? "Approving..." : "Approve"}
              </button>

              <div className="mt-5 space-y-3">
                <label
                  htmlFor={`review-note-${application._id}`}
                  className="block text-sm font-medium text-gray-700"
                >
                  Rejection Reason
                </label>

                <textarea
                  id={`review-note-${application._id}`}
                  value={reviewNotes[application._id] ?? ""}
                  onChange={(event) =>
                    setReviewNotes((previous) => ({
                      ...previous,
                      [application._id]: event.target.value,
                    }))
                  }
                  maxLength={500}
                  rows={3}
                  placeholder="Explain why this application is being rejected..."
                  disabled={approvingId !== null || rejectingId !== null}
                  className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100"
                />

                <button
                  type="button"
                  onClick={() => handleReject(application._id)}
                  disabled={
                    approvingId !== null ||
                    rejectingId !== null ||
                    !(reviewNotes[application._id] ?? "").trim()
                  }
                  className="rounded-lg bg-red-600 px-5 py-2 font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {rejectingId === application._id ? "Rejecting..." : "Reject"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

export default AdminOrganizerApplicationsPage;
