import { useMyRegistrations } from "../hooks/useMyRegistrations";
import MyRegistrations from "../components/registrations/MyRegistrations";

function MyRegistrationsPage() {
  const {
    registrations,
    registrationsLoading,
    registrationsError,
    handleCancelRegistration,
    cancellingEventId,
    cancellationError,
    cancellationMessage,
  } = useMyRegistrations();

  return (
    <main className="mx-auto max-w-4xl p-6">
      {cancellationError && (
        <p role="alert" className="mb-4 text-red-600">
          {cancellationError}
        </p>
      )}

      {cancellationMessage && (
        <p role="status" className="mb-4 text-green-700">
          {cancellationMessage}
        </p>
      )}

      {registrationsLoading ? (
        <p role="status">Loading your registrations...</p>
      ) : registrationsError ? (
        <p role="alert" className="text-red-600">
          {registrationsError}
        </p>
      ) : (
        <MyRegistrations
          registrations={registrations}
          onCancel={handleCancelRegistration}
          cancellingEventId={cancellingEventId}
        />
      )}
    </main>
  );
}

export default MyRegistrationsPage;
