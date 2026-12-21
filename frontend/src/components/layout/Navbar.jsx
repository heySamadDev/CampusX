import { Link, useNavigate } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import { clearUser } from "../../features/auth/authSlice";
import { useState } from "react";
import { logoutUser } from "../../services/authApi";

function Navbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { user, status } = useSelector((state) => state.auth);

  const isAuthenticated = status === "authenticated" && Boolean(user);

  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);
    setLogoutError("");

    try {
      await logoutUser();

      dispatch(clearUser());
      navigate("/", { replace: true });
    } catch {
      setLogoutError("Logout failed. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="border-b border-gray-200 bg-white">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-4xl items-center justify-between p-4"
      >
        <Link to="/" className="text-xl font-bold text-blue-600">
          CampusX
        </Link>

        <div className="flex items-center gap-4">
          {isAuthenticated ? (
            <>
              {user.role === "student" && (
                <>
                  <Link
                    to="/my-registrations"
                    className="text-sm hover:text-blue-600"
                  >
                    My Registrations
                  </Link>

                  <Link
                    to="/become-organizer"
                    className="text-sm hover:text-blue-600"
                  >
                    Become Organizer
                  </Link>
                </>
              )}

              {user.role === "organizer" && (
                <Link
                  to="/organizer/dashboard"
                  className="text-sm hover:text-blue-600"
                >
                  Organizer Dashboard
                </Link>
              )}

              {user.role === "admin" && (
                <>
                  <Link
                    to="/admin/organizer-applications"
                    className="text-sm hover:text-blue-600"
                  >
                    Organizer Applications
                  </Link>

                  <Link
                    to="/admin/events"
                    className="text-sm hover:text-blue-600"
                  >
                    Event Reviews
                  </Link>
                </>
              )}

              <span className="text-sm text-gray-600">{user.name}</span>

              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="rounded-md bg-red-600 px-3 py-2 text-sm text-white disabled:opacity-50"
              >
                {loggingOut ? "Logging out..." : "Logout"}
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm hover:text-blue-600">
                Login
              </Link>

              <Link to="/register" className="text-sm hover:text-blue-600">
                Register
              </Link>
            </>
          )}
        </div>
      </nav>
      {logoutError && (
        <p role="alert" className="pb-3 text-center text-sm text-red-600">
          {logoutError}
        </p>
      )}
    </header>
  );
}

export default Navbar;
