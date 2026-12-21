import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router";

import MainLayout from "../layouts/MainLayout";
import AuthLayout from "../layouts/AuthLayout";
import ProtectedRoute from "../routes/ProtectedRoute";
import PageLoader from "../components/common/PageLoader";
import SessionBootstrap from "./SessionBootstrap";

const HomePage = lazy(() => import("../pages/HomePage"));
const LoginPage = lazy(() => import("../pages/LoginPage"));
const RegisterPage = lazy(() => import("../pages/RegisterPage"));
const MyRegistrationsPage = lazy(() => import("../pages/MyRegistrationsPage"));
const NotFoundPage = lazy(() => import("../pages/NotFoundPage"));
const BecomeOrganizerPage = lazy(() => import("../pages/BecomeOrganizerPage"));
const AdminOrganizerApplicationsPage = lazy(
  () => import("../pages/AdminOrganizerApplicationsPage"),
);
const OrganizerDashboardPage = lazy(
  () => import("../pages/OrganizerDashboardPage"),
);
const AdminEventReviewPage = lazy(
  () => import("../pages/AdminEventReviewPage"),
);

function AppRouter() {
  return (
    <BrowserRouter>
      <SessionBootstrap>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route element={<MainLayout />}>
              <Route index element={<HomePage />} />

              <Route element={<ProtectedRoute requiredRole="student" />}>
                <Route
                  path="my-registrations"
                  element={<MyRegistrationsPage />}
                />

                <Route
                  path="become-organizer"
                  element={<BecomeOrganizerPage />}
                />
              </Route>

              <Route path="*" element={<NotFoundPage />} />

              <Route element={<ProtectedRoute requiredRole="admin" />}>
                <Route
                  path="admin/organizer-applications"
                  element={<AdminOrganizerApplicationsPage />}
                />
                <Route path="admin/events" element={<AdminEventReviewPage />} />
              </Route>

              <Route element={<ProtectedRoute requiredRole="organizer" />}>
                <Route
                  path="organizer/dashboard"
                  element={<OrganizerDashboardPage />}
                />
              </Route>
            </Route>

            <Route element={<AuthLayout />}>
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />
            </Route>
          </Routes>
        </Suspense>
      </SessionBootstrap>
    </BrowserRouter>
  );
}

export default AppRouter;
