import { Link, useNavigate } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import { clearUser } from "../../features/auth/authSlice";

function Navbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { user, accessToken } = useSelector((state) => state.auth);
  const isAuthenticated = Boolean(user && accessToken);

  function handleLogout() {
    dispatch(clearUser());
    navigate("/", { replace: true });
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
                <Link
                  to="/my-registrations"
                  className="text-sm hover:text-blue-600"
                >
                  My Registrations
                </Link>
              )}

              <span className="text-sm text-gray-600">{user.name}</span>

              <button
                type="button"
                onClick={handleLogout}
                className="rounded-md bg-red-600 px-3 py-2 text-sm text-white"
              >
                Logout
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
    </header>
  );
}

export default Navbar;
