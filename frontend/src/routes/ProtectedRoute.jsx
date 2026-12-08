import { Navigate, Outlet } from "react-router";
import { useSelector } from "react-redux";

function ProtectedRoute({ requiredRole }) {
  const { user, accessToken } = useSelector((state) => state.auth);

  if (!user || !accessToken) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
