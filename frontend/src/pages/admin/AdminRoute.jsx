import { Navigate, Outlet } from "react-router";

export default function AdminRoute() {
  const activeEmail = sessionStorage.getItem("email");
  const activePassword = sessionStorage.getItem("password");
  let user = {};

  try {
    user = JSON.parse(sessionStorage.getItem("adminUser") || "{}");
  } catch {
    user = {};
  }

  if (!activeEmail || !activePassword) {
    return <Navigate to="/admin/login" replace />;
  }

  if (user.role !== "ADMIN" || user.email !== activeEmail) {
    sessionStorage.removeItem("adminUser");
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}