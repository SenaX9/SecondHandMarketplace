import { useState } from "react";
import { useNavigate } from "react-router";
import { authApi } from "../../api/authApi";
import { clearCredentials, saveCredentials } from "../../api/client";
import { adminApi } from "../../api/adminApi";

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    clearCredentials();

    try {
      await authApi.login({ email, password });

      saveCredentials(email, password, "ADMIN", email);
      await adminApi.getOrders();

      navigate("/admin", { replace: true });
    } catch (requestError) {
      clearCredentials();
      const status = requestError.response?.status;

      if (status === 401) {
        setError("Email or password is incorrect.");
      } else if (status === 403) {
        setError("This account is not an admin, or it is not enabled.");
      } else {
        setError(
          requestError.response?.data?.message ||
            "Could not connect to the backend. Check that it is running."
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="container min-vh-100 d-flex align-items-center justify-content-center">
      <div className="card shadow-sm border-0" style={{ width: "100%", maxWidth: 420 }}>
        <div className="card-body p-4 p-md-5">
          <h1 className="h3 mb-1">Admin sign in</h1>
          <p className="text-secondary mb-4">Sign in with your marketplace account.</p>

          {error && <div className="alert alert-danger">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label" htmlFor="email">Email</label>
              <input
                id="email"
                className="form-control"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>

            <div className="mb-4">
              <label className="form-label" htmlFor="password">Password</label>
              <input
                id="password"
                className="form-control"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>

            <button className="btn btn-primary w-100" type="submit" disabled={loading}>
              {loading ? "Checking account…" : "Sign in"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
