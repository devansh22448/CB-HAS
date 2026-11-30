import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { dashboardPath } from "../auth/routeHelpers.js";
import LoadingScreen from "./LoadingScreen.jsx";

export default function GuestRoute() {
  const { user, loading } = useAuth();
  if (loading) {
    return <LoadingScreen />;
  }
  return user ? <Navigate to={dashboardPath(user.role)} replace /> : <Outlet />;
}
