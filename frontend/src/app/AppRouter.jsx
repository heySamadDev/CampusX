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
              </Route>

              <Route path="*" element={<NotFoundPage />} />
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
