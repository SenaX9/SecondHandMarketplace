import { Navigate, Outlet } from "react-router";

export default function AdminRoute() {
  let user = {};

  try {
    user = JSON.parse(sessionStorage.getItem("adminUser") || "{}");
  } catch {
    user = {};
  }

  if (!sessionStorage.getItem("email") || !sessionStorage.getItem("password")) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "ADMIN") {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}