import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { authApi } from "../api/authApi";
import BackLink from "../components/BackLink";

export default function VerifyEmail() {
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState(location.state?.email || "");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      await authApi.verifyEmail({ email, otp });
      navigate("/login", { replace: true });
    } catch (requestError) {
      const data = requestError.response?.data;
      setError(
        data?.message ||
          (typeof data === "string" ? data : "Could not verify this email.")
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="container min-vh-100 d-flex align-items-center justify-content-center">
      <div className="card shadow-sm border-0 w-100" style={{ maxWidth: 420 }}>
        <div className="card-body p-4">
          <h1 className="h3 mb-1">Verify email</h1>
          <p className="text-secondary mb-4">Enter the six-digit code sent to your email.</p>

          {error && <div className="alert alert-danger">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label" htmlFor="verify-email">Email</label>
              <input id="verify-email" className="form-control" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
            </div>

            <div className="mb-4">
              <label className="form-label" htmlFor="otp">Verification code</label>
              <input id="otp" className="form-control" inputMode="numeric" pattern="[0-9]{6}" maxLength="6" required value={otp} onChange={(event) => setOtp(event.target.value)} />
            </div>

            <button className="btn btn-primary w-100" type="submit" disabled={loading}>
              {loading ? "Verifying…" : "Verify email"}
            </button>
          </form>

          <p className="text-center mt-4 mb-0">
            <BackLink to="/register" label="Back to registration" className="text-secondary" />
          </p>
        </div>
      </div>
    </main>
  );
}
