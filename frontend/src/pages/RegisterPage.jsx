import { Link } from "react-router";
import RegisterForm from "../components/auth/RegisterForm";

function RegisterPage() {
  return (
    <section>
      <h1 className="mb-6 text-center text-3xl font-bold text-gray-900">
        Create an Account
      </h1>

      <RegisterForm />

      <p className="mt-6 text-center text-sm text-gray-600">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-blue-600 hover:underline">
          Sign in
        </Link>
      </p>
    </section>
  );
}

export default RegisterPage;
