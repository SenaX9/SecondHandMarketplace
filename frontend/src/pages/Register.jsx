import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { authApi } from "../api/authApi";

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function updateField(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      await authApi.register(form);
      navigate("/verify-email", { state: { email: form.email } });
    } catch (requestError) {
      const data = requestError.response?.data;

      setError(
        data?.message ||
          (typeof data === "string"
            ? data
            : "Could not create your account.")
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="container min-vh-100 d-flex align-items-center justify-content-center py-4">
      <div className="card shadow-sm border-0 w-100" style={{ maxWidth: 480 }}>
        <div className="card-body p-4">
          <h1 className="h3 mb-1">Create account</h1>
          <p className="text-secondary mb-4">
            Create an account to buy. You can apply to sell afterward.
          </p>

          {error && <div className="alert alert-danger">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label" htmlFor="name">
                Name
              </label>
              <input
                id="name"
                name="name"
                className="form-control"
                autoComplete="name"
                required
                value={form.name}
                onChange={updateField}
              />
            </div>

            <div className="mb-3">
              <label className="form-label" htmlFor="register-email">
                Email
              </label>
              <input
                id="register-email"
                name="email"
                className="form-control"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={updateField}
              />
            </div>

            <div className="mb-3">
              <label className="form-label" htmlFor="register-password">
                Password
              </label>
              <input
                id="register-password"
                name="password"
                className="form-control"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={100}
                required
                value={form.password}
                onChange={updateField}
              />
              <div className="form-text">
                Use at least 8 characters, including a lowercase letter and a
                number.
              </div>
            </div>

            <div className="mb-3">
              <label className="form-label" htmlFor="phone">
                Phone <span className="text-secondary">(optional)</span>
              </label>
              <input
                id="phone"
                name="phone"
                className="form-control"
                type="tel"
                autoComplete="tel"
                value={form.phone}
                onChange={updateField}
              />
            </div>

            <button
              className="btn btn-primary w-100"
              type="submit"
              disabled={loading}
            >
              {loading ? "Creating account…" : "Register"}
            </button>
          </form>

          <p className="text-center mt-3 mb-0 text-secondary">
            Want to sell? Verify your account, then apply to become a seller
            from your account.
          </p>

          <p className="text-center mt-4 mb-0">
            Already registered? <Link to="/login">Login</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
