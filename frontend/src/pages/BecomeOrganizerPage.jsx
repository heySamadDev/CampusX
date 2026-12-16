import OrganizerApplicationForm from "../components/organizers/OrganizerApplicationForm";
import PageLoader from "../components/common/PageLoader";
import useMyOrganizerApplication from "../hooks/useMyOrganizerApplication";
import OrganizerResubmissionForm from "../components/organizers/OrganizerResubmissionForm";

function BecomeOrganizerPage() {
  const { application, isLoading, error, setApplication } =
    useMyOrganizerApplication();

  if (isLoading) {
    return <PageLoader />;
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-gray-900">
          Become a CampusX Organizer
        </h1>

        <p className="mt-3 text-gray-600">
          Apply to organize events and build your campus community.
        </p>
      </div>

      {error ? (
        <p role="alert" className="text-center text-red-600">
          {error}
        </p>
      ) : !application ? (
        <OrganizerApplicationForm />
      ) : application.status === "pending" ? (
        <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-6">
          <h2 className="text-xl font-semibold text-yellow-800">
            Application Pending
          </h2>

          <p className="mt-2 text-yellow-700">
            Your organizer application is awaiting administrator review.
          </p>

          <p className="mt-4 text-sm text-gray-700">
            <strong>Your reason:</strong> {application.reason}
          </p>
        </div>
      ) : application.status === "approved" ? (
        <div className="rounded-lg border border-green-200 bg-green-50 p-6">
          <h2 className="text-xl font-semibold text-green-800">
            Application Approved!
          </h2>

          <p className="mt-2 text-green-700">
            Your organizer application has been approved.
          </p>
        </div>
      ) : application.status === "rejected" ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-6">
          <h2 className="text-xl font-semibold text-red-800">
            Application Rejected
          </h2>

          <p className="mt-2 text-red-700">
            Your application was not approved.
          </p>

          <p className="mt-4 text-sm text-gray-700">
            <strong>Admin feedback:</strong>{" "}
            {application.reviewNote || "No feedback provided."}
          </p>

          <OrganizerResubmissionForm
            initialReason={application.reason}
            onResubmitted={setApplication}
          />
        </div>
      ) : (
        <p className="text-center text-gray-600">
          Unable to determine application status.
        </p>
      )}
    </main>
  );
}

export default BecomeOrganizerPage;
