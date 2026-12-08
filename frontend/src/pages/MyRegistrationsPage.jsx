import { useSelector } from "react-redux";
import { useMyRegistrations } from "../hooks/useMyRegistrations";
import MyRegistrations from "../components/registrations/MyRegistrations";

function MyRegistrationsPage() {
  const accessToken = useSelector((state) => state.auth.accessToken);

  const { registrations, registrationsLoading, registrationsError } =
    useMyRegistrations(accessToken, "student");

  return (
    <main className="mx-auto max-w-4xl p-6">
      {registrationsLoading ? (
        <p role="status">Loading your registrations...</p>
      ) : registrationsError ? (
        <p role="alert" className="text-red-600">
          {registrationsError}
        </p>
      ) : (
        <MyRegistrations registrations={registrations} />
      )}
    </main>
  );
}

export default MyRegistrationsPage;
