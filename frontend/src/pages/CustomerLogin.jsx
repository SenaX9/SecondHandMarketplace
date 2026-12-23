import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { authApi } from "../api/authApi";
import { clearCredentials, saveCredentials } from "../api/client";

export default function CustomerLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    clearCredentials();

    try {
      const response = await authApi.login({ email, password });
      saveCredentials(email, password, "USER", response.data.name || "User");
      navigate(location.state?.from || "/", { replace: true });
    } catch (requestError) {
      const data = requestError.response?.data;
      setError(
        data?.message ||
          (typeof data === "string"
            ? data
            : "Could not sign in. Check your details and try again.")
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="container min-vh-100 d-flex align-items-center justify-content-center">
      <div className="card shadow-sm border-0 w-100" style={{ maxWidth: 420 }}>
        <div className="card-body p-4 p-md-5">
          <h1 className="h3 mb-1">Login</h1>
          <p className="text-secondary mb-4">
            Login to buy or sell on the marketplace.
          </p>

          {error && <div className="alert alert-danger">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label" htmlFor="customer-email">
                Email
              </label>
              <input
                id="customer-email"
                className="form-control"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>

            <div className="mb-4">
              <label className="form-label" htmlFor="customer-password">
                Password
              </label>
              <input
                id="customer-password"
                className="form-control"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>

            <button
              className="btn btn-primary w-100"
              type="submit"
              disabled={loading}
            >
              {loading ? "Login…" : "Login"}
            </button>
          </form>

          <p className="text-center mt-4 mb-0">
            New here? <Link to="/register">Create an account</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
