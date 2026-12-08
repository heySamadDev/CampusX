import { Link } from "react-router";

function NotFoundPage() {
  return (
    <section className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <h1 className="text-5xl font-bold text-gray-900">404</h1>

      <p className="mt-4 text-lg text-gray-600">
        The page you're looking for doesn't exist.
      </p>

      <Link
        to="/"
        className="mt-6 rounded-md bg-blue-600 px-5 py-2 text-white hover:bg-blue-700"
      >
        Back to Home
      </Link>
    </section>
  );
}

export default NotFoundPage;
