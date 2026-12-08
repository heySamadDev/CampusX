import { Link, useNavigate } from "react-router";
import LoginForm from "../components/auth/LoginForm";
import { setCredentials } from "../features/auth/authSlice";
import { useDispatch } from "react-redux";

function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  function handleLogin({ safeUser, accessToken }) {
    dispatch(setCredentials({ safeUser, accessToken }));

    navigate("/", { replace: true });
  }

  return (
    <section>
      <h1 className="mb-6 text-center text-3xl font-bold text-gray-900">
        Welcome Back
      </h1>

      <LoginForm onLogin={handleLogin} />

      <p className="mt-6 text-center text-sm text-gray-600">
        Don't have an account?{" "}
        <Link
          to="/register"
          className="font-medium text-blue-600 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </section>
  );
}

export default LoginPage;
