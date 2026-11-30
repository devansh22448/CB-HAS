import { Navigate, Route, Routes, useParams } from "react-router-dom";
import { useAuth } from "./auth/AuthContext.jsx";
import { dashboardPath } from "./auth/routeHelpers.js";
import GuestRoute from "./components/GuestRoute.jsx";
import LoadingScreen from "./components/LoadingScreen.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import PreviewDashboardPage from "./pages/PreviewDashboardPage.jsx";
import LandingPage from "./pages/LandingPage.jsx";

function DevelopmentPreviewRoute() {
  const { role } = useParams();
  return <PreviewDashboardPage role={role} />;
}

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  return <Navigate to={user ? dashboardPath(user.role) : "/login"} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      {import.meta.env.DEV && (
        <>
          <Route path="/__preview" element={<LandingPage />} />
          <Route path="/__preview/:role" element={<DevelopmentPreviewRoute />} />
        </>
      )}
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
        <Route path="/dashboard/admin" element={<DashboardPage />} />
      </Route>
      <Route element={<ProtectedRoute allowedRoles={["doctor"]} />}>
        <Route path="/dashboard/doctor" element={<DashboardPage />} />
      </Route>
      <Route element={<ProtectedRoute allowedRoles={["patient"]} />}>
        <Route path="/dashboard/patient" element={<DashboardPage />} />
      </Route>
      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}
