import { NavLink, Outlet, useNavigate } from "react-router";
import { clearCredentials } from "../api/client";
import AdminNotifications from "../components/admin/AdminNotifications";
import marketplaceLogo from "../assets/logo.png";

const links = [
  { to: "/admin", label: "Overview", end: true, icon: "⌂" },
  { to: "/admin/products", label: "Products", icon: "▣" },
  { to: "/admin/users", label: "Users", icon: "♙" },
  { to: "/admin/orders", label: "Orders", icon: "▤" },
  { to: "/admin/escrow", label: "Escrow & Transactions", icon: "↔" },
  { to: "/admin/categories", label: "Categories", icon: "◉" },
];

export default function AdminLayout() {
  const navigate = useNavigate();
  let user = {};

  try {
    user = JSON.parse(sessionStorage.getItem("adminUser") || "{}");
  } catch {
    // Use the default empty admin object when stored data is invalid.
  }

  function handleLogout() {
    clearCredentials();
    navigate("/login", { replace: true });
  }

  return (
    <div className="container-fluid">
      <div className="row min-vh-100">
        <aside className="col-md-3 col-lg-2 admin-sidebar p-3">
          <div className="fs-5 fw-bold text-white px-2 py-3">Admin</div>

          <nav className="nav nav-pills flex-column gap-2 mt-3">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `nav-link admin-nav-link${isActive ? " active" : ""}`
                }
              >
                <span className="me-2">{link.icon}</span>
                {link.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <div className="col-md-9 col-lg-10 px-0">
          <header className="navbar bg-white border-bottom px-3 px-lg-4 py-2 admin-topbar">
            <span className="navbar-brand mb-0 h1 fs-5 d-flex align-items-center gap-2 admin-topbar-brand">
              <img
                src={marketplaceLogo}
                alt=""
                className="marketplace-logo"
              />
              Admin Dashboard
            </span>

            <div className="d-flex align-items-center gap-2 gap-md-3 ms-auto admin-topbar-actions">
              <div className="text-end">
                <div className="fw-semibold small">
                  {user.name || user.email || "Admin"}
                </div>
                <span className="badge text-bg-primary">
                  {user.role || "ADMIN"}
                </span>
              </div>

              <AdminNotifications />

              <button
                className="btn btn-outline-secondary btn-sm"
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>
          </header>

          <main className="p-3 p-lg-4">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
