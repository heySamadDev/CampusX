import { Navigate, Outlet } from "react-router";
import { useSelector } from "react-redux";
import PageLoader from "../components/common/PageLoader";

function ProtectedRoute({ requiredRole }) {
  const { user, status } = useSelector((state) => state.auth);

  if (status === "checking") {
    return <PageLoader />;
  }

  if (status !== "authenticated" || !user) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
